"""
FastAPI router for Crop Calendar, Seasonal Stage Tracker & Task Scheduler module.
Prefix in main.py: /api/v1 -> Full endpoints start with /api/v1/crop-calendar
"""
from typing import Optional, List
from fastapi import APIRouter, Depends, Query, Path, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User
from app.utils.auth import get_current_user
from app.crop_calendar import schemas, service

router = APIRouter(prefix="/crop-calendar", tags=["Crop Calendar & Seasonal Scheduler"])


@router.get("/templates", response_model=List[schemas.CropTemplateOut])
def get_supported_crop_templates():
    """List all available crop stage blueprints & recommended agronomy templates."""
    return service.get_crop_templates()


@router.get("/schedules", response_model=List[schemas.UserCropScheduleSummary])
def list_user_crop_schedules(
    status_filter: Optional[str] = Query(None, alias="status", description="ACTIVE, COMPLETED, ABANDONED"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all active or completed crop calendars for the logged-in farmer."""
    return service.get_user_crop_schedules(db, current_user, status_filter=status_filter)


@router.post("/schedules", response_model=schemas.UserCropScheduleDetail, status_code=status.HTTP_201_CREATED)
def create_crop_schedule(
    data: schemas.UserCropScheduleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new crop schedule with automatic stage & task timeline generation."""
    return service.create_user_crop_schedule(db, current_user, data)


@router.get("/schedules/{schedule_id}", response_model=schemas.UserCropScheduleDetail)
def get_crop_schedule_detail(
    schedule_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get full details of a crop schedule including stage progress and task timeline."""
    return service.get_crop_schedule_detail(db, current_user, schedule_id)


@router.put("/schedules/{schedule_id}", response_model=schemas.UserCropScheduleDetail)
def update_crop_schedule(
    data: schemas.UserCropScheduleUpdate,
    schedule_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update crop schedule variety, stage, or status."""
    return service.update_crop_schedule(db, current_user, schedule_id, data)


@router.delete("/schedules/{schedule_id}")
def delete_crop_schedule(
    schedule_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a crop schedule and its associated tasks."""
    return service.delete_crop_schedule(db, current_user, schedule_id)


@router.post("/tasks/{task_id}/toggle", response_model=schemas.CropStageTaskOut)
def toggle_task_completion(
    data: schemas.CropStageTaskToggle,
    task_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a crop stage task as completed or pending."""
    return service.toggle_task_completion(db, current_user, task_id, data.is_completed)


@router.post("/schedules/{schedule_id}/tasks", response_model=schemas.CropStageTaskOut, status_code=status.HTTP_201_CREATED)
def add_custom_task_to_schedule(
    data: schemas.CropStageTaskCreate,
    schedule_id: int = Path(..., ge=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add a custom farm activity or reminder to an existing crop calendar."""
    return service.add_custom_task(db, current_user, schedule_id, data)
