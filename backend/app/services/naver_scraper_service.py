"""
네이버 쇼핑 API를 이용한 경쟁사 가격 자동 수집 서비스.

수집 흐름:
  1. 상품명으로 네이버 쇼핑 검색 (가격 오름차순)
  2. 검색 결과 상위 N개의 쇼핑몰을 각각 경쟁사로 등록 (없으면 생성)
  3. 해당 쇼핑몰의 최저가를 CompetitorPrice에 기록
  4. 이후 추천 엔진이 자동으로 반영
"""

import re
from datetime import datetime

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.competitor import Competitor, CompetitorPrice
from app.models.product import Product

NAVER_SHOP_URL = "https://openapi.naver.com/v1/search/shop.json"
MAX_RESULTS = 5  # 상위 N개 쇼핑몰만 수집


def _strip_html(text: str) -> str:
    """네이버 API 응답 title에 섞인 HTML 태그 제거."""
    return re.sub(r"<[^>]+>", "", text)


def _search_query(product) -> str:
    """SKU(모델번호)가 있으면 우선 사용, 없으면 상품명으로 검색."""
    return product.sku.strip() if product.sku and product.sku.strip() else product.name


def _build_params(product, display: int) -> dict:
    """공통 API 파라미터 구성.
    sort=sim(관련도순)으로 완제품이 상위에 오도록 하고,
    후처리에서 min_price 미만을 제거한 뒤 가격 오름차순 재정렬한다.
    """
    return {
        "query": _search_query(product),
        "display": display,
        "sort": "sim",  # 관련도순 — 완제품이 부품보다 상위에 배치됨
    }


def scrape_product_prices(db: Session, product_id: int) -> dict:
    """
    단일 상품에 대해 네이버 쇼핑 API를 호출하고 경쟁사 가격을 기록한다.
    반환: {"product_id", "product_name", "scraped", "items_found"}
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise ValueError(f"Product {product_id} not found")

    headers = {
        "X-Naver-Client-Id": settings.naver_client_id,
        "X-Naver-Client-Secret": settings.naver_client_secret,
    }

    with httpx.Client(timeout=10.0) as client:
        response = client.get(NAVER_SHOP_URL, headers=headers, params=_build_params(product, display=100))
        response.raise_for_status()
        data = response.json()

    raw_items = data.get("items", [])
    if not raw_items:
        return {
            "product_id": product_id,
            "product_name": product.name,
            "scraped": 0,
            "items_found": 0,
            "message": "검색 결과 없음",
        }

    # 중복 쇼핑몰 제거 + min_price 미만 제외 후 가격 오름차순 정렬
    seen_malls: set[str] = set()
    candidates = []
    for item in raw_items:
        mall_name = item.get("mallName", "").strip()
        if not mall_name or mall_name in seen_malls:
            continue
        try:
            price = float(item.get("lprice", 0))
        except (ValueError, TypeError):
            continue
        if price <= 0:
            continue
        if product.min_price and price < product.min_price:
            continue  # 최저가 미만 → 부품·이상 가격 제외
        seen_malls.add(mall_name)
        candidates.append((price, item))

    candidates.sort(key=lambda x: x[0])  # 가격 오름차순 재정렬
    items = [item for _, item in candidates]

    recorded = 0
    now = datetime.utcnow()

    for item in items:
        mall_name = item.get("mallName", "").strip()
        price = float(item.get("lprice", 0))

        # 해당 쇼핑몰 경쟁사 찾기 또는 신규 생성
        competitor = (
            db.query(Competitor)
            .filter(
                Competitor.product_id == product_id,
                Competitor.name == mall_name,
            )
            .first()
        )

        if not competitor:
            competitor = Competitor(
                product_id=product_id,
                name=mall_name,
                url=item.get("link"),
                description="네이버쇼핑 자동 수집",
                is_active=1,
            )
            db.add(competitor)
            db.flush()  # competitor.id 확보
        else:
            # URL 갱신
            if item.get("link"):
                competitor.url = item["link"]

        # 가격 기록
        title = _strip_html(item.get("title", ""))
        db.add(
            CompetitorPrice(
                competitor_id=competitor.id,
                price=price,
                notes=f"[자동수집] {title[:100]}",
                recorded_at=now,
            )
        )
        recorded += 1

        if recorded >= MAX_RESULTS:
            break

    db.commit()
    return {
        "product_id": product_id,
        "product_name": product.name,
        "search_query": _search_query(product),
        "scraped": recorded,
        "items_found": len(items),
    }


def get_market_snapshot(db: Session, product_id: int) -> dict:
    """
    DB 저장 없이 상품명으로 네이버 쇼핑 시세를 즉시 조회한다.
    대시보드에서 '내 가격 vs 시장 최저가' 비교에 사용한다.
    """
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise ValueError(f"Product {product_id} not found")

    headers = {
        "X-Naver-Client-Id": settings.naver_client_id,
        "X-Naver-Client-Secret": settings.naver_client_secret,
    }

    with httpx.Client(timeout=10.0) as client:
        response = client.get(NAVER_SHOP_URL, headers=headers, params=_build_params(product, display=100))
        response.raise_for_status()
        data = response.json()

    raw_items = data.get("items", [])

    # 중복 쇼핑몰 제거 + min_price 미만 제외 후 가격 오름차순 재정렬
    seen_malls: set[str] = set()
    candidates = []
    for item in raw_items:
        mall = item.get("mallName", "").strip()
        if not mall or mall in seen_malls:
            continue
        try:
            price = float(item.get("lprice", 0))
        except (ValueError, TypeError):
            continue
        if price <= 0:
            continue
        if product.min_price and price < product.min_price:
            continue  # 최저가 미만 → 부품·이상 가격 제외
        seen_malls.add(mall)
        candidates.append((price, item))

    candidates.sort(key=lambda x: x[0])  # 가격 오름차순 재정렬

    results = []
    for price, item in candidates[:10]:
        results.append({
            "mall_name": item.get("mallName", "").strip(),
            "price": price,
            "link": item.get("link", ""),
            "title": _strip_html(item.get("title", "")),
            "image": item.get("image", ""),
        })

    market_lowest = results[0]["price"] if results else None
    difference = (product.current_price - market_lowest) if market_lowest else None

    return {
        "product_id": product_id,
        "product_name": product.name,
        "search_query": _search_query(product),
        "my_price": product.current_price,
        "market_lowest": market_lowest,
        "difference": difference,          # 양수 = 내가 더 비쌈, 음수 = 내가 더 쌈
        "total_found": data.get("total", 0),
        "results": results,
    }


def scrape_all_products(db: Session) -> dict:
    """모든 활성 상품에 대해 순차적으로 가격을 수집한다."""
    products = db.query(Product).filter(Product.is_active == 1).all()
    results = []
    total_scraped = 0

    for product in products:
        try:
            result = scrape_product_prices(db, product.id)
            total_scraped += result.get("scraped", 0)
            results.append(result)
        except Exception as exc:
            results.append({
                "product_id": product.id,
                "product_name": product.name,
                "error": str(exc),
            })

    return {
        "total_products": len(products),
        "total_scraped": total_scraped,
        "results": results,
    }
