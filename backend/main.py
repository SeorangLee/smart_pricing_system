"""
Smart Pricing Automation System — FastAPI entry point.

Run with:
    uvicorn main:app --reload
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, engine, SessionLocal
from app.core.scheduler import scheduler
from app.core import runtime_config

import app.models  # noqa: F401

from app.routers import competitors, price_history, products, recommendations, scraper, strategies

logger = logging.getLogger(__name__)

Base.metadata.create_all(bind=engine)


def _scheduled_scrape_job():
    from app.services import naver_scraper_service
    db = SessionLocal()
    try:
        result = naver_scraper_service.scrape_all_products(db)
        logger.info(
            "자동 수집 완료 — 상품 %d개, 가격 %d건",
            result["total_products"],
            result["total_scraped"],
        )
    except Exception as exc:
        logger.error("자동 수집 오류: %s", exc)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.naver_client_id and settings.naver_client_secret:
        interval = runtime_config.get_scrape_interval(settings.scrape_interval_hours)
        scheduler.add_job(
            _scheduled_scrape_job,
            trigger="interval",
            hours=interval,
            id="naver_price_scrape",
            replace_existing=True,
        )
        scheduler.start()
        logger.info("가격 자동 수집 스케줄러 시작 — %d시간마다 실행", interval)
    else:
        logger.warning("NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 미설정 — 자동 수집 비활성화")

    yield

    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("스케줄러 종료")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(competitors.router)
app.include_router(price_history.router)
app.include_router(strategies.router)
app.include_router(recommendations.router)
app.include_router(scraper.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "running",
        "auto_scrape": scheduler.running,
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
