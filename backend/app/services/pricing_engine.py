"""
Pricing Engine — core recommendation logic.

Given a product and its active strategy, compute the optimal recommended price
and return a fully populated PriceRecommendation.

The result is always clamped to [product.min_price, product.max_price].

Strategy config examples
------------------------
COMPETITIVE:
    {"method": "beat_lowest", "adjustment_pct": 0.02}
    # Undercuts the lowest competitor price by 2 %.
    # Methods: match_lowest | beat_lowest | match_average | beat_average

COST_PLUS:
    {"margin_pct": 0.35}
    # price = base_cost × (1 + 0.35)

TIME_BASED:
    {"peak_hours": [9,10,11,12,13,14,15,16,17],
     "peak_multiplier": 1.10, "off_peak_multiplier": 0.95}
    # Multiplies current_price based on the current UTC hour.

DEMAND_BASED:
    {"lookback_days": 7, "high_change_threshold": 5,
     "high_demand_multiplier": 1.05, "low_demand_multiplier": 0.97}
    # Uses recent price-change frequency as a demand proxy.
"""

from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.models.competitor import CompetitorPrice
from app.models.price_history import PriceHistory
from app.models.product import Product
from app.models.strategy import PricingStrategy
from app.schemas.recommendation import CompetitorPriceInfo, PriceRecommendation


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _apply_competitive(
    product: Product,
    config: dict,
    competitor_prices: list[CompetitorPrice],
) -> tuple[float, str]:
    if not competitor_prices:
        return (
            product.current_price,
            "No competitor price data available; keeping current price.",
        )

    prices = [cp.price for cp in competitor_prices]
    method: str = config.get("method", "match_lowest")
    adj: float = config.get("adjustment_pct", 0.0)  # 0.02 = undercut by 2 %

    if method in ("match_lowest", "beat_lowest"):
        ref = min(prices)
        recommended = ref * (1 - adj)
        verb = "Beating" if adj > 0 else "Matching"
        reason = f"{verb} lowest competitor {ref:.2f} by {adj * 100:.1f}% → {recommended:.2f}"
    elif method in ("match_average", "beat_average"):
        ref = sum(prices) / len(prices)
        recommended = ref * (1 - adj)
        verb = "Beating" if adj > 0 else "Matching"
        reason = f"{verb} average competitor {ref:.2f} by {adj * 100:.1f}% → {recommended:.2f}"
    else:
        recommended = product.current_price
        reason = f"Unknown competitive method '{method}'; keeping current price."

    return recommended, reason


def _apply_cost_plus(product: Product, config: dict) -> tuple[float, str]:
    margin: float = config.get("margin_pct", 0.30)
    recommended = product.base_cost * (1 + margin)
    reason = (
        f"Cost-plus: {product.base_cost:.2f} × (1 + {margin * 100:.1f}%) = {recommended:.2f}"
    )
    return recommended, reason


def _apply_time_based(product: Product, config: dict) -> tuple[float, str]:
    current_hour = datetime.utcnow().hour
    peak_hours: list[int] = config.get("peak_hours", list(range(9, 18)))
    peak_mult: float = config.get("peak_multiplier", 1.10)
    off_peak_mult: float = config.get("off_peak_multiplier", 0.95)

    if current_hour in peak_hours:
        recommended = product.current_price * peak_mult
        reason = (
            f"Peak hour ({current_hour:02d}:00 UTC); "
            f"×{peak_mult} → {recommended:.2f}"
        )
    else:
        recommended = product.current_price * off_peak_mult
        reason = (
            f"Off-peak hour ({current_hour:02d}:00 UTC); "
            f"×{off_peak_mult} → {recommended:.2f}"
        )
    return recommended, reason


def _apply_demand_based(
    product: Product, config: dict, db: Session
) -> tuple[float, str]:
    lookback_days: int = config.get("lookback_days", 7)
    high_threshold: int = config.get("high_change_threshold", 5)
    high_mult: float = config.get("high_demand_multiplier", 1.05)
    low_mult: float = config.get("low_demand_multiplier", 0.97)

    since = datetime.utcnow() - timedelta(days=lookback_days)
    recent_changes: int = (
        db.query(PriceHistory)
        .filter(
            PriceHistory.product_id == product.id,
            PriceHistory.changed_at >= since,
        )
        .count()
    )

    if recent_changes >= high_threshold:
        recommended = product.current_price * high_mult
        reason = (
            f"{recent_changes} price events in {lookback_days}d "
            f"(≥ {high_threshold}) → high demand; "
            f"+{(high_mult - 1) * 100:.1f}% → {recommended:.2f}"
        )
    else:
        recommended = product.current_price * low_mult
        reason = (
            f"{recent_changes} price events in {lookback_days}d "
            f"(< {high_threshold}) → low demand; "
            f"-{(1 - low_mult) * 100:.1f}% → {recommended:.2f}"
        )
    return recommended, reason


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def generate_recommendation(
    db: Session,
    product: Product,
    strategy: PricingStrategy | None,
    competitor_prices: list[CompetitorPrice],
) -> PriceRecommendation:
    """
    Apply `strategy` to `product` and return a PriceRecommendation.
    Falls back to the current price when no strategy is assigned.
    Result is always clamped to [min_price, max_price].
    """
    if strategy is None:
        recommended = product.current_price
        reasoning = "No pricing strategy assigned; current price maintained."
        strategy_name: str | None = None
        strategy_type: str | None = None
    else:
        stype = strategy.strategy_type
        cfg: dict = strategy.config or {}

        if stype == "COMPETITIVE":
            recommended, reasoning = _apply_competitive(product, cfg, competitor_prices)
        elif stype == "COST_PLUS":
            recommended, reasoning = _apply_cost_plus(product, cfg)
        elif stype == "TIME_BASED":
            recommended, reasoning = _apply_time_based(product, cfg)
        elif stype == "DEMAND_BASED":
            recommended, reasoning = _apply_demand_based(product, cfg, db)
        else:
            recommended = product.current_price
            reasoning = f"Unknown strategy type '{stype}'; keeping current price."

        strategy_name = strategy.name
        strategy_type = stype

    # Clamp to product price bounds
    clamped = _clamp(recommended, product.min_price, product.max_price)
    if abs(clamped - recommended) > 0.001:
        reasoning += (
            f" (clamped from {recommended:.2f} to "
            f"[{product.min_price:.2f}, {product.max_price:.2f}])"
        )
    recommended = round(clamped, 2)

    diff = round(recommended - product.current_price, 2)
    diff_pct = round(
        (diff / product.current_price * 100) if product.current_price else 0.0, 2
    )

    cp_info: list[CompetitorPriceInfo] = [
        CompetitorPriceInfo(
            competitor_id=cp.competitor_id,
            competitor_name=(
                cp.competitor.name if cp.competitor else f"Competitor #{cp.competitor_id}"
            ),
            price=cp.price,
            recorded_at=cp.recorded_at,
        )
        for cp in competitor_prices
    ]

    return PriceRecommendation(
        product_id=product.id,
        product_name=product.name,
        product_sku=product.sku,
        current_price=product.current_price,
        recommended_price=recommended,
        price_difference=diff,
        price_difference_pct=diff_pct,
        min_price=product.min_price,
        max_price=product.max_price,
        strategy_applied=strategy_name,
        strategy_type=strategy_type,
        reasoning=reasoning,
        competitor_data=cp_info,
        generated_at=datetime.utcnow(),
    )
