"""
Business logic and OpenWeatherMap integration for the Weather & Smart Crop Advisory module.
Supports live OpenWeatherMap API queries with seamless fallback to Mock Weather Engine.
"""
import re
import random
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
import httpx
from fastapi import HTTPException, status

from app.core.config import settings
from app.weather import schemas, constants
from app.weather.constants import (
    AlertSeverity,
    AdvisoryCategory,
    SuitabilityLevel,
    CROP_WEATHER_PROFILES,
    TEMP_HEATWAVE_THRESHOLD,
    TEMP_FROST_THRESHOLD,
    WIND_HIGH_THRESHOLD,
    HUMIDITY_HIGH_THRESHOLD,
)

logger = logging.getLogger(__name__)

OPENWEATHER_BASE_URL = "https://api.openweathermap.org/data/2.5"


# ── Input Sanitization & Validation Helpers ─────────────────────────────────

def sanitize_city(city: Optional[str]) -> Optional[str]:
    """Sanitize city query parameter to prevent parameter injection / SSRF."""
    if not city:
        return None
    clean = re.sub(r'[^a-zA-Z0-9\s,\.\-]', '', city.strip())
    return clean[:50] if clean else None


def validate_coordinates(lat: Optional[float], lon: Optional[float]) -> None:
    """Validate latitude and longitude ranges."""
    if lat is not None and (lat < -90.0 or lat > 90.0):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Latitude must be between -90.0 and +90.0 degrees.",
        )
    if lon is not None and (lon < -180.0 or lon > 180.0):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Longitude must be between -180.0 and +180.0 degrees.",
        )


# ── Mock Weather Engine (Fallback) ─────────────────────────────────────────

def _generate_mock_current_weather(city: Optional[str], lat: Optional[float], lon: Optional[float]) -> schemas.CurrentWeatherResponse:
    """Generate realistic location-aware mock weather data when API key is missing or offline."""
    city_name = city or "Shirpur, Dhule"
    lat_val = lat if lat is not None else 21.35
    lon_val = lon if lon is not None else 74.88

    # Deterministic base temperature by city length
    seed_val = sum(ord(c) for c in city_name)
    temp = round(28.5 + (seed_val % 7) - 3.0, 1)
    feels_like = round(temp + 1.8, 1)
    temp_min = round(temp - 3.5, 1)
    temp_max = round(temp + 4.2, 1)
    humidity = 65 + (seed_val % 25)
    wind_speed = round(12.0 + (seed_val % 10), 1)
    rain_prob = (seed_val * 7) % 65

    condition = "Clear" if rain_prob < 30 else ("Clouds" if rain_prob < 55 else "Rain")
    description = "clear sky" if condition == "Clear" else ("scattered clouds" if condition == "Clouds" else "light rain")
    icon = "01d" if condition == "Clear" else ("03d" if condition == "Clouds" else "10d")

    return schemas.CurrentWeatherResponse(
        city=city_name,
        country="IN",
        latitude=lat_val,
        longitude=lon_val,
        temperature=temp,
        feels_like=feels_like,
        temp_min=temp_min,
        temp_max=temp_max,
        humidity=humidity,
        wind_speed=wind_speed,
        rain_probability=rain_prob,
        rainfall_1h_mm=2.5 if condition == "Rain" else 0.0,
        condition=condition,
        description=description,
        icon=icon,
        data_source="MOCK_ENGINE",
    )


def _generate_mock_forecast(city: Optional[str], lat: Optional[float], lon: Optional[float]) -> schemas.ForecastResponse:
    """Generate 5-day daily forecast mock data."""
    city_name = city or "Shirpur, Dhule"
    lat_val = lat if lat is not None else 21.35
    lon_val = lon if lon is not None else 74.88

    now = datetime.now(timezone.utc)
    items = []

    conditions = [("Clear", "01d", "sunny sky"), ("Clouds", "02d", "few clouds"), ("Rain", "10d", "moderate rain"), ("Clear", "01d", "clear sky"), ("Clouds", "04d", "overcast clouds")]

    for i in range(5):
        day_date = (now + timedelta(days=i)).strftime("%Y-%m-%d")
        cond, icon, desc = conditions[i % len(conditions)]
        temp_base = 29.0 + i * 0.5
        items.append(
            schemas.DailyForecastItem(
                date=day_date,
                temp_day=round(temp_base, 1),
                temp_min=round(temp_base - 4.0, 1),
                temp_max=round(temp_base + 3.5, 1),
                humidity=60 + i * 3,
                wind_speed=14.0 + i,
                rain_probability=20 if cond == "Clear" else (40 if cond == "Clouds" else 75),
                condition=cond,
                description=desc,
                icon=icon,
            )
        )

    return schemas.ForecastResponse(
        city=city_name,
        latitude=lat_val,
        longitude=lon_val,
        forecast_days=items,
        data_source="MOCK_ENGINE",
    )


