"""
FastAPI Router for AI Crop Doctor (Leaf Image Disease Diagnosis & Remedy Engine).
Prefix: /api/v1/crop-doctor
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query, Path, HTTPException, status, UploadFile, File, Form, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.limiter import limiter
from app.core.database import get_db
from app.models.models import User
from app.utils.auth import decode_token, is_token_blacklisted, get_current_user
from app.crop_doctor import schemas, service

router = APIRouter(prefix="/crop-doctor", tags=["AI Crop Doctor & Plant Pathology"])
bearer_scheme = HTTPBearer(auto_error=False)


def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    """Helper to retrieve logged-in user if token is present, without failing on anonymous scans."""
    if not credentials:
        return None
    try:
        payload = decode_token(credentials.credentials)
        if payload.get("type") != "access":
            return None
        jti = payload.get("jti")
        if jti and is_token_blacklisted(jti, db):
            return None
        user_id = payload.get("sub")
        if not user_id:
            return None
        return db.query(User).filter(User.id == user_id, User.is_active == True).first()
    except Exception:
        return None


@router.post("/diagnose", response_model=schemas.DiagnosisResponse)
@limiter.limit(settings.RATE_LIMIT_CROP_DOCTOR)
def diagnose_crop_leaf(
    request: Request,
    payload: schemas.DiagnosisRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """
    Diagnose crop leaf from image URL, base64 data, or farmer symptom observations.
    Returns disease classification, severity, confidence, organic/chemical cures, and recommended marketplace remedies.
    """
    return service.diagnose_leaf_image(
        crop_name=payload.crop_name,
        image_url=payload.image_url,
        symptoms_text=payload.symptoms_text,
        current_user=current_user,
        db=db,
    )


@router.post("/diagnose-file", response_model=schemas.DiagnosisResponse)
@limiter.limit(settings.RATE_LIMIT_CROP_DOCTOR)
async def diagnose_crop_leaf_file(
    request: Request,
    file: UploadFile = File(...),
    crop_name: Optional[str] = Form(None),
    symptoms_text: Optional[str] = Form(None),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """
    Multipart file upload endpoint for farmer camera snapshots and gallery photos.
    """
    # Read file data
    _ = await file.read()
    # In production with Cloudinary configured, upload to Cloudinary or use local static URL
    # For now, generate a working demonstration leaf URL
    image_url = f"https://images.unsplash.com/photo-1592417817098-8f3d6910985c?w=600&leaf={file.filename}"

    return service.diagnose_leaf_image(
        crop_name=crop_name,
        image_url=image_url,
        symptoms_text=symptoms_text,
        current_user=current_user,
        db=db,
    )


@router.get("/history", response_model=schemas.DiagnosisHistoryResponse)
def get_diagnosis_history(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieve logged-in farmer's past leaf scans and treatment logs.
    """
    return service.get_user_diagnosis_history(
        user=current_user,
        db=db,
        limit=limit,
        offset=offset,
    )


@router.get("/diseases", response_model=schemas.DiseaseCatalogResponse)
def get_disease_catalog(
    crop: Optional[str] = Query(None, description="Filter by crop (e.g. tomato, cotton, wheat, rice)"),
    search: Optional[str] = Query(None, description="Search disease name or symptoms"),
):
    """
    Explore the comprehensive Indian crop disease encyclopedia and prevention handbook.
    """
    return service.get_disease_catalog(crop=crop, search=search)


@router.get("/diseases/{disease_id}", response_model=schemas.DiseaseCatalogItem)
def get_disease_detail(
    disease_id: str = Path(..., description="Disease identifier code (e.g. tomato_early_blight)"),
):
    """
    Fetch comprehensive agronomy details for a specific crop disease.
    """
    disease = service.get_disease_by_id(disease_id)
    if not disease:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Disease with ID '{disease_id}' not found in knowledge base."
        )
    return disease
