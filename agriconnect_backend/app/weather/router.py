"""
FastAPI router for the Weather & Smart Crop Advisory module.
Prefix in main.py: /api/v1 -> Full endpoints start with /api/v1/weather
"""
from typing import Optional
from fastapi import APIRouter, Query, Path, status, Request
from app.core.config import settings
from app.core.limiter import limiter
from app.weather import schemas, service

router = APIRouter(prefix="/weather", tags=["Weather & Crop Advisory"])


@router.get("/current", response_model=schemas.CurrentWeatherResponse)
@limiter.limit(settings.RATE_LIMIT_WEATHER)
def get_current_weather(
    request: Request,
    city: Optional[str] = Query(None, description="City name (e.g. Shirpur, Pune, Delhi)"),
    lat: Optional[float] = Query(None, alias="lat", description="Latitude (-90.0 to 90.0)"),
    lon: Optional[float] = Query(None, alias="lon", description="Longitude (-180.0 to 180.0)"),
):
    """
    Fetch current weather metrics (temperature, humidity, wind, rainfall).
    Supports live OpenWeatherMap API or mock engine fallback.
    """
    return service.fetch_current_weather(city=city, lat=lat, lon=lon)


@router.get("/forecast", response_model=schemas.ForecastResponse)
@limiter.limit(settings.RATE_LIMIT_WEATHER)
def get_weather_forecast(
    request: Request,
    city: Optional[str] = Query(None, description="City name"),
    lat: Optional[float] = Query(None, alias="lat"),
    lon: Optional[float] = Query(None, alias="lon"),
):
    """Fetch 5-day weather forecast daily summary for agricultural planning."""
    return service.fetch_5day_forecast(city=city, lat=lat, lon=lon)


@router.get("/advisory", response_model=schemas.CropAdvisoryResponse)
@limiter.limit(settings.RATE_LIMIT_WEATHER)
def get_crop_advisories(
    request: Request,
    city: Optional[str] = Query(None, description="City name"),
    lat: Optional[float] = Query(None, alias="lat"),
    lon: Optional[float] = Query(None, alias="lon"),
):
    """
    Rules Engine: Generates smart, automated agricultural advisories
    (Irrigation, Spraying, Fertilizer, Harvest, Disease Risk) based on weather.
    """
    return service.generate_crop_advisories(city=city, lat=lat, lon=lon)


@router.get("/crops/{crop_name}/suitability", response_model=schemas.CropSuitabilityResponse)
@limiter.limit(settings.RATE_LIMIT_WEATHER)
def check_crop_suitability(
    request: Request,
    crop_name: str = Path(..., description="wheat, rice, cotton, sugarcane, soybean, tomato"),
    city: Optional[str] = Query(None, description="City name"),
    lat: Optional[float] = Query(None, alias="lat"),
    lon: Optional[float] = Query(None, alias="lon"),
):
    """Assess suitability score (0-100) and recommendations for growing a specific crop under current weather."""
    return service.assess_crop_suitability(crop_name=crop_name, city=city, lat=lat, lon=lon)
