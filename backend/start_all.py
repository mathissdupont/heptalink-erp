"""
Tek komutla tüm backend servislerini (Flask ana backend + FastAPI accounting) başlatır.
Kullanım:
  PYTHONPATH=gök klasörü zaten ayarlanmışsa:
    python backend/start_all.py
"""
import os
import sys
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FLASK_ENTRY = ROOT / "backend" / "app.py"
ACCOUNTING_DIR = ROOT / "src" / "app" / "accounting" / "backend"

FLASK_PORT = os.getenv("FLASK_PORT", "5000")
ACCOUNTING_PORT = os.getenv("ACCOUNTING_PORT", "5001")
ENABLE_ACCOUNTING = os.getenv("ENABLE_ACCOUNTING", "true").lower() in {"1", "true", "yes"}

# Gelecek modüller için bayraklar/portlar (varsayılan kapalı)
INVENTORY_PORT = os.getenv("INVENTORY_PORT", "5002")
ENABLE_INVENTORY = os.getenv("ENABLE_INVENTORY", "false").lower() in {"1", "true", "yes"}
SALES_PORT = os.getenv("SALES_PORT", "5003")
ENABLE_SALES = os.getenv("ENABLE_SALES", "false").lower() in {"1", "true", "yes"}
QUALITY_PORT = os.getenv("QUALITY_PORT", "5004")
ENABLE_QUALITY = os.getenv("ENABLE_QUALITY", "false").lower() in {"1", "true", "yes"}
MAINTENANCE_PORT = os.getenv("MAINTENANCE_PORT", "5005")
ENABLE_MAINTENANCE = os.getenv("ENABLE_MAINTENANCE", "false").lower() in {"1", "true", "yes"}
AUTH_PORT = os.getenv("AUTH_PORT", "5006")
ENABLE_AUTH = os.getenv("ENABLE_AUTH", "false").lower() in {"1", "true", "yes"}

# Ortak ortam
env = os.environ.copy()
env["PYTHONPATH"] = str(ROOT)

processes = []


def spawn(name: str, cmd: list, cwd: Path):
    try:
        p = subprocess.Popen(cmd, cwd=cwd, env=env)
        processes.append(p)
        print(f"[{name}] started (pid={p.pid}) :: {' '.join(cmd)}")
    except FileNotFoundError as e:
        print(f"[{name}] skipped (entry missing): {e}")
    except Exception as e:
        print(f"[{name}] failed to start: {e}")

try:
    # Flask merkezi backend (personnel dahil)
    spawn(
        "flask",
        [sys.executable, str(FLASK_ENTRY)],
        ROOT,
    )

    # Accounting FastAPI backend
    if ENABLE_ACCOUNTING:
        spawn(
            "accounting",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                ACCOUNTING_PORT,
            ],
            ACCOUNTING_DIR,
        )
    else:
        print("[accounting] skipped (ENABLE_ACCOUNTING=false)")

    # ---- Şablon modüller (backend eklendiğinde ENABLE_* true yap, path/entry hazır olmalı) ----
    if ENABLE_INVENTORY:
        spawn(
            "inventory",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                INVENTORY_PORT,
            ],
            ROOT / "src" / "app" / "inventory" / "backend",
        )
    else:
        print("[inventory] skipped (ENABLE_INVENTORY=false)")

    if ENABLE_SALES:
        spawn(
            "sales",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                SALES_PORT,
            ],
            ROOT / "src" / "app" / "sales" / "backend",
        )
    else:
        print("[sales] skipped (ENABLE_SALES=false)")

    if ENABLE_QUALITY:
        spawn(
            "quality",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                QUALITY_PORT,
            ],
            ROOT / "src" / "app" / "quality" / "backend",
        )
    else:
        print("[quality] skipped (ENABLE_QUALITY=false)")

    if ENABLE_MAINTENANCE:
        spawn(
            "maintenance",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                MAINTENANCE_PORT,
            ],
            ROOT / "src" / "app" / "maintenance" / "backend",
        )
    else:
        print("[maintenance] skipped (ENABLE_MAINTENANCE=false)")

    if ENABLE_AUTH:
        spawn(
            "auth",
            [
                sys.executable,
                "-m",
                "uvicorn",
                "main:app",
                "--reload",
                "--host",
                "0.0.0.0",
                "--port",
                AUTH_PORT,
            ],
            ROOT / "src" / "app" / "auth" / "backend",
        )
    else:
        print("[auth] skipped (ENABLE_AUTH=false)")

    print("\nTüm backendler başladı. Durdurmak için Ctrl+C.")
    print(f"- Flask base: http://127.0.0.1:{FLASK_PORT}")
    if ENABLE_ACCOUNTING:
        print(f"- Accounting base: http://127.0.0.1:{ACCOUNTING_PORT}")
    if ENABLE_INVENTORY:
        print(f"- Inventory base: http://127.0.0.1:{INVENTORY_PORT}")
    if ENABLE_SALES:
        print(f"- Sales base: http://127.0.0.1:{SALES_PORT}")
    if ENABLE_QUALITY:
        print(f"- Quality base: http://127.0.0.1:{QUALITY_PORT}")
    if ENABLE_MAINTENANCE:
        print(f"- Maintenance base: http://127.0.0.1:{MAINTENANCE_PORT}")
    if ENABLE_AUTH:
        print(f"- Auth base: http://127.0.0.1:{AUTH_PORT}")

    # Ana süreci beklet
    for p in processes:
        p.wait()
except KeyboardInterrupt:
    print("\nKapatılıyor...")
finally:
    for p in processes:
        if p.poll() is None:
            p.terminate()
    for p in processes:
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()
