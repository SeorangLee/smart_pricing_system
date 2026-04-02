from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.strategy import (
    PricingStrategyCreate,
    PricingStrategyResponse,
    PricingStrategyUpdate,
    ProductStrategyCreate,
    ProductStrategyResponse,
)
from app.services import strategy_service

router = APIRouter(prefix="/strategies", tags=["Strategies"])


# ---------------------------------------------------------------------------
# Pricing strategy CRUD
# ---------------------------------------------------------------------------

@router.get("/", response_model=list[PricingStrategyResponse], summary="List all strategies")
def list_strategies(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, le=500),
    db: Session = Depends(get_db),
):
    return strategy_service.get_strategies(db, skip=skip, limit=limit)


@router.post(
    "/",
    response_model=PricingStrategyResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new pricing strategy",
)
def create_strategy(data: PricingStrategyCreate, db: Session = Depends(get_db)):
    return strategy_service.create_strategy(db, data)


@router.get("/{strategy_id}", response_model=PricingStrategyResponse)
def get_strategy(strategy_id: int, db: Session = Depends(get_db)):
    return strategy_service.get_strategy(db, strategy_id)


@router.put("/{strategy_id}", response_model=PricingStrategyResponse)
def update_strategy(
    strategy_id: int, data: PricingStrategyUpdate, db: Session = Depends(get_db)
):
    return strategy_service.update_strategy(db, strategy_id, data)


@router.delete("/{strategy_id}", summary="Delete a strategy (also removes all assignments)")
def delete_strategy(strategy_id: int, db: Session = Depends(get_db)):
    return strategy_service.delete_strategy(db, strategy_id)


# ---------------------------------------------------------------------------
# Product ↔ Strategy assignments
# ---------------------------------------------------------------------------

@router.post(
    "/assign",
    response_model=ProductStrategyResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Assign a pricing strategy to a product",
    description=(
        "A product can have multiple strategies with different priorities. "
        "The engine always uses the lowest `priority` number (highest precedence) "
        "when generating a recommendation."
    ),
)
def assign_strategy(data: ProductStrategyCreate, db: Session = Depends(get_db)):
    return strategy_service.assign_strategy_to_product(db, data)


@router.get(
    "/product/{product_id}",
    response_model=list[ProductStrategyResponse],
    summary="Get all strategy assignments for a product",
)
def get_product_strategies(product_id: int, db: Session = Depends(get_db)):
    return strategy_service.get_product_strategies(db, product_id)


@router.delete(
    "/assign/{assignment_id}",
    summary="Remove a strategy assignment from a product",
)
def remove_assignment(assignment_id: int, db: Session = Depends(get_db)):
    return strategy_service.remove_product_strategy(db, assignment_id)
