from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.competitor import (
    CompetitorCreate,
    CompetitorPriceCreate,
    CompetitorPriceResponse,
    CompetitorResponse,
    CompetitorUpdate,
)
from app.services import competitor_service

router = APIRouter(prefix="/competitors", tags=["Competitors"])


# ---------------------------------------------------------------------------
# Competitor CRUD
# ---------------------------------------------------------------------------

@router.get(
    "/",
    response_model=list[CompetitorResponse],
    summary="List all competitors",
    description="Optionally filter by product_id to get only competitors for that product.",
)
def list_competitors(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, le=500),
    product_id: int | None = Query(default=None, description="Filter by linked product"),
    active_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    return competitor_service.get_competitors(
        db, skip=skip, limit=limit, active_only=active_only, product_id=product_id
    )


@router.post(
    "/",
    response_model=CompetitorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a new competitor",
    description="product_id is required — every competitor must be linked to a product.",
)
def create_competitor(data: CompetitorCreate, db: Session = Depends(get_db)):
    return competitor_service.create_competitor(db, data)


@router.get(
    "/product/{product_id}",
    response_model=list[CompetitorResponse],
    summary="List all competitors for a product",
)
def list_competitors_for_product(
    product_id: int,
    active_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    return competitor_service.get_competitors(
        db, product_id=product_id, active_only=active_only
    )


@router.get("/{competitor_id}", response_model=CompetitorResponse)
def get_competitor(competitor_id: int, db: Session = Depends(get_db)):
    return competitor_service.get_competitor(db, competitor_id)


@router.put(
    "/{competitor_id}",
    response_model=CompetitorResponse,
    description="product_id cannot be changed after creation.",
)
def update_competitor(
    competitor_id: int, data: CompetitorUpdate, db: Session = Depends(get_db)
):
    return competitor_service.update_competitor(db, competitor_id, data)


@router.delete("/{competitor_id}", summary="Remove a competitor and all their price records")
def delete_competitor(competitor_id: int, db: Session = Depends(get_db)):
    return competitor_service.delete_competitor(db, competitor_id)


# ---------------------------------------------------------------------------
# Competitor price snapshots
# ---------------------------------------------------------------------------

@router.post(
    "/prices",
    response_model=CompetitorPriceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a competitor's price",
    description=(
        "Appends a new price snapshot for the given competitor. "
        "The product is inferred automatically from the competitor's product_id. "
        "Call repeatedly over time to build a price time-series."
    ),
)
def record_competitor_price(data: CompetitorPriceCreate, db: Session = Depends(get_db)):
    return competitor_service.add_competitor_price(db, data)


@router.get(
    "/prices/product/{product_id}",
    response_model=list[CompetitorPriceResponse],
    summary="Get all price snapshots for a product's competitors",
)
def get_competitor_prices(
    product_id: int,
    limit: int = Query(default=50, le=200),
    latest_only: bool = Query(
        default=False,
        description="When true, return only the most-recent price per competitor",
    ),
    db: Session = Depends(get_db),
):
    if latest_only:
        return competitor_service.get_latest_competitor_prices(db, product_id)
    return competitor_service.get_competitor_prices_for_product(db, product_id, limit=limit)
