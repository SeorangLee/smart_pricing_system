from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.strategy import PricingStrategy, ProductStrategy
from app.schemas.strategy import (
    PricingStrategyCreate,
    PricingStrategyUpdate,
    ProductStrategyCreate,
)


# ---------------------------------------------------------------------------
# PricingStrategy CRUD
# ---------------------------------------------------------------------------

def get_strategy(db: Session, strategy_id: int) -> PricingStrategy:
    s = db.query(PricingStrategy).filter(PricingStrategy.id == strategy_id).first()
    if not s:
        raise HTTPException(status_code=404, detail=f"Strategy {strategy_id} not found")
    return s


def get_strategies(db: Session, skip: int = 0, limit: int = 100) -> list[PricingStrategy]:
    return (
        db.query(PricingStrategy).order_by(PricingStrategy.id).offset(skip).limit(limit).all()
    )


def create_strategy(db: Session, data: PricingStrategyCreate) -> PricingStrategy:
    existing = db.query(PricingStrategy).filter(PricingStrategy.name == data.name).first()
    if existing:
        raise HTTPException(
            status_code=409, detail=f"Strategy named '{data.name}' already exists"
        )
    s = PricingStrategy(**data.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


def update_strategy(
    db: Session, strategy_id: int, data: PricingStrategyUpdate
) -> PricingStrategy:
    s = get_strategy(db, strategy_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(s, field, value)
    db.commit()
    db.refresh(s)
    return s


def delete_strategy(db: Session, strategy_id: int) -> dict:
    s = get_strategy(db, strategy_id)
    db.delete(s)
    db.commit()
    return {"message": f"Strategy {strategy_id} deleted"}


# ---------------------------------------------------------------------------
# Product ↔ Strategy assignments
# ---------------------------------------------------------------------------

def assign_strategy_to_product(
    db: Session, data: ProductStrategyCreate
) -> ProductStrategy:
    from app.services.product_service import get_product
    get_product(db, data.product_id)
    get_strategy(db, data.strategy_id)

    ps = ProductStrategy(**data.model_dump())
    db.add(ps)
    db.commit()
    db.refresh(ps)
    return ps


def get_product_strategies(db: Session, product_id: int) -> list[ProductStrategy]:
    return (
        db.query(ProductStrategy)
        .filter(
            ProductStrategy.product_id == product_id,
            ProductStrategy.is_active == 1,
        )
        .order_by(ProductStrategy.priority.asc())
        .all()
    )


def remove_product_strategy(db: Session, assignment_id: int) -> dict:
    ps = db.query(ProductStrategy).filter(ProductStrategy.id == assignment_id).first()
    if not ps:
        raise HTTPException(status_code=404, detail=f"Assignment {assignment_id} not found")
    db.delete(ps)
    db.commit()
    return {"message": f"Strategy assignment {assignment_id} removed"}
