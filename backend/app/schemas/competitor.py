from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Competitor
# ---------------------------------------------------------------------------

class CompetitorBase(BaseModel):
    product_id: int = Field(..., description="The product this competitor sells")
    name: str = Field(..., min_length=1, max_length=255)
    url: str | None = Field(None, max_length=500, description="Competitor storefront URL")
    description: str | None = None
    is_active: int = Field(default=1, ge=0, le=1)


class CompetitorCreate(CompetitorBase):
    pass


class CompetitorUpdate(BaseModel):
    """All fields optional — send only what needs to change."""
    name: str | None = Field(None, min_length=1, max_length=255)
    url: str | None = Field(None, max_length=500)
    description: str | None = None
    is_active: int | None = Field(None, ge=0, le=1)
    # product_id is intentionally excluded from updates —
    # re-assigning a competitor to a different product should be
    # done by deleting and re-creating.


class CompetitorResponse(CompetitorBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# CompetitorPrice  (time-series price snapshots)
# product_id is no longer here — it is derived through Competitor.product_id
# ---------------------------------------------------------------------------

class CompetitorPriceBase(BaseModel):
    competitor_id: int = Field(..., description="The competitor whose price is being recorded")
    price: float = Field(..., gt=0)
    notes: str | None = Field(None, description='e.g. "Black Friday sale", "bundle deal"')


class CompetitorPriceCreate(CompetitorPriceBase):
    pass


class CompetitorPriceResponse(CompetitorPriceBase):
    id: int
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)
