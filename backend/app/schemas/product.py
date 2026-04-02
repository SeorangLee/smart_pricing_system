from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    sku: str = Field(..., min_length=1, max_length=100)
    description: str | None = None
    category: str | None = None
    base_cost: float = Field(..., gt=0, description="Cost to produce or acquire the product")
    current_price: float = Field(..., gt=0, description="Active selling price")
    min_price: float = Field(..., gt=0, description="Price floor — engine never recommends below this")
    max_price: float = Field(..., gt=0, description="Price ceiling — engine never recommends above this")
    is_active: int = Field(default=1, ge=0, le=1)

    # Pydantic v2: mode="after" runs once all fields are already validated
    @model_validator(mode="after")
    def validate_price_bounds(self) -> "ProductBase":
        if self.max_price < self.min_price:
            raise ValueError("max_price must be >= min_price")
        if self.current_price < self.min_price:
            raise ValueError("current_price must be >= min_price")
        if self.current_price > self.max_price:
            raise ValueError("current_price must be <= max_price")
        return self


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    """Partial-update schema — every field is optional."""
    name: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    category: str | None = None
    base_cost: float | None = Field(None, gt=0)
    current_price: float | None = Field(None, gt=0)
    min_price: float | None = Field(None, gt=0)
    max_price: float | None = Field(None, gt=0)
    is_active: int | None = Field(None, ge=0, le=1)


class ProductResponse(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    # Pydantic v2: ConfigDict replaces inner class Config
    model_config = ConfigDict(from_attributes=True)
