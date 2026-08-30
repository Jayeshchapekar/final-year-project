"""
Constants and Enums for the Weather & Crop Advisory module.
Includes severity levels, advisory categories, suitability levels, and crop thresholds.
"""
from enum import Enum


class AlertSeverity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class AdvisoryCategory(str, Enum):
    IRRIGATION = "IRRIGATION"
    SPRAYING = "SPRAYING"
    FERTILIZER = "FERTILIZER"
    HARVESTING = "HARVESTING"
    DISEASE_RISK = "DISEASE_RISK"
    GENERAL = "GENERAL"


class SuitabilityLevel(str, Enum):
    OPTIMAL = "OPTIMAL"
    MODERATE = "MODERATE"
    UNFAVORABLE = "UNFAVORABLE"


# Standard weather safety thresholds for agriculture
TEMP_HEATWAVE_THRESHOLD = 38.0  # °C
TEMP_FROST_THRESHOLD = 4.0      # °C
WIND_HIGH_THRESHOLD = 20.0       # km/h
HUMIDITY_HIGH_THRESHOLD = 80.0   # %
RAIN_HEAVY_THRESHOLD = 15.0      # mm/h or forecast >60%

# Indian Crop ideal weather profiles
CROP_WEATHER_PROFILES = {
    "wheat": {
        "name": "Wheat",
        "min_temp": 10.0,
        "max_temp": 25.0,
        "ideal_temp_min": 15.0,
        "ideal_temp_max": 22.0,
        "max_humidity": 70.0,
        "season": "Rabi (Winter)",
    },
    "rice": {
        "name": "Rice / Paddy",
        "min_temp": 20.0,
        "max_temp": 38.0,
        "ideal_temp_min": 24.0,
        "ideal_temp_max": 32.0,
        "max_humidity": 90.0,
        "season": "Kharif (Monsoon)",
    },
    "cotton": {
        "name": "Cotton",
        "min_temp": 18.0,
        "max_temp": 35.0,
        "ideal_temp_min": 21.0,
        "ideal_temp_max": 30.0,
        "max_humidity": 75.0,
        "season": "Kharif (Monsoon)",
    },
    "sugarcane": {
        "name": "Sugarcane",
        "min_temp": 20.0,
        "max_temp": 38.0,
        "ideal_temp_min": 27.0,
        "ideal_temp_max": 35.0,
        "max_humidity": 85.0,
        "season": "Annual",
    },
    "soybean": {
        "name": "Soybean",
        "min_temp": 15.0,
        "max_temp": 32.0,
        "ideal_temp_min": 20.0,
        "ideal_temp_max": 30.0,
        "max_humidity": 80.0,
        "season": "Kharif (Monsoon)",
    },
    "tomato": {
        "name": "Tomato",
        "min_temp": 12.0,
        "max_temp": 30.0,
        "ideal_temp_min": 18.0,
        "ideal_temp_max": 27.0,
        "max_humidity": 70.0,
        "season": "All Season",
    },
}
