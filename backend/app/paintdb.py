"""A small built-in list of common artist paints.

The vision model reads the names; this list turns a name into a good starting colour
and works out whether a paint is a white, a black or a normal colour. Colours are
approximate masstone values. A photo of a painted swatch is always more accurate.
"""

from __future__ import annotations

import re
from difflib import SequenceMatcher

# name -> (hex, role)
PAINTS: dict[str, tuple[str, str]] = {
    "Titanium White": ("#F2F2EE", "white"),
    "Zinc White": ("#F4F4F0", "white"),
    "Mixing White": ("#F2F2EE", "white"),
    "Ivory Black": ("#1F1D1B", "black"),
    "Mars Black": ("#1A1A1A", "black"),
    "Lamp Black": ("#1B1B1D", "black"),
    "Carbon Black": ("#161616", "black"),
    "Payne's Grey": ("#40464F", "colour"),
    "Primary Yellow": ("#F5D000", "colour"),
    "Lemon Yellow": ("#F3E02B", "colour"),
    "Cadmium Yellow": ("#F6A800", "colour"),
    "Cadmium Yellow Light": ("#F7D117", "colour"),
    "Cadmium Yellow Medium": ("#F6B200", "colour"),
    "Hansa Yellow": ("#F5D400", "colour"),
    "Yellow Ochre": ("#C8963E", "colour"),
    "Naples Yellow": ("#EBCB7B", "colour"),
    "Raw Sienna": ("#B5772F", "colour"),
    "Burnt Sienna": ("#8A3B1E", "colour"),
    "Raw Umber": ("#6B5130", "colour"),
    "Burnt Umber": ("#4A2D1B", "colour"),
    "Cadmium Orange": ("#F26A1B", "colour"),
    "Orange": ("#F47B20", "colour"),
    "Cadmium Red": ("#D3202A", "colour"),
    "Cadmium Red Light": ("#E03A1E", "colour"),
    "Cadmium Red Deep": ("#A8161F", "colour"),
    "Naphthol Red": ("#C8202D", "colour"),
    "Alizarin Crimson": ("#8B1A2B", "colour"),
    "Crimson": ("#A3162B", "colour"),
    "Vermilion": ("#E2442B", "colour"),
    "Magenta": ("#C2308A", "colour"),
    "Magenta II": ("#C2308A", "colour"),
    "Quinacridone Magenta": ("#A8216B", "colour"),
    "Quinacridone Rose": ("#D13A6E", "colour"),
    "Permanent Rose": ("#D8456F", "colour"),
    "Pink": ("#E9799C", "colour"),
    "Dioxazine Purple": ("#3B1F6B", "colour"),
    "Violet": ("#5B2A9E", "colour"),
    "Purple": ("#6A2C91", "colour"),
    "Ultramarine Blue": ("#27308F", "colour"),
    "French Ultramarine": ("#27308F", "colour"),
    "Cobalt Blue": ("#1F5FB4", "colour"),
    "Cerulean Blue": ("#2A87C8", "colour"),
    "Phthalo Blue": ("#0B2C6B", "colour"),
    "Primary Blue": ("#1470C8", "colour"),
    "Primary Cyan": ("#1470C8", "colour"),
    "Cyan": ("#0E9AD8", "colour"),
    "Prussian Blue": ("#12304F", "colour"),
    "Turquoise": ("#1AA6A6", "colour"),
    "Phthalo Green": ("#0B6B4F", "colour"),
    "Viridian": ("#0B8A5B", "colour"),
    "Viridian Green": ("#0B8A5B", "colour"),
    "Cadmium Green": ("#1FA64A", "colour"),
    "Sap Green": ("#4B7A2A", "colour"),
    "Hooker's Green": ("#2F5D3A", "colour"),
    "Yellow Green": ("#6CC32A", "colour"),
    "Light Green": ("#6CC32A", "colour"),
    "Olive Green": ("#6B6B2C", "colour"),
    "Emerald Green": ("#0F9D6B", "colour"),
}


def _norm(s: str) -> str:
    s = s.lower().replace("’", "'")
    s = re.sub(r"\b(acrylic|oil|watercolou?r|gouache|ink|paint|colou?r|hue|tube|artists?|essentials?)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


_INDEX = {_norm(k): k for k in PAINTS}


def lookup(name: str, cutoff: float = 0.84) -> tuple[str, str, str] | None:
    """Return (canonical name, hex, role) for a paint name, or None if not close enough."""
    n = _norm(name)
    if not n:
        return None
    if n in _INDEX:
        key = _INDEX[n]
        return key, *PAINTS[key]
    best_key, best_score = None, 0.0
    for idx, key in _INDEX.items():
        score = SequenceMatcher(None, n, idx).ratio()
        if score > best_score:
            best_key, best_score = key, score
    if best_key and best_score >= cutoff:
        return best_key, *PAINTS[best_key]
    return None


def guess_role(name: str, hex_value: str | None) -> str:
    n = name.lower()
    if "white" in n:
        return "white"
    if "black" in n:
        return "black"
    return "colour"
