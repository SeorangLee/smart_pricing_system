"""
전역 APScheduler 인스턴스.
main.py와 routers/scraper.py 양쪽에서 임포트해도 순환 참조가 없도록
별도 모듈로 분리한다.
"""

from apscheduler.schedulers.background import BackgroundScheduler

scheduler = BackgroundScheduler(timezone="Asia/Seoul")
