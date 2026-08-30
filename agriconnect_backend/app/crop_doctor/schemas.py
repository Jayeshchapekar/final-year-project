"""
Pydantic schemas for the AI Crop Doctor Module.
"""
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class RecommendedProduct(BaseModel):
    product_id: Optional[int] = None
    product_name: str
    brand: Optional[str] = None
    price: float
    unit: Optional[str] = "pack"
    category: Optional[str] = "AgriCare"
    image_url: Optional[str] = None


class DiagnosisRequest(BaseModel):
    crop_name: Optional[str] = Field(None, description="Crop name (e.g. tomato, cotton, wheat, rice)")
    image_url: Optional[str] = Field(None, description="Publicly accessible URL of leaf photo or base64 data string")
    symptoms_text: Optional[str] = Field(None, description="Optional farmer observations / symptoms noticed")


class DiagnosisResponse(BaseModel):
    diagnosis_id: Optional[int] = None
    crop_name: str
    disease_name: str
    scientific_name: Optional[str] = None
    pathogen_type: Optional[str] = None
    confidence: float
    severity: str  # "LOW", "MEDIUM", "HIGH", "CRITICAL"
    symptoms: str
    organic_remedy: str
    chemical_remedy: str
    preventive_measures: Optional[str] = None
    image_url: Optional[str] = None
    recommended_products: List[RecommendedProduct] = []
    created_at: Optional[datetime] = None


class DiagnosisHistoryItem(BaseModel):
    id: int
    user_id: str
    crop_name: str
    image_url: str
    disease_name: str
    scientific_name: Optional[str] = None
    confidence: float
    severity: str
    symptoms: Optional[str] = None
    organic_remedy: Optional[str] = None
    chemical_remedy: Optional[str] = None
    preventive_measures: Optional[str] = None
    recommended_product_ids: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DiagnosisHistoryResponse(BaseModel):
    total: int
    items: List[DiagnosisHistoryItem]


class SupportedCropItem(BaseModel):
    code: str
    name: str
    icon: str


class DiseaseCatalogItem(BaseModel):
    id: str
    crop: str
    crop_name: str
    disease_name: str
    scientific_name: Optional[str] = None
    pathogen_type: Optional[str] = None
    severity: str
    symptoms: str
    organic_remedy: str
    chemical_remedy: str
    preventive_measures: Optional[str] = None
    recommended_products: List[RecommendedProduct] = []


class DiseaseCatalogResponse(BaseModel):
    total: int
    crops: List[SupportedCropItem]
    diseases: List[DiseaseCatalogItem]
