"""
APMC Mandi Price Arbitrage & Profit Maximizer API Endpoints
"""
from typing import List, Optional
from fastapi import APIRouter, Query

from app.schemas.mandi import (
    MandiArbitrageRequest,
    MandiArbitrageResponse,
    CommodityListResponse,
    MandiPriceItem,
)
from app.services import mandi_service as services

router = APIRouter(prefix="/api/v1/mandi", tags=["Mandi Arbitrage & Profit Maximizer"])


@router.post("/arbitrage", response_model=MandiArbitrageResponse)
def compute_mandi_arbitrage(data: MandiArbitrageRequest):
    """
    Computes price arbitrage across APMC Mandis based on farmer location, crop quantity,
    and transport logistics. Identifies the Mandi with the HIGHEST Net Profit.
    """
    return services.compute_arbitrage(data)


@router.get("/commodities", response_model=CommodityListResponse)
def list_commodities():
    """
    Returns list of supported agricultural commodities and states for APMC Mandi tracking.
    """
    return services.get_supported_commodities()


@router.get("/prices", response_model=List[MandiPriceItem])
async def get_live_mandi_prices(
    commodity: str = Query("Onion", description="Commodity name (e.g. Onion, Wheat, Tomato)"),
    state: Optional[str] = Query(None, description="Filter by state (e.g. Maharashtra)")
):
    """
    Fetches daily live mandi commodity prices directly from Government of India Agmarknet API (data.gov.in).
    """
    return await services.fetch_live_agmarknet_prices(commodity=commodity, state=state)
