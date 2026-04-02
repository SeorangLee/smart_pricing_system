"""
서버 재시작 후에도 유지되어야 하는 런타임 설정을 JSON 파일로 관리한다.
.env 값이 기본값, 이 파일이 우선 적용된다.
"""

import json
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

_CONFIG_FILE = Path(__file__).parent.parent.parent / "runtime_config.json"


def _load() -> dict:
    if _CONFIG_FILE.exists():
        try:
            with open(_CONFIG_FILE, encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            logger.warning("runtime_config.json 읽기 실패: %s", exc)
    return {}


def _save(data: dict) -> None:
    try:
        with open(_CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    except Exception as exc:
        logger.error("runtime_config.json 저장 실패: %s", exc)


def get_scrape_interval(default: int) -> int:
    return int(_load().get("scrape_interval_hours", default))


def set_scrape_interval(hours: int) -> None:
    data = _load()
    data["scrape_interval_hours"] = hours
    _save(data)
