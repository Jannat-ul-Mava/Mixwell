import os
from dataclasses import dataclass, field
from pathlib import Path


def _load_dotenv() -> None:
    """Tiny .env reader so the project needs no extra dependency."""
    path = Path(__file__).resolve().parent.parent / ".env"
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def _int(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except ValueError:
        return default


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    # Tried in order when the main model is overloaded or unavailable.
    gemini_fallback_models: tuple[str, ...] = field(default_factory=tuple)
    allowed_origins: tuple[str, ...] = field(default_factory=tuple)
    ai_per_minute: int = 6
    ai_per_day: int = 60
    max_upload_bytes: int = 8 * 1024 * 1024
    frontend_dir: Path | None = None


def load_settings() -> Settings:
    _load_dotenv()
    origins = tuple(
        o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()
    )
    dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
    return Settings(
        gemini_api_key=os.environ.get("GEMINI_API_KEY", "").strip(),
        gemini_model=os.environ.get("GEMINI_MODEL", "gemini-2.5-flash").strip(),
        gemini_fallback_models=tuple(
            m.strip() for m in os.environ.get("GEMINI_FALLBACK_MODELS", "").split(",") if m.strip()
        ),
        allowed_origins=origins,
        ai_per_minute=_int("AI_PER_MINUTE", 6),
        ai_per_day=_int("AI_PER_DAY", 60),
        max_upload_bytes=_int("MAX_UPLOAD_MB", 8) * 1024 * 1024,
        frontend_dir=dist if (dist / "index.html").is_file() else None,
    )
