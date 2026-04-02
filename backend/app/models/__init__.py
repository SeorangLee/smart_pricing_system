# Import all ORM models here so SQLAlchemy registers them on Base.metadata
# before create_all() is called in main.py
from app.models.product import Product           # noqa: F401
from app.models.competitor import Competitor, CompetitorPrice  # noqa: F401
from app.models.price_history import PriceHistory              # noqa: F401
from app.models.strategy import PricingStrategy, ProductStrategy  # noqa: F401
