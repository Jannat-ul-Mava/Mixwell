from __future__ import annotations

import logging
from functools import lru_cache

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import paintdb
from .config import Settings, load_settings
from .imaging import prepare_image, read_limited
from .providers import USER_KEY_RE, AIProvider, ProviderError, build_provider, build_user_provider
from .ratelimit import RateLimiter, client_id
from .schemas import Advice, AdviceContext, KitScanResponse, MediumId, ScannedPaint

log = logging.getLogger("mixwell")


@lru_cache
def get_settings() -> Settings:
    return load_settings()


@lru_cache
def get_provider() -> AIProvider | None:
    return build_provider(get_settings())


@lru_cache
def get_limiter() -> RateLimiter:
    s = get_settings()
    return RateLimiter(s.ai_per_minute, s.ai_per_day)


def get_user_provider_factory():
    return build_user_provider


def _user_key(value: str | None) -> str | None:
    """The visitor's own key from the X-Gemini-Key header, or None. Never logged or stored."""
    if value is None or not value.strip():
        return None
    value = value.strip()
    if not USER_KEY_RE.match(value):
        raise HTTPException(400, "That does not look like a Gemini key. Copy the whole key from Google AI Studio.")
    return value


def require_ai(
    request: Request,
    x_gemini_key: str | None = Header(default=None),
    provider: AIProvider | None = Depends(get_provider),
    settings: Settings = Depends(get_settings),
    factory=Depends(get_user_provider_factory),
    limiter: RateLimiter = Depends(get_limiter),
) -> AIProvider:
    key = _user_key(x_gemini_key)
    if key:
        provider = factory(settings, key)
    if provider is None:
        raise HTTPException(503, "No AI key yet. Tap the key button at the top of the page to add your own free key.")
    limiter.check(client_id(request))
    return provider


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="Mixwell API", docs_url=None, redoc_url=None, openapi_url=None)

    if settings.allowed_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(settings.allowed_origins),
            allow_methods=["GET", "POST"],
            allow_headers=["Content-Type", "X-Gemini-Key"],
        )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response

    @app.get("/api/health")
    async def health(provider: AIProvider | None = Depends(get_provider)):
        return {"ok": True, "ai": provider is not None}

    @app.post("/api/key/check")
    async def check_key(
        request: Request,
        x_gemini_key: str | None = Header(default=None),
        settings: Settings = Depends(get_settings),
        factory=Depends(get_user_provider_factory),
        limiter: RateLimiter = Depends(get_limiter),
    ):
        key = _user_key(x_gemini_key)
        if not key:
            raise HTTPException(400, "Paste your key first.")
        limiter.check(client_id(request))
        try:
            await factory(settings, key).check_key()
        except ProviderError as exc:
            raise HTTPException(502, str(exc)) from exc
        return {"ok": True}

    @app.post("/api/kit/scan", response_model=KitScanResponse)
    async def scan_kit(
        image: UploadFile = File(...),
        provider: AIProvider = Depends(require_ai),
        settings: Settings = Depends(get_settings),
    ):
        jpeg = prepare_image(await read_limited(image, settings.max_upload_bytes))
        try:
            raw = await provider.scan_kit(jpeg)
        except ProviderError as exc:
            raise HTTPException(502, str(exc)) from exc

        paints: list[ScannedPaint] = []
        seen: set[str] = set()
        for r in raw:
            hit = paintdb.lookup(r.name)
            if hit:
                name, hex_value, role = hit
                matched = True
            else:
                name = r.name
                hex_value = r.printed_hex or r.approx_hex or "#888888"
                role = paintdb.guess_role(r.name, r.printed_hex or r.approx_hex)
                matched = False
            # A colour printed in the picture (a chart) is the person's own value, so it beats the built-in list.
            if r.printed_hex:
                hex_value = r.printed_hex
            if name.lower() in seen:
                continue
            seen.add(name.lower())
            paints.append(
                ScannedPaint(
                    name=name,
                    hex=hex_value,
                    form=r.form,
                    role=role,  # type: ignore[arg-type]
                    # Ask the user to check anything the model was unsure of or that is not a known paint.
                    needs_check=(not matched) or r.confidence < 0.7,
                    matched=matched,
                )
            )
        return KitScanResponse(paints=paints)

    @app.post("/api/advice", response_model=Advice)
    async def advice(
        image: UploadFile = File(...),
        medium: MediumId = Form(...),
        flat: float = Form(..., ge=0, le=1),
        soft: float = Form(..., ge=0, le=1),
        edges: float = Form(..., ge=0, le=1),
        provider: AIProvider = Depends(require_ai),
        settings: Settings = Depends(get_settings),
    ):
        jpeg = prepare_image(await read_limited(image, settings.max_upload_bytes))
        ctx = AdviceContext(medium=medium, flat=flat, soft=soft, edges=edges)
        try:
            return await provider.advise(jpeg, ctx)
        except ProviderError as exc:
            raise HTTPException(502, str(exc)) from exc

    @app.exception_handler(Exception)
    async def unexpected(_: Request, exc: Exception):
        log.exception("Unhandled error")
        return JSONResponse({"detail": "Something went wrong on the server."}, status_code=500)

    # One deployment: serve the built frontend from the same server, so no CORS is needed.
    if settings.frontend_dir:
        app.mount("/", StaticFiles(directory=settings.frontend_dir, html=True), name="frontend")

    return app


app = create_app()
