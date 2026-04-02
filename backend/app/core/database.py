from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


# SQLite: check_same_thread=False allows multiple FastAPI worker threads
# to share the same engine without raising "wrong thread" errors.
engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False},
    echo=settings.debug,  # logs every SQL statement when debug=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# Pydantic v2-compatible declarative base (SQLAlchemy 2.x style)
class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency — yields one DB session per request,
    guaranteed to close even if the handler raises.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
