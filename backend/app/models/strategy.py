from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.types import JSON

from app.core.database import Base


class PricingStrategy(Base):
    """
    Defines a pricing algorithm and its configuration.

    Strategy types
    --------------
    COMPETITIVE
        Price relative to tracked competitor prices.
        Config keys:
            method          : "match_lowest" | "beat_lowest" | "match_average" | "beat_average"
            adjustment_pct  : float  (e.g. 0.02 → undercut reference by 2%)

    COST_PLUS
        Price = base_cost × (1 + margin_pct).
        Config keys:
            margin_pct      : float  (e.g. 0.30 → 30% gross margin)

    TIME_BASED
        Apply a multiplier to current_price based on the current UTC hour.
        Config keys:
            peak_hours          : list[int]  (e.g. [9,10,11,12,13,14,15,16,17])
            peak_multiplier     : float  (e.g. 1.10)
            off_peak_multiplier : float  (e.g. 0.95)

    DEMAND_BASED
        Use recent price-change frequency as a demand proxy.
        Config keys:
            lookback_days           : int    (e.g. 7)
            high_change_threshold   : int    (e.g. 5)
            high_demand_multiplier  : float  (e.g. 1.05)
            low_demand_multiplier   : float  (e.g. 0.97)
    """

    __tablename__ = "pricing_strategies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    strategy_type = Column(String(50), nullable=False)      # See docstring above
    config = Column(JSON, nullable=False, default=dict)     # Strategy-specific parameters (JSON)
    is_active = Column(Integer, default=1)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    product_strategies = relationship(
        "ProductStrategy", back_populates="strategy", cascade="all, delete-orphan"
    )


class ProductStrategy(Base):
    """
    Many-to-many join between products and strategies, with a priority field.
    Lower priority number = evaluated first.
    The recommendation engine picks the highest-priority (lowest number) active assignment.
    """

    __tablename__ = "product_strategies"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(
        Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    strategy_id = Column(
        Integer, ForeignKey("pricing_strategies.id", ondelete="CASCADE"), nullable=False
    )
    priority = Column(Integer, default=1)   # 1 = highest priority
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)

    product = relationship("Product", back_populates="product_strategies")
    strategy = relationship("PricingStrategy", back_populates="product_strategies")
