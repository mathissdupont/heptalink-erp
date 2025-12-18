from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent  # app/
PROJECT_DIR = BASE_DIR.parent                      # admin-api/

DATA_DIR = PROJECT_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

DATABASE_PATH = DATA_DIR / "admin.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

SECRET_KEY = "super-secret-jwt-key-change-this-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 8
