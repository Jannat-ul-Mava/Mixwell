import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")

PaintForm = Literal["tube", "fluid", "pan", "ink"]
PaintRole = Literal["white", "black", "colour"]
MediumId = Literal["acrylic", "oil", "gouache", "watercolour"]


class RawPaint(BaseModel):
    """What the vision model reports for one paint it can see."""

    name: str = Field(min_length=1, max_length=80)
    approx_hex: str | None = None
    # A hex code that is printed in the picture itself, as in a colour chart or table.
    printed_hex: str | None = None
    form: PaintForm = "tube"
    confidence: float = Field(default=0.5, ge=0, le=1)

    @field_validator("name")
    @classmethod
    def _clean_name(cls, v: str) -> str:
        # Text on a label is untrusted. Keep it to a short plain name.
        return re.sub(r"\s+", " ", re.sub(r"[^\w .'&/+()\-]", "", v)).strip()[:60]

    @field_validator("approx_hex", "printed_hex", mode="before")
    @classmethod
    def _hash_hex(cls, v):
        # Charts often print "B1ADA7" without the #.
        if isinstance(v, str) and re.fullmatch(r"[0-9a-fA-F]{6}", v.strip()):
            return "#" + v.strip()
        return v.strip() if isinstance(v, str) else v

    @field_validator("approx_hex", "printed_hex")
    @classmethod
    def _valid_hex(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return v.upper() if HEX_RE.match(v) else None


class ScannedPaint(BaseModel):
    name: str
    hex: str
    form: PaintForm
    role: PaintRole
    needs_check: bool
    matched: bool


class KitScanResponse(BaseModel):
    paints: list[ScannedPaint]


class AdviceContext(BaseModel):
    medium: MediumId
    flat: float = Field(ge=0, le=1)
    soft: float = Field(ge=0, le=1)
    edges: float = Field(ge=0, le=1)


class Advice(BaseModel):
    summary: str = Field(max_length=900)
    tips: list[str] = Field(default_factory=list, max_length=6)
    watch_out: list[str] = Field(default_factory=list, max_length=4)

    @field_validator("summary")
    @classmethod
    def _plain(cls, v: str) -> str:
        return v.strip()

    @field_validator("tips", "watch_out")
    @classmethod
    def _short(cls, v: list[str]) -> list[str]:
        return [s.strip()[:300] for s in v if s and s.strip()]
