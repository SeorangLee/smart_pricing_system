from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PriceHistoryBase(BaseModel):
    product_id: int
    old_price: float | None = Field(None, description="None for the initial price entry")
    new_price: float = Field(..., gt=0)
    change_reason: str | None = Field(
        None,
        max_length=255,
        description='e.g. "initial_price", "manual_update", "strategy:COMPETITIVE"',
    )
    changed_by: str = Field(default="system", max_length=100)
    notes: str | None = None


class PriceHistoryCreate(PriceHistoryBase):
    pass


class PriceHistoryResponse(PriceHistoryBase):
    id: int
    changed_at: datetime

    model_config = ConfigDict(from_attributes=True)
