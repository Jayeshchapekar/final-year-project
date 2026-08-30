"""
Business logic service for Crop Calendar, Seasonal Stage Tracker & Task Scheduler.
"""
from datetime import date, datetime, timedelta
from typing import Optional, List, Dict
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.models import User, UserCropSchedule, CropStageTask, Product
from app.crop_calendar import schemas
from app.crop_calendar.constants import SUPPORTED_CROPS


def _normalize_crop_key(crop_name: str) -> Optional[str]:
    """Find matching crop key from user input string."""
    c_lower = crop_name.lower().strip()
    for key, data in SUPPORTED_CROPS.items():
        if key in c_lower or data["crop_name"].lower() in c_lower or c_lower in data["crop_name"].lower():
            return key
    return None


def _calculate_stage(sowing_date: date, stages: List[Dict]) -> str:
    """Calculate current biological stage based on days elapsed since sowing."""
    days_elapsed = (date.today() - sowing_date).days
    if days_elapsed < 0:
        return "SOWING"

    current = "SOWING"
    for s in stages:
        if s["start_day"] <= days_elapsed <= s["end_day"]:
            return s["stage"]
        if days_elapsed > s["end_day"]:
            current = s["stage"]

    return current if days_elapsed < (stages[-1]["end_day"] if stages else 120) else "HARVESTING"


def get_crop_templates() -> List[schemas.CropTemplateOut]:
    """Return all pre-built Indian agricultural crop stage templates."""
    results = []
    for key, data in SUPPORTED_CROPS.items():
        results.append(
            schemas.CropTemplateOut(
                crop_key=key,
                crop_name=data["crop_name"],
                season=data["season"],
                duration_days=data["duration_days"],
                default_varieties=data["default_varieties"],
                stages=data["stages"],
                tasks_count=len(data["tasks"]),
            )
        )
    return results


def create_user_crop_schedule(
    db: Session,
    user: User,
    data: schemas.UserCropScheduleCreate
) -> schemas.UserCropScheduleDetail:
    """Create a new farmer crop schedule and auto-generate the stage tasks timeline."""
    matched_key = _normalize_crop_key(data.crop_name)
    template = SUPPORTED_CROPS.get(matched_key) if matched_key else None

    duration_days = template["duration_days"] if template else 120
    crop_display_name = template["crop_name"] if template else data.crop_name
    expected_harvest = data.sowing_date + timedelta(days=duration_days)

    stages = template["stages"] if template else [
        {"stage": "SOWING", "start_day": 0, "end_day": 10, "title": "Sowing & Germination"},
        {"stage": "VEGETATIVE", "start_day": 11, "end_day": 50, "title": "Vegetative Growth"},
        {"stage": "FLOWERING", "start_day": 51, "end_day": 90, "title": "Flowering & Pods"},
        {"stage": "HARVESTING", "start_day": 91, "end_day": duration_days, "title": "Harvesting"},
    ]

    initial_stage = _calculate_stage(data.sowing_date, stages)

    schedule = UserCropSchedule(
        user_id=user.id,
        crop_name=crop_display_name,
        variety=data.variety or (template["default_varieties"][0] if template else None),
        sowing_date=data.sowing_date,
        field_area_acres=data.field_area_acres,
        stage=initial_stage,
        expected_harvest_date=expected_harvest,
        status="ACTIVE",
    )
    db.add(schedule)
    db.flush()

    # Pre-fetch marketplace products to link matching product IDs if available
    products = db.query(Product).filter(Product.product_status == "AVAILABLE").all()

    # Generate tasks from template or create default baseline tasks
    tasks_blueprint = template["tasks"] if template else [
        {
            "day_offset": 0,
            "task_title": "Field Preparation & Sowing",
            "task_type": "GENERAL",
            "description": f"Sow {data.crop_name} seeds with recommended row spacing and basal fertilizer.",
            "recommended_product_name": "DAP / Complex NPK",
            "dosage_instruction": "Standard basal application",
        },
        {
            "day_offset": 21,
            "task_title": "First Irrigation & Weeding",
            "task_type": "IRRIGATION",
            "description": "Provide critical irrigation and clear broadleaf weeds.",
            "recommended_product_name": None,
            "dosage_instruction": "Standard surface irrigation",
        },
        {
            "day_offset": 45,
            "task_title": "Top Dressing Fertilizer",
            "task_type": "FERTILIZER",
            "description": "Apply Nitrogen top dressing for canopy health.",
            "recommended_product_name": "Urea (46% N)",
            "dosage_instruction": "40 kg / acre",
        },
        {
            "day_offset": duration_days - 10,
            "task_title": "Harvesting & Threshing",
            "task_type": "HARVESTING",
            "description": "Check crop maturity and schedule harvest machinery.",
            "recommended_product_name": None,
            "dosage_instruction": "Harvest at optimum grain moisture",
        },
    ]

    for tb in tasks_blueprint:
        due = data.sowing_date + timedelta(days=tb["day_offset"])
        matched_prod_id = None
        if tb.get("recommended_product_name"):
            r_name = tb["recommended_product_name"].lower()
            for p in products:
                if p.product_name.lower() in r_name or r_name in p.product_name.lower():
                    matched_prod_id = p.product_id
                    break

        task = CropStageTask(
            schedule_id=schedule.schedule_id,
            day_offset=tb["day_offset"],
            task_title=tb["task_title"],
            task_type=tb.get("task_type", "GENERAL"),
            description=tb.get("description"),
            recommended_product_name=tb.get("recommended_product_name"),
            recommended_product_id=matched_prod_id,
            dosage_instruction=tb.get("dosage_instruction"),
            due_date=due,
            is_completed=False,
        )
        db.add(task)

    db.commit()
    db.refresh(schedule)

    return get_crop_schedule_detail(db, user, schedule.schedule_id)


