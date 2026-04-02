from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.price_history import PriceHistoryCreate
from app.schemas.product import ProductUpdate
from app.schemas.recommendation import PriceRecommendation
from app.services.competitor_service import get_latest_competitor_prices
from app.services.price_history_service import record_price_change
from app.services.pricing_engine import generate_recommendation
from app.services.product_service import get_product, update_product
from app.services.strategy_service import get_product_strategies

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get(
    "/{product_id}",
    response_model=PriceRecommendation,
    summary="Generate a price recommendation for a product",
    description=(
        "Runs the pricing engine using the product's highest-priority active strategy "
        "and the latest competitor price snapshot.  Read-only — does NOT change the "
        "product's current_price."
    ),
)
def get_recommendation(product_id: int, db: Session = Depends(get_db)):
    product = get_product(db, product_id)

    # Pick the highest-priority (lowest priority number) active strategy
    assignments = get_product_strategies(db, product_id)
    strategy = assignments[0].strategy if assignments else None

    # Latest competitor prices used as input to COMPETITIVE strategies
    competitor_prices = get_latest_competitor_prices(db, product_id)

    return generate_recommendation(db, product, strategy, competitor_prices)


@router.post(
    "/{product_id}/apply",
    response_model=PriceRecommendation,
    status_code=status.HTTP_200_OK,
    summary="Apply the recommended price to the product",
    description=(
        "Generates a recommendation and immediately writes the recommended price "
        "back to the product.  Records the change in price history with the engine's "
        "full reasoning as the notes field.  No-op if the price does not change."
    ),
)
def apply_recommendation(product_id: int, db: Session = Depends(get_db)):
    product = get_product(db, product_id)
    assignments = get_product_strategies(db, product_id)
    strategy = assignments[0].strategy if assignments else None
    competitor_prices = get_latest_competitor_prices(db, product_id)

    recommendation = generate_recommendation(db, product, strategy, competitor_prices)

    old_price = product.current_price
    new_price = recommendation.recommended_price

    if new_price != old_price:
        # Persist the new price
        update_product(db, product_id, ProductUpdate(current_price=new_price))
        # Write to the audit ledger
        record_price_change(
            db,
            PriceHistoryCreate(
                product_id=product_id,
                old_price=old_price,
                new_price=new_price,
                change_reason=f"strategy:{strategy.strategy_type if strategy else 'none'}",
                changed_by="system",
                notes=recommendation.reasoning,
            ),
        )

    return recommendation
