from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class StrategyType(str, Enum):
    COMPETITIVE = "COMPETITIVE"
    COST_PLUS = "COST_PLUS"
    TIME_BASED = "TIME_BASED"
    DEMAND_BASED = "DEMAND_BASED"


# ---------------------------------------------------------------------------
# PricingStrategy
# ---------------------------------------------------------------------------

class PricingStrategyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    strategy_type: StrategyType
    config: dict[str, Any] = Field(
        default_factory=dict,
        description="Strategy-specific parameters — see model docstring for keys per type",
    )
    is_active: int = Field(default=1, ge=0, le=1)


class PricingStrategyCreate(PricingStrategyBase):
    pass


class PricingStrategyUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    strategy_type: StrategyType | None = None
    config: dict[str, Any] | None = None
    is_active: int | None = Field(None, ge=0, le=1)


class PricingStrategyResponse(PricingStrategyBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# ProductStrategy  (product ↔ strategy assignment)
# ---------------------------------------------------------------------------

class ProductStrategyBase(BaseModel):
    product_id: int
    strategy_id: int
    priority: int = Field(default=1, ge=1, description="Lower number = higher precedence")
    is_active: int = Field(default=1, ge=0, le=1)


class ProductStrategyCreate(ProductStrategyBase):
    pass


class ProductStrategyResponse(ProductStrategyBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