def get_user_crop_schedules(
    db: Session,
    user: User,
    status_filter: Optional[str] = None
) -> List[schemas.UserCropScheduleSummary]:
    """List all crop schedules for the authenticated farmer."""
    query = db.query(UserCropSchedule).filter(UserCropSchedule.user_id == user.id)
    if status_filter:
        query = query.filter(UserCropSchedule.status == status_filter.upper())

    schedules = query.order_by(UserCropSchedule.created_at.desc()).all()
    results = []

    today = date.today()
    for s in schedules:
        total_tasks = len(s.tasks)
        completed_tasks = sum(1 for t in s.tasks if t.is_completed)
        progress = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
        days_since = (today - s.sowing_date).days
        days_until = (s.expected_harvest_date - today).days if s.expected_harvest_date else 0

        # Auto-update stage if active
        if s.status == "ACTIVE":
            matched_key = _normalize_crop_key(s.crop_name)
            template = SUPPORTED_CROPS.get(matched_key) if matched_key else None
            stages = template["stages"] if template else []
            if stages:
                computed_stage = _calculate_stage(s.sowing_date, stages)
                if computed_stage != s.stage:
                    s.stage = computed_stage
                    db.commit()

        results.append(
            schemas.UserCropScheduleSummary(
                schedule_id=s.schedule_id,
                user_id=s.user_id,
                crop_name=s.crop_name,
                variety=s.variety,
                sowing_date=s.sowing_date,
                field_area_acres=float(s.field_area_acres),
                stage=s.stage,
                expected_harvest_date=s.expected_harvest_date,
                status=s.status,
                total_tasks=total_tasks,
                completed_tasks=completed_tasks,
                progress_pct=progress,
                days_since_sowing=max(0, days_since),
                days_until_harvest=max(0, days_until),
                created_at=s.created_at,
            )
        )
    return results


