"""
Cloudinary upload utilities — supports synchronous byte streams and FastAPI UploadFile.
"""
import io
import logging
import cloudinary
import cloudinary.uploader
from fastapi import UploadFile, HTTPException
from app.core.config import settings

logger = logging.getLogger(__name__)

_IS_CONFIGURED = bool(
    settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET
)
if _IS_CONFIGURED:
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def configure_cloudinary() -> bool:
    """Return whether Cloudinary credentials are configured."""
    return _IS_CONFIGURED


def upload_image(file_data, folder: str = "agriconnect/equipment") -> str:
    """
    Uploads file data (bytes, stream, or path) to Cloudinary synchronously.
    Returns secure URL with placeholder fallback if not configured.
    """
    if not _IS_CONFIGURED:
        return "https://via.placeholder.com/500?text=Cloudinary+Not+Configured"

    response = cloudinary.uploader.upload(file_data, folder=folder)
    return response.get("secure_url")


async def upload_image_file(file: UploadFile, folder: str = "agriconnect") -> str:
    """Upload an async FastAPI UploadFile to Cloudinary and return secure URL."""
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type: {file.content_type}. Allowed: JPEG, PNG, WebP",
        )

    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 5MB.")

    if not _IS_CONFIGURED:
        return "https://via.placeholder.com/500?text=Cloudinary+Not+Configured"

    try:
        stream = io.BytesIO(contents)
        result = cloudinary.uploader.upload(
            stream,
            folder=folder,
            resource_type="image",
            transformation=[
                {"width": 500, "height": 500, "crop": "limit"},
                {"quality": "auto", "fetch_format": "auto"},
            ],
        )
        return result.get("secure_url")
    except Exception as e:
        logger.error("Image upload failed: %s", e)
        raise HTTPException(status_code=500, detail="Image upload failed. Please try again later.")
