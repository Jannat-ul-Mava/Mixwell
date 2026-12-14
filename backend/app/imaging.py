import io

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

# Refuse absurdly large pictures before decoding them (decompression bombs).
Image.MAX_IMAGE_PIXELS = 60_000_000
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_SIDE = 1280


async def read_limited(upload: UploadFile, max_bytes: int) -> bytes:
    """Read an upload but stop as soon as it goes over the size limit."""
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(1024 * 256)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(413, f"That image is too large. Please use one under {max_bytes // (1024 * 1024)} MB.")
        chunks.append(chunk)
    if total == 0:
        raise HTTPException(400, "No image was received.")
    return b"".join(chunks)


def prepare_image(raw: bytes) -> bytes:
    """Check the bytes really are a picture, then return a clean, smaller JPEG.

    Re-encoding drops metadata such as GPS location and strips anything odd hidden in
    the file, so only plain pixels are ever sent on to the AI service.
    """
    try:
        with Image.open(io.BytesIO(raw)) as probe:
            if probe.format not in ALLOWED_FORMATS:
                raise HTTPException(415, "Please use a JPEG, PNG or WebP image.")
            img = ImageOps.exif_transpose(probe)
            img.load()
    except HTTPException:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError):
        raise HTTPException(400, "That file could not be read as an image.") from None

    if img.mode in ("RGBA", "LA", "P"):
        rgba = img.convert("RGBA")
        background = Image.new("RGB", rgba.size, (255, 255, 255))
        background.paste(rgba, mask=rgba.split()[-1])
        img = background
    else:
        img = img.convert("RGB")

    img.thumbnail((MAX_SIDE, MAX_SIDE))
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=85)
    return out.getvalue()
