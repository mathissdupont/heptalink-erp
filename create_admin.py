import sys
from pathlib import Path

# Add admin-api to path
sys.path.insert(0, str(Path(__file__).parent / "admin-api"))

from app.auth.utils import hash_password
from app.db.session import SessionLocal
from app.db.models.user import User

db = SessionLocal()

# Check if admin exists
existing = db.query(User).filter(User.email == "admin@heptalink.com").first()
if not existing:
    admin = User(
        full_name="Admin User",
        email="admin@heptalink.com",
        hashed_password=hash_password("admin123"),
        is_active=True,
        is_superuser=True,
    )
    db.add(admin)
    db.commit()
    print("✅ Admin user created: admin@heptalink.com / admin123")
else:
    print("✅ Admin user already exists")
