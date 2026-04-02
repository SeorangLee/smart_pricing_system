from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core import runtime_config
from app.core.scheduler import scheduler
from app.services import naver_scraper_service

router = APIRouter(prefix="/scraper", tags=["Scraper"])


def _check_credentials():
    if not settings.naver_client_id or not settings.naver_client_secret:
        raise HTTPException(
            status_code=503,
            detail="네이버 API 키가 설정되지 않았습니다. .env 파일에 NAVER_CLIENT_ID / NAVER_CLIENT_SECRET을 추가하세요.",
        )


@router.get("/status", summary="스크래퍼 설정 상태 확인")
def scraper_status():
    configured = bool(settings.naver_client_id and settings.naver_client_secret)
    interval = runtime_config.get_scrape_interval(settings.scrape_interval_hours)
    return {
        "configured": configured,
        "interval_hours": interval,
        "scheduler_running": scheduler.running,
        "message": "정상" if configured else "API 키 미설정",
    }


@router.patch("/interval", summary="자동 수집 주기 변경")
def update_interval(
    hours: int = Body(..., embed=True, ge=1, le=168, description="수집 간격 (1~168시간)"),
):
    _check_credentials()
    runtime_config.set_scrape_interval(hours)

    if scheduler.running:
        scheduler.reschedule_job(
            "naver_price_scrape",
            trigger="interval",
            hours=hours,
        )

    return {
        "interval_hours": hours,
        "message": f"수집 주기가 {hours}시간으로 변경되었습니다",
    }


@router.get("/market/{product_id}", summary="상품 네이버 쇼핑 시세 조회 (DB 저장 없음)")
def get_market_snapshot(product_id: int, db: Session = Depends(get_db)):
    _check_credentials()
    try:
        return naver_scraper_service.get_market_snapshot(db, product_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"시세 조회 실패: {exc}")


@router.post("/products/{product_id}", summary="단일 상품 경쟁사 가격 수집")
def scrape_product(product_id: int, db: Session = Depends(get_db)):
    _check_credentials()
    try:
        return naver_scraper_service.scrape_product_prices(db, product_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"수집 실패: {exc}")


@router.post("/all", summary="전체 활성 상품 가격 일괄 수집")
def scrape_all(db: Session = Depends(get_db)):
    _check_credentials()
    try:
        return naver_scraper_service.scrape_all_products(db)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"일괄 수집 실패: {exc}")
