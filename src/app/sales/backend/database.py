# backend/database.py
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# --- DB DOSYA YOLU ---
BASE_DIR = Path(__file__).resolve().parent      # backend klasörü
DB_PATH = BASE_DIR / "sales.db"                # aynı klasörde sales.db

DATABASE_URL = f"sqlite:///{DB_PATH.as_posix()}"

# --- SQLAlchemy ---
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# --- FastAPI dependency ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
