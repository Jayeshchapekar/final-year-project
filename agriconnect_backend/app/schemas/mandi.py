"""
Pydantic Schemas for APMC Mandi Price Arbitrage & Profit Maximizer Module
"""
from typing import List, Optional
from pydantic import BaseModel, Field


class MandiArbitrageRequest(BaseModel):
    commodity: str = Field(..., example="Onion", description="Name of crop/commodity (e.g., Onion, Wheat, Tomato)")
    quantity_quintals: float = Field(..., gt=0, example=50.0, description="Quantity in quintals (1 quintal = 100 kg)")
    user_latitude: Optional[float] = Field(None, example=18.5204, description="Farmer/User Latitude")
    user_longitude: Optional[float] = Field(None, example=73.8567, description="Farmer/User Longitude")
    state: Optional[str] = Field("Maharashtra", example="Maharashtra", description="State filter")
    district: Optional[str] = Field(None, example="Pune", description="District name fallback if lat/lng not provided")
    max_radius_km: float = Field(250.0, gt=0, example=200.0, description="Maximum search radius in kilometers")
    transport_cost_per_km: float = Field(18.0, ge=0, example=18.0, description="Roundtrip transport vehicle rate in ₹/km")
    mandi_cess_percent: float = Field(1.0, ge=0, example=1.0, description="Mandi tax / cess percentage (e.g. 1%)")


class MandiCalculationItem(BaseModel):
    mandi_name: str
    district: str
    state: str
    commodity: str
    variety: str
    modal_price_per_quintal: float
    min_price_per_quintal: float
    max_price_per_quintal: float
    distance_km: float
    gross_revenue: float
    transport_cost: float
    mandi_cess_amount: float
    net_profit: float
    profit_margin_percent: float
    is_recommended: bool = False
    is_nearest: bool = False
    arrival_date: str
    latitude: float
    longitude: float


class MandiArbitrageResponse(BaseModel):
    commodity: str
    quantity_quintals: float
    user_location_summary: str
    best_option: Optional[MandiCalculationItem] = None
    nearest_option: Optional[MandiCalculationItem] = None
    extra_profit_gain: float = 0.0
    candidate_mandis_count: int
    candidate_mandis: List[MandiCalculationItem]
    data_source: str


class CommodityInfo(BaseModel):
    name: str
    category: str
    unit: str = "₹/Quintal"


class CommodityListResponse(BaseModel):
    commodities: List[CommodityInfo]
    states: List[str]


class MandiPriceItem(BaseModel):
    state: str
    district: str
    market: str
    commodity: str
    variety: str
    arrival_date: str
    min_price: float
    max_price: float
    modal_price: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None
