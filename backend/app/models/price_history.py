from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


class PriceHistory(Base):
    """
    Immutable audit log of every price change applied to a product.

    Records are written by:
      - The products router (manual updates via PUT /products/{id})
      - The recommendations router (automated applies via POST /recommendations/{id}/apply)
      - The products router on initial creation (old_price = None)

    Never update or delete rows in this table — it is an append-only ledger.
    """

    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(
        Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    old_price = Column(Float, nullable=True)            # NULL for the initial price entry
    new_price = Column(Float, nullable=False)
    change_reason = Column(String(255), nullable=True)  # e.g. "strategy:COMPETITIVE", "manual_update"
    changed_by = Column(String(100), default="system")  # "system" | "api" | user identifier
    notes = Column(Text, nullable=True)                 # Full reasoning text from the engine

    changed_at = Column(DateTime, default=datetime.utcnow, index=True)

    product = relationship("Product", back_populates="price_history")
