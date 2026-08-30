"""
Pydantic schemas for the Weather & Smart Crop Advisory module.
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date


# ── Current Weather Schemas ──────────────────────────────────────────────────

class CurrentWeatherResponse(BaseModel):
    city: str = Field(description="City or region name")
    country: str = Field("IN", description="Country code")
    latitude: float = Field(description="Latitude coordinate")
    longitude: float = Field(description="Longitude coordinate")
    temperature: float = Field(description="Current temperature in Celsius")
    feels_like: float = Field(description="Feels like temperature in Celsius")
    temp_min: float = Field(description="Minimum temperature in Celsius")
    temp_max: float = Field(description="Maximum temperature in Celsius")
    humidity: int = Field(description="Humidity percentage (0-100%)")
    wind_speed: float = Field(description="Wind speed in km/h")
    rain_probability: int = Field(0, description="Rainfall probability percentage (0-100%)")
    rainfall_1h_mm: float = Field(0.0, description="Rainfall in last hour (mm)")
    condition: str = Field(description="Weather condition summary (e.g. Clear, Rain, Clouds)")
    description: str = Field(description="Detailed weather description")
    icon: str = Field(description="Weather icon code")
    fetched_at: datetime = Field(default_factory=datetime.utcnow)
    data_source: str = Field("OPENWEATHERMAP", description="OPENWEATHERMAP or MOCK_ENGINE")


# ── Forecast Schemas ─────────────────────────────────────────────────────────

class DailyForecastItem(BaseModel):
    date: str = Field(description="Forecast date YYYY-MM-DD")
    temp_day: float
    temp_min: float
    temp_max: float
    humidity: int
    wind_speed: float
    rain_probability: int
    condition: str
    description: str
    icon: str


class ForecastResponse(BaseModel):
    city: str
    latitude: float
    longitude: float
    forecast_days: List[DailyForecastItem]
    data_source: str


# ── Crop Advisory Schemas ────────────────────────────────────────────────────

class CropAdvisoryItem(BaseModel):
    category: str = Field(description="IRRIGATION, SPRAYING, FERTILIZER, HARVESTING, DISEASE_RISK")
    severity: str = Field(description="LOW, MEDIUM, HIGH, CRITICAL")
    title: str = Field(description="Concise advisory headline")
    advice: str = Field(description="Detailed actionable recommendation for farmers")
    condition_trigger: str = Field(description="Weather condition triggering this advice")


class CropAdvisoryResponse(BaseModel):
    city: str
    current_temperature: float
    current_humidity: int
    wind_speed: float
    rain_probability: int
    advisories_count: int
    advisories: List[CropAdvisoryItem]
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    data_source: str


# ── Crop Suitability Schemas ─────────────────────────────────────────────────

class CropSuitabilityResponse(BaseModel):
    crop_code: str
    crop_name: str
    suitability_level: str = Field(description="OPTIMAL, MODERATE, UNFAVORABLE")
    suitability_score: int = Field(description="Score from 0 to 100")
    current_temperature: float
    current_humidity: int
    ideal_temp_range: str
    season: str
    recommendations: List[str]