def get_crop_schedule_detail(
    db: Session,
    user: User,
    schedule_id: int
) -> schemas.UserCropScheduleDetail:
    """Get full details of a crop schedule including task timeline and stage milestones."""
    schedule = db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Crop schedule not found")

    # Authorize owner or admin
    is_admin = hasattr(user, "roles") and any(
        (r.role_code if hasattr(r, "role_code") else r) == "ADMIN" for r in (user.roles or [])
    )
    if schedule.user_id != user.id and not is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this crop schedule")

    today = date.today()
    matched_key = _normalize_crop_key(schedule.crop_name)
    template = SUPPORTED_CROPS.get(matched_key) if matched_key else None
    stages_data = template["stages"] if template else [
        {"stage": "SOWING", "start_day": 0, "end_day": 10, "title": "Sowing & Germination"},
        {"stage": "VEGETATIVE", "start_day": 11, "end_day": 50, "title": "Vegetative Growth"},
        {"stage": "FLOWERING", "start_day": 51, "end_day": 90, "title": "Flowering & Pods"},
        {"stage": "HARVESTING", "start_day": 91, "end_day": 120, "title": "Harvesting"},
    ]

    days_since = (today - schedule.sowing_date).days
    days_until = (schedule.expected_harvest_date - today).days if schedule.expected_harvest_date else 0

    computed_stage = _calculate_stage(schedule.sowing_date, stages_data)
    if schedule.status == "ACTIVE" and computed_stage != schedule.stage:
        schedule.stage = computed_stage
        db.commit()
        db.refresh(schedule)

    # Build stage definitions with is_current & is_completed flags
    stage_defs = []
    for s in stages_data:
        is_cur = s["stage"] == schedule.stage
        is_comp = days_since > s["end_day"] or schedule.status == "COMPLETED"
        stage_defs.append(
            schemas.CropStageDefinition(
                stage=s["stage"],
                title=s["title"],
                start_day=s["start_day"],
                end_day=s["end_day"],
                is_current=is_cur,
                is_completed=is_comp,
            )
        )

    # Sort tasks by day_offset
    sorted_tasks = sorted(schedule.tasks, key=lambda t: t.day_offset)
    total_tasks = len(sorted_tasks)
    completed_tasks = sum(1 for t in sorted_tasks if t.is_completed)
    progress = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0

    tasks_out = [schemas.CropStageTaskOut.model_validate(t) for t in sorted_tasks]

    return schemas.UserCropScheduleDetail(
        schedule_id=schedule.schedule_id,
        user_id=schedule.user_id,
        crop_name=schedule.crop_name,
        variety=schedule.variety,
        sowing_date=schedule.sowing_date,
        field_area_acres=float(schedule.field_area_acres),
        stage=schedule.stage,
        expected_harvest_date=schedule.expected_harvest_date,
        status=schedule.status,
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        progress_pct=progress,
        days_since_sowing=max(0, days_since),
        days_until_harvest=max(0, days_until),
        stages=stage_defs,
        tasks=tasks_out,
        created_at=schedule.created_at,
    )


def toggle_task_completion(
    db: Session,
    user: User,
    task_id: int,
    is_completed: bool
) -> schemas.CropStageTaskOut:
    """Toggle a task completion status."""
    task = db.query(CropStageTask).filter(CropStageTask.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    # Authorize schedule owner
    if task.schedule.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    task.is_completed = is_completed
    task.completed_at = datetime.utcnow() if is_completed else None
    db.commit()
    db.refresh(task)

    # If all tasks are completed, check if schedule should be marked completed
    all_tasks = task.schedule.tasks
    if all(t.is_completed for t in all_tasks) and len(all_tasks) > 0:
        task.schedule.status = "COMPLETED"
        task.schedule.stage = "COMPLETED"
        db.commit()

    return schemas.CropStageTaskOut.model_validate(task)


def add_custom_task(
    db: Session,
    user: User,
    schedule_id: int,
    data: schemas.CropStageTaskCreate
) -> schemas.CropStageTaskOut:
    """Add a custom farm activity/reminder to an existing crop schedule."""
    schedule = db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Crop schedule not found")

    if schedule.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    computed_due = data.due_date or (schedule.sowing_date + timedelta(days=data.day_offset))

    task = CropStageTask(
        schedule_id=schedule.schedule_id,
        day_offset=data.day_offset,
        task_title=data.task_title,
        task_type=data.task_type,
        description=data.description,
        recommended_product_name=data.recommended_product_name,
        dosage_instruction=data.dosage_instruction,
        due_date=computed_due,
        is_completed=False,
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    return schemas.CropStageTaskOut.model_validate(task)


def update_crop_schedule(
    db: Session,
    user: User,
    schedule_id: int,
    data: schemas.UserCropScheduleUpdate
) -> schemas.UserCropScheduleDetail:
    """Update schedule details (variety, status, or manual stage)."""
    schedule = db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Crop schedule not found")

    if schedule.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    if data.variety is not None:
        schedule.variety = data.variety
    if data.stage is not None:
        schedule.stage = data.stage
    if data.status is not None:
        schedule.status = data.status

    db.commit()
    return get_crop_schedule_detail(db, user, schedule_id)


def delete_crop_schedule(db: Session, user: User, schedule_id: int) -> Dict[str, str]:
    """Delete a crop schedule and all its tasks."""
    schedule = db.query(UserCropSchedule).filter(UserCropSchedule.schedule_id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Crop schedule not found")

    if schedule.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    db.delete(schedule)
    db.commit()
    return {"status": "deleted", "schedule_id": str(schedule_id)}
