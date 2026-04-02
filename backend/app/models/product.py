from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


class Product(Base):
    """
    Core entity. Represents a sellable item whose price this system manages.

    Price bounds:
        min_price  — floor; the engine will never recommend below this
        max_price  — ceiling; the engine will never recommend above this
        base_cost  — cost of goods; used by the COST_PLUS strategy
        current_price — the live selling price
    """

    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True, index=True)

    base_cost = Column(Float, nullable=False)       # Cost to produce / acquire
    current_price = Column(Float, nullable=False)   # Active selling price
    min_price = Column(Float, nullable=False)       # Price floor
    max_price = Column(Float, nullable=False)       # Price ceiling

    is_active = Column(Integer, default=1)          # 1 = listed, 0 = unlisted

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # ORM back-references
    price_history = relationship(
        "PriceHistory", back_populates="product", cascade="all, delete-orphan"
    )
    # Competitors that sell this product (replaces the old competitor_prices back-ref)
    competitors = relationship(
        "Competitor", back_populates="product", cascade="all, delete-orphan"
    )
    product_strategies = relationship(
        "ProductStrategy", back_populates="product", cascade="all, delete-orphan"
    )
