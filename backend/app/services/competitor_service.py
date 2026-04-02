from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.competitor import Competitor, CompetitorPrice
from app.schemas.competitor import CompetitorCreate, CompetitorUpdate, CompetitorPriceCreate


# ---------------------------------------------------------------------------
# Competitor CRUD
# ---------------------------------------------------------------------------

def get_competitor(db: Session, competitor_id: int) -> Competitor:
    c = db.query(Competitor).filter(Competitor.id == competitor_id).first()
    if not c:
        raise HTTPException(status_code=404, detail=f"Competitor {competitor_id} not found")
    return c


def get_competitors(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    active_only: bool = False,
    product_id: int | None = None,
) -> list[Competitor]:
    query = db.query(Competitor)
    if product_id is not None:
        query = query.filter(Competitor.product_id == product_id)
    if active_only:
        query = query.filter(Competitor.is_active == 1)
    return query.order_by(Competitor.id).offset(skip).limit(limit).all()


def create_competitor(db: Session, data: CompetitorCreate) -> Competitor:
    # Validate that the linked product actually exists
    from app.services.product_service import get_product
    get_product(db, data.product_id)

    c = Competitor(**data.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


def update_competitor(db: Session, competitor_id: int, data: CompetitorUpdate) -> Competitor:
    c = get_competitor(db, competitor_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(c, field, value)
    db.commit()
    db.refresh(c)
    return c


def delete_competitor(db: Session, competitor_id: int) -> dict:
    c = get_competitor(db, competitor_id)
    db.delete(c)
    db.commit()
    return {"message": f"Competitor {competitor_id} deleted"}


# ---------------------------------------------------------------------------
# Competitor price snapshots
# product_id is no longer on CompetitorPrice — it is reached via competitor.product_id
# ---------------------------------------------------------------------------

def add_competitor_price(db: Session, data: CompetitorPriceCreate) -> CompetitorPrice:
    # Validate that the competitor exists (implicitly validates the product link too)
    get_competitor(db, data.competitor_id)

    cp = CompetitorPrice(**data.model_dump())
    db.add(cp)
    db.commit()
    db.refresh(cp)
    return cp


def get_competitor_prices_for_product(
    db: Session, product_id: int, limit: int = 50
) -> list[CompetitorPrice]:
    """
    All price snapshots for every competitor linked to product_id (most recent first).
    Joins CompetitorPrice → Competitor to reach the product filter.
    """
    return (
        db.query(CompetitorPrice)
        .join(Competitor, CompetitorPrice.competitor_id == Competitor.id)
        .options(joinedload(CompetitorPrice.competitor))
        .filter(Competitor.product_id == product_id)
        .order_by(CompetitorPrice.recorded_at.desc())
        .limit(limit)
        .all()
    )


def get_latest_competitor_prices(db: Session, product_id: int) -> list[CompetitorPrice]:
    """
    The single most-recent price per competitor for product_id.
    Used by the pricing engine to get a clean market snapshot.
    Joins through Competitor to resolve the product filter.
    """
    # Subquery: latest recorded_at per competitor, scoped to competitors for this product
    subq = (
        db.query(
            CompetitorPrice.competitor_id,
            func.max(CompetitorPrice.recorded_at).label("max_recorded_at"),
        )
        .join(Competitor, CompetitorPrice.competitor_id == Competitor.id)
        .filter(Competitor.product_id == product_id)
        .group_by(CompetitorPrice.competitor_id)
        .subquery()
    )

    return (
        db.query(CompetitorPrice)
        .options(joinedload(CompetitorPrice.competitor))
        .join(
            subq,
            (CompetitorPrice.competitor_id == subq.c.competitor_id)
            & (CompetitorPrice.recorded_at == subq.c.max_recorded_at),
        )
        .all()
    )