# ── Live OpenWeatherMap API Integration ─────────────────────────────────────

def fetch_current_weather(
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> schemas.CurrentWeatherResponse:
    """Fetch current weather from OpenWeatherMap API or fallback to mock engine."""
    clean_city = sanitize_city(city)
    validate_coordinates(lat, lon)

    api_key = settings.OPENWEATHER_API_KEY
    is_key_valid = api_key and api_key != "your_openweather_api_key" and len(api_key) > 10

    if not is_key_valid:
        return _generate_mock_current_weather(clean_city, lat, lon)

    # Call OpenWeatherMap live API
    try:
        params = {"appid": api_key, "units": "metric"}
        if lat is not None and lon is not None:
            params["lat"] = lat
            params["lon"] = lon
        elif clean_city:
            params["q"] = clean_city
        else:
            params["q"] = "Shirpur,IN"

        with httpx.Client(timeout=4.0) as client:
            resp = client.get(f"{OPENWEATHER_BASE_URL}/weather", params=params)

        if resp.status_code != 200:
            logger.warning(f"OpenWeatherMap API status {resp.status_code}, falling back to Mock Engine.")
            return _generate_mock_current_weather(clean_city, lat, lon)

        data = resp.json()
        main = data.get("main", {})
        wind = data.get("wind", {})
        weather_list = data.get("weather", [{}])
        weather_first = weather_list[0] if weather_list else {}
        rain = data.get("rain", {})

        return schemas.CurrentWeatherResponse(
            city=data.get("name", clean_city or "Unknown Location"),
            country=data.get("sys", {}).get("country", "IN"),
            latitude=data.get("coord", {}).get("lat", lat or 0.0),
            longitude=data.get("coord", {}).get("lon", lon or 0.0),
            temperature=round(main.get("temp", 28.0), 1),
            feels_like=round(main.get("feels_like", 29.0), 1),
            temp_min=round(main.get("temp_min", 25.0), 1),
            temp_max=round(main.get("temp_max", 32.0), 1),
            humidity=int(main.get("humidity", 60)),
            wind_speed=round(wind.get("speed", 3.6) * 3.6, 1),  # m/s to km/h
            rain_probability=70 if "rain" in weather_first.get("main", "").lower() else 10,
            rainfall_1h_mm=round(rain.get("1h", 0.0), 2),
            condition=weather_first.get("main", "Clear"),
            description=weather_first.get("description", "clear sky"),
            icon=weather_first.get("icon", "01d"),
            data_source="OPENWEATHERMAP",
        )
    except Exception as e:
        logger.warning(f"OpenWeatherMap fetch failed ({e}), using Mock Engine.")
        return _generate_mock_current_weather(clean_city, lat, lon)


def fetch_5day_forecast(
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> schemas.ForecastResponse:
    """Fetch 5-day weather forecast."""
    clean_city = sanitize_city(city)
    validate_coordinates(lat, lon)

    api_key = settings.OPENWEATHER_API_KEY
    is_key_valid = api_key and api_key != "your_openweather_api_key" and len(api_key) > 10

    if not is_key_valid:
        return _generate_mock_forecast(clean_city, lat, lon)

    try:
        params = {"appid": api_key, "units": "metric"}
        if lat is not None and lon is not None:
            params["lat"] = lat
            params["lon"] = lon
        elif clean_city:
            params["q"] = clean_city
        else:
            params["q"] = "Shirpur,IN"

        with httpx.Client(timeout=4.0) as client:
            resp = client.get(f"{OPENWEATHER_BASE_URL}/forecast", params=params)

        if resp.status_code != 200:
            return _generate_mock_forecast(clean_city, lat, lon)

        data = resp.json()
        forecast_list = data.get("list", [])
        city_name = data.get("city", {}).get("name", clean_city or "Location")

        # Group 3-hour forecasts by date
        daily_map: Dict[str, List[dict]] = {}
        for entry in forecast_list:
            dt_txt = entry.get("dt_txt", "")
            if not dt_txt:
                continue
            day_str = dt_txt.split(" ")[0]
            if day_str not in daily_map:
                daily_map[day_str] = []
            daily_map[day_str].append(entry)

        items = []
        for day_str, entries in list(daily_map.items())[:5]:
            temps = [e.get("main", {}).get("temp", 28.0) for e in entries]
            hums = [e.get("main", {}).get("humidity", 60) for e in entries]
            winds = [e.get("wind", {}).get("speed", 3.0) * 3.6 for e in entries]
            pops = [int(e.get("pop", 0.0) * 100) for e in entries]

            mid_entry = entries[len(entries) // 2]
            weather_obj = mid_entry.get("weather", [{}])[0]

            items.append(
                schemas.DailyForecastItem(
                    date=day_str,
                    temp_day=round(sum(temps) / len(temps), 1),
                    temp_min=round(min(temps), 1),
                    temp_max=round(max(temps), 1),
                    humidity=int(sum(hums) / len(hums)),
                    wind_speed=round(sum(winds) / len(winds), 1),
                    rain_probability=max(pops) if pops else 0,
                    condition=weather_obj.get("main", "Clear"),
                    description=weather_obj.get("description", "clear sky"),
                    icon=weather_obj.get("icon", "01d"),
                )
            )

        return schemas.ForecastResponse(
            city=city_name,
            latitude=lat or 0.0,
            longitude=lon or 0.0,
            forecast_days=items,
            data_source="OPENWEATHERMAP",
        )
    except Exception as e:
        logger.warning(f"Forecast fetch failed ({e}), using Mock Engine.")
        return _generate_mock_forecast(clean_city, lat, lon)


# ── Smart Agricultural Crop Advisory Engine ─────────────────────────────────

def generate_crop_advisories(
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> schemas.CropAdvisoryResponse:
    """
    Rules Engine: Analyzes current and forecasted weather conditions to generate
    actionable agricultural recommendations for farmers.
    """
    weather = fetch_current_weather(city, lat, lon)
    advisories: List[schemas.CropAdvisoryItem] = []

    temp = weather.temperature
    humidity = weather.humidity
    wind = weather.wind_speed
    rain_prob = weather.rain_probability
    rain_mm = weather.rainfall_1h_mm

    # Rule 1: Irrigation Advisory
    if rain_prob > 60 or rain_mm > 5.0:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.IRRIGATION.value,
                severity=AlertSeverity.HIGH.value,
                title="Postpone Irrigation",
                advice="High rainfall is predicted. Postpone field irrigation to prevent waterlogging, soil erosion, and root rot.",
                condition_trigger=f"Rain probability {rain_prob}% / {rain_mm}mm rain",
            )
        )
    elif temp > TEMP_HEATWAVE_THRESHOLD:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.IRRIGATION.value,
                severity=AlertSeverity.MEDIUM.value,
                title="Increase Light Evening Irrigation",
                advice=f"Extreme temperature ({temp}°C) detected. Apply light evening irrigation to protect standing crops from heat stress and wilting.",
                condition_trigger=f"Temperature {temp}°C > {TEMP_HEATWAVE_THRESHOLD}°C",
            )
        )

    # Rule 2: Chemical & Pesticide Spraying Advisory
    if wind > WIND_HIGH_THRESHOLD:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.SPRAYING.value,
                severity=AlertSeverity.HIGH.value,
                title="Avoid Chemical & Pesticide Spraying",
                advice=f"Wind speed is high ({wind} km/h). Spraying now will cause chemical drift, wasting inputs and endangering adjacent fields.",
                condition_trigger=f"Wind speed {wind} km/h > {WIND_HIGH_THRESHOLD} km/h",
            )
        )
    elif rain_prob > 50:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.SPRAYING.value,
                severity=AlertSeverity.MEDIUM.value,
                title="Delay Foliar Pesticide Application",
                advice="Imminent rain will wash away sprayed chemicals. Delay foliar application until weather clears.",
                condition_trigger=f"Rain probability {rain_prob}%",
            )
        )

    # Rule 3: Fungal & Bacterial Disease Risk Warning
    if humidity >= HUMIDITY_HIGH_THRESHOLD and temp >= 20.0:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.DISEASE_RISK.value,
                severity=AlertSeverity.CRITICAL.value,
                title="High Fungal Disease & Blight Risk Warning",
                advice=f"High humidity ({humidity}%) and warm temperature ({temp}°C) create prime conditions for Powdery Mildew, Rust, and Late Blight. Inspect crop leaves daily.",
                condition_trigger=f"Humidity {humidity}% & Temp {temp}°C",
            )
        )

    # Rule 4: Top-Dressing Fertilizer Application
    if rain_prob > 60:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.FERTILIZER.value,
                severity=AlertSeverity.MEDIUM.value,
                title="Delay Top-Dressing Nitrogenous Fertilizers",
                advice="Do not apply Urea or top-dressing fertilizers today. Heavy rainfall will leach fertilizers into groundwater.",
                condition_trigger=f"Rain probability {rain_prob}%",
            )
        )

    # Rule 5: Harvesting & Crop Storage Safety
    if rain_prob > 70 or rain_mm > 10.0:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.HARVESTING.value,
                severity=AlertSeverity.CRITICAL.value,
                title="Emergency Produce Cover & Storage Advisory",
                advice="Heavy downpour imminent! Move harvested produce to covered sheds or cover open threshed grain with tarpaulins immediately.",
                condition_trigger=f"Rain probability {rain_prob}%",
            )
        )

    # Rule 6: Frost Warning (Winter Crops)
    if temp <= TEMP_FROST_THRESHOLD:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.GENERAL.value,
                severity=AlertSeverity.CRITICAL.value,
                title="Frost Warning for Standing Rabi Crops",
                advice=f"Low night temperature ({temp}°C) may cause frost damage. Create light smoke around fields or give light evening irrigation.",
                condition_trigger=f"Temperature {temp}°C <= {TEMP_FROST_THRESHOLD}°C",
            )
        )

    # Default general advisory if conditions are clear
    if not advisories:
        advisories.append(
            schemas.CropAdvisoryItem(
                category=AdvisoryCategory.GENERAL.value,
                severity=AlertSeverity.LOW.value,
                title="Favorable Weather for Standard Field Operations",
                advice=f"Weather conditions in {weather.city} are clear and optimal for routine field weeding, land preparation, and harvesting.",
                condition_trigger=f"Temperature {temp}°C, Humidity {humidity}%, Wind {wind}km/h",
            )
        )

    return schemas.CropAdvisoryResponse(
        city=weather.city,
        current_temperature=weather.temperature,
        current_humidity=weather.humidity,
        wind_speed=weather.wind_speed,
        rain_probability=weather.rain_probability,
        advisories_count=len(advisories),
        advisories=advisories,
        data_source=weather.data_source,
    )


