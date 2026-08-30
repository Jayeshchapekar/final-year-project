"""
Pydantic schemas for the Crop Calendar and Seasonal Scheduler module.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import date, datetime


class CropStageTaskOut(BaseModel):
    task_id: int
    schedule_id: int
    day_offset: int
    task_title: str
    task_type: str
    description: Optional[str] = None
    recommended_product_name: Optional[str] = None
    recommended_product_id: Optional[int] = None
    dosage_instruction: Optional[str] = None
    is_completed: bool
    completed_at: Optional[datetime] = None
    due_date: Optional[date] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CropStageTaskCreate(BaseModel):
    task_title: str = Field(..., min_length=2, max_length=255)
    task_type: str = Field("GENERAL", description="IRRIGATION, FERTILIZER, PESTICIDE, WEEDING, HARVESTING, GENERAL")
    day_offset: int = Field(0, ge=0, le=400)
    description: Optional[str] = Field(None, max_length=2000)
    recommended_product_name: Optional[str] = Field(None, max_length=150)
    dosage_instruction: Optional[str] = Field(None, max_length=255)
    due_date: Optional[date] = None


class CropStageTaskToggle(BaseModel):
    is_completed: bool


class UserCropScheduleCreate(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=100, description="Name or key of the crop (e.g. wheat, rice, cotton)")
    variety: Optional[str] = Field(None, max_length=100)
    sowing_date: date = Field(..., description="Date when crop was sown / planted")
    field_area_acres: float = Field(1.0, gt=0, le=1000.0)


class UserCropScheduleUpdate(BaseModel):
    variety: Optional[str] = Field(None, max_length=100)
    stage: Optional[str] = Field(None, description="SOWING, GERMINATION, VEGETATIVE, FLOWERING, HARVESTING, COMPLETED")
    status: Optional[str] = Field(None, description="ACTIVE, COMPLETED, ABANDONED")


class CropStageDefinition(BaseModel):
    stage: str
    title: str
    start_day: int
    end_day: int
    is_current: bool = False
    is_completed: bool = False


class UserCropScheduleSummary(BaseModel):
    schedule_id: int
    user_id: str
    crop_name: str
    variety: Optional[str] = None
    sowing_date: date
    field_area_acres: float
    stage: str
    expected_harvest_date: Optional[date] = None
    status: str
    total_tasks: int = 0
    completed_tasks: int = 0
    progress_pct: int = 0
    days_since_sowing: int = 0
    days_until_harvest: int = 0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserCropScheduleDetail(BaseModel):
    schedule_id: int
    user_id: str
    crop_name: str
    variety: Optional[str] = None
    sowing_date: date
    field_area_acres: float
    stage: str
    expected_harvest_date: Optional[date] = None
    status: str
    total_tasks: int = 0
    completed_tasks: int = 0
    progress_pct: int = 0
    days_since_sowing: int = 0
    days_until_harvest: int = 0
    stages: List[CropStageDefinition] = []
    tasks: List[CropStageTaskOut] = []
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CropTemplateOut(BaseModel):
    crop_key: str
    crop_name: str
    season: str
    duration_days: int
    default_varieties: List[str]
    stages: List[Any]
    tasks_count: int
