from datetime import datetime
import json
import os
from typing import List
from urllib.request import urlopen, Request
from urllib.error import URLError, HTTPError
import calendar

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
import models

router = APIRouter(prefix="/import", tags=["imports"])

PERSONNEL_BASE = os.getenv(
    "PERSONNEL_SERVICE_URL", "http://127.0.0.1:5000/api/personnel"
)


def _fetch_personnel_employees() -> List[dict]:
    url = f"{PERSONNEL_BASE.rstrip('/')}/employees"
    try:
        req = Request(url, headers={"Accept": "application/json"})
        with urlopen(req, timeout=5) as resp:
            data = resp.read().decode("utf-8")
            payload = json.loads(data)
            # Personnel API wraps response under data
            if isinstance(payload, dict) and "data" in payload:
                return payload.get("data") or []
            if isinstance(payload, list):
                return payload
            return []
    except (HTTPError, URLError):
        raise HTTPException(status_code=502, detail="Personnel service unavailable")
    except Exception:
        raise HTTPException(status_code=502, detail="Personnel service unavailable")


@router.post("/payroll")
def import_payroll(
    month: str = Query(..., regex=r"^\d{4}-\d{2}$"),
    db: Session = Depends(get_db),
):
    """
    Import payroll as expense transactions for the given month (YYYY-MM).
    Idempotent: same month re-import will not duplicate entries.
    """
    employees = _fetch_personnel_employees()
    if not employees:
        return {"imported": 0, "skipped": 0, "message": "No employees returned"}

    imported = 0
    skipped = 0
    for emp in employees:
        full_name = " ".join(
            filter(None, [emp.get("firstName", "").strip(), emp.get("lastName", "").strip()])
        ) or "Unknown"
        salary = emp.get("salary")
        if salary is None:
            skipped += 1
            continue
        try:
            salary_value = float(salary)
        except (TypeError, ValueError):
            skipped += 1
            continue

        marker_desc = f"Payroll {month} - {full_name}"
        existing = (
            db.query(models.Transaction)
            .filter(models.Transaction.desc == marker_desc)
            .first()
        )
        if existing:
            skipped += 1
            continue

        year, month_num = map(int, month.split("-"))
        last_day = calendar.monthrange(year, month_num)[1]

        txn = models.Transaction(
            date=f"{month}-{last_day:02d}",
            type="Gider",
            category="Personel Maaşı",
            desc=marker_desc,
            method="PayrollImport",
            amount=salary_value,
        )
        db.add(txn)
        imported += 1

    db.commit()
    return {"imported": imported, "skipped": skipped}