# ── Crop Suitability Evaluator ───────────────────────────────────────────────

def assess_crop_suitability(
    crop_name: str,
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> schemas.CropSuitabilityResponse:
    """Assess whether current weather conditions are suitable for a specific crop."""
    key = crop_name.lower().strip()
    if key not in CROP_WEATHER_PROFILES:
        valid_crops = ", ".join(CROP_WEATHER_PROFILES.keys())
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Crop '{crop_name}' not found. Supported crops: {valid_crops}",
        )

    profile = CROP_WEATHER_PROFILES[key]
    weather = fetch_current_weather(city, lat, lon)
    temp = weather.temperature
    humidity = weather.humidity

    score = 100
    recommendations = []

    # Temperature checks
    if temp < profile["min_temp"]:
        score -= 40
        recommendations.append(f"Current temperature ({temp}°C) is below minimum threshold ({profile['min_temp']}°C) for {profile['name']}.")
    elif temp > profile["max_temp"]:
        score -= 40
        recommendations.append(f"Current temperature ({temp}°C) exceeds maximum threshold ({profile['max_temp']}°C) for {profile['name']}.")
    elif profile["ideal_temp_min"] <= temp <= profile["ideal_temp_max"]:
        recommendations.append(f"Current temperature ({temp}°C) is in the ideal range ({profile['ideal_temp_min']}°C - {profile['ideal_temp_max']}°C).")
    else:
        score -= 15

    # Humidity check
    if humidity > profile["max_humidity"]:
        score -= 20
        recommendations.append(f"High humidity ({humidity}%) increases fungal disease risk for {profile['name']}.")

    score = max(0, min(100, score))

    if score >= 75:
        level = SuitabilityLevel.OPTIMAL.value
    elif score >= 45:
        level = SuitabilityLevel.MODERATE.value
    else:
        level = SuitabilityLevel.UNFAVORABLE.value

    return schemas.CropSuitabilityResponse(
        crop_code=key,
        crop_name=profile["name"],
        suitability_level=level,
        suitability_score=score,
        current_temperature=temp,
        current_humidity=humidity,
        ideal_temp_range=f"{profile['ideal_temp_min']}°C - {profile['ideal_temp_max']}°C",
        season=profile["season"],
        recommendations=recommendations,
    )
