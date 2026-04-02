from sqlalchemy.orm import Session

from app.models.price_history import PriceHistory
from app.schemas.price_history import PriceHistoryCreate


def record_price_change(db: Session, data: PriceHistoryCreate) -> PriceHistory:
    """Append one price-change record. Treat this table as an append-only ledger."""
    entry = PriceHistory(**data.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def get_price_history(
    db: Session, product_id: int, skip: int = 0, limit: int = 100
) -> list[PriceHistory]:
    return (
        db.query(PriceHistory)
        .filter(PriceHistory.product_id == product_id)
        .order_by(PriceHistory.changed_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def get_all_price_history(
    db: Session, skip: int = 0, limit: int = 100
) -> list[PriceHistory]:
    return (
        db.query(PriceHistory)
        .order_by(PriceHistory.changed_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
