from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.price_history import PriceHistoryCreate
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate
from app.services import product_service
from app.services.price_history_service import record_price_change

router = APIRouter(prefix="/products", tags=["Products"])


@router.get(
    "/",
    response_model=list[ProductResponse],
    summary="List all products",
)
def list_products(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, le=500),
    category: Optional[str] = Query(default=None, description="Filter by category"),
    active_only: bool = Query(default=False, description="Return only active products"),
    db: Session = Depends(get_db),
):
    return product_service.get_products(
        db, skip=skip, limit=limit, category=category, active_only=active_only
    )


@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new product",
)
def create_product(data: ProductCreate, db: Session = Depends(get_db)):
    product = product_service.create_product(db, data)
    # Write the initial price to the audit ledger
    record_price_change(
        db,
        PriceHistoryCreate(
            product_id=product.id,
            old_price=None,
            new_price=product.current_price,
            change_reason="initial_price",
            changed_by="system",
        ),
    )
    return product


@router.get(
    "/{product_id}",
    response_model=ProductResponse,
    summary="Get a single product",
)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return product_service.get_product(db, product_id)


@router.put(
    "/{product_id}",
    response_model=ProductResponse,
    summary="Update a product (partial update supported)",
)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db)):
    # Capture old price before the update so we can log any change
    old_product = product_service.get_product(db, product_id)
    old_price = old_product.current_price

    updated = product_service.update_product(db, product_id, data)

    # Only log if the price actually changed
    if data.current_price is not None and data.current_price != old_price:
        record_price_change(
            db,
            PriceHistoryCreate(
                product_id=product_id,
                old_price=old_price,
                new_price=data.current_price,
                change_reason="manual_update",
                changed_by="api",
            ),
        )
    return updated


@router.patch(
    "/{product_id}/price",
    response_model=ProductResponse,
    summary="Update only the current price of a product",
)
def update_price(
    product_id: int,
    price: float = Body(..., embed=True, gt=0),
    db: Session = Depends(get_db),
):
    product = product_service.get_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.min_price and price < product.min_price:
        raise HTTPException(
            status_code=422,
            detail=f"가격이 최저가(₩{int(product.min_price):,}) 미만입니다.",
        )
    if product.max_price and price > product.max_price:
        raise HTTPException(
            status_code=422,
            detail=f"가격이 최고가(₩{int(product.max_price):,}) 초과입니다.",
        )
    old_price = product.current_price
    updated = product_service.update_product(db, product_id, ProductUpdate(current_price=price))
    record_price_change(
        db,
        PriceHistoryCreate(
            product_id=product_id,
            old_price=old_price,
            new_price=price,
            change_reason="market_adjustment",
            changed_by="api",
        ),
    )
    return updated


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a product and all related data",
)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    return product_service.delete_product(db, product_id)
