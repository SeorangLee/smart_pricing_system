from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


class Competitor(Base):
    """
    Represents a competing seller/marketplace tracked for a specific product.

    Each Competitor is linked to exactly one Product via product_id.
    Price history for this competitor is stored in CompetitorPrice.
    """

    __tablename__ = "competitors"

    id = Column(Integer, primary_key=True, index=True)

    # FK to the product this competitor sells — the core new link
    product_id = Column(
        Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )

    name = Column(String(255), nullable=False, index=True)
    url = Column(String(500), nullable=True)       # Competitor storefront URL
    description = Column(Text, nullable=True)
    is_active = Column(Integer, default=1)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Many competitors → one product
    product = relationship("Product", back_populates="competitors")
    # One competitor → many price snapshots
    competitor_prices = relationship(
        "CompetitorPrice", back_populates="competitor", cascade="all, delete-orphan"
    )


class CompetitorPrice(Base):
    """
    Point-in-time price snapshot for a Competitor.

    product_id is intentionally absent here — the product is derived
    through Competitor.product_id, eliminating redundancy.
    """

    __tablename__ = "competitor_prices"

    id = Column(Integer, primary_key=True, index=True)
    competitor_id = Column(
        Integer, ForeignKey("competitors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    price = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)        # e.g. "Black Friday sale", "bundle deal"
    recorded_at = Column(DateTime, default=datetime.utcnow, index=True)

    competitor = relationship("Competitor", back_populates="competitor_prices")
