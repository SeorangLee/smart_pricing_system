from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CompetitorPriceInfo(BaseModel):
    """Slim view of a competitor's price snapshot, embedded inside recommendations."""
    competitor_id: int
    competitor_name: str
    price: float
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PriceRecommendation(BaseModel):
    """
    Full recommendation payload returned by the pricing engine.

    price_difference     = recommended_price - current_price
    price_difference_pct = % change relative to current_price
    reasoning            = human-readable explanation of the derived price
    competitor_data      = latest competitor prices used as input (may be empty)
    """
    product_id: int
    product_name: str
    product_sku: str
    current_price: float
    recommended_price: float
    price_difference: float
    price_difference_pct: float
    min_price: float
    max_price: float
    strategy_applied: str | None
    strategy_type: str | None
    reasoning: str
    competitor_data: list[CompetitorPriceInfo]
    generated_at: datetime
