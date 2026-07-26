import cloudinary
import cloudinary.uploader
from app.core.config import settings

def configure_cloudinary():
    if settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET:
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET
        )
        return True
    return False

def upload_image(file_data, folder="agriconnect/equipment"):
    """
    Uploads a file to Cloudinary and returns the secure URL.
    file_data can be a file-like object or bytes.
    """
    is_configured = configure_cloudinary()
    if not is_configured:
        # Fallback if cloudinary is not configured
        return "https://via.placeholder.com/500?text=Cloudinary+Not+Configured"

    response = cloudinary.uploader.upload(file_data, folder=folder)
    return response.get("secure_url")
