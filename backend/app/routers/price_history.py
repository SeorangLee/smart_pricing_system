from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.price_history import PriceHistoryCreate, PriceHistoryResponse
from app.services.price_history_service import (
    get_all_price_history,
    get_price_history,
    record_price_change,
)

router = APIRouter(prefix="/price-history", tags=["Price History"])


@router.get(
    "/",
    response_model=list[PriceHistoryResponse],
    summary="All price-change events across every product (most recent first)",
)
def list_all_history(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, le=500),
    db: Session = Depends(get_db),
):
    return get_all_price_history(db, skip=skip, limit=limit)


@router.get(
    "/product/{product_id}",
    response_model=list[PriceHistoryResponse],
    summary="Price-change history for a specific product",
)
def list_product_history(
    product_id: int,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, le=500),
    db: Session = Depends(get_db),
):
    return get_price_history(db, product_id=product_id, skip=skip, limit=limit)


@router.post(
    "/",
    response_model=PriceHistoryResponse,
    status_code=201,
    summary="Manually record a price-change event",
    description=(
        "Normally price history is written automatically by the products and "
        "recommendations routers.  Use this endpoint to backfill records or "
        "log changes from external systems."
    ),
)
def create_history_entry(data: PriceHistoryCreate, db: Session = Depends(get_db)):
    return record_price_change(db, data)
