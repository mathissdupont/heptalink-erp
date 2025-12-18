from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models, schemas

from auth_deps import require_role

router = APIRouter(
    prefix="/transactions",
    tags=["transactions"],
)

# Rolleri burada sabitleyelim (istersen sonra ortak bir constants dosyasına alırız)
READ_ROLES = ["Çalışan", "Employee", "Manager", "Yönetici", "Admin"]
WRITE_ROLES = ["Manager", "Yönetici", "Admin"]
DELETE_ROLES = ["Yönetici", "Admin"]


# ---- TÜM İŞLEMLERİ GETİR ----
@router.get("/", response_model=List[schemas.TransactionOut])
def get_transactions(
    db: Session = Depends(get_db),
    user=Depends(require_role(READ_ROLES)),
):
    return (
        db.query(models.Transaction)
        .order_by(models.Transaction.id.desc())
        .all()
    )


# ---- YENİ İŞLEM OLUŞTUR ----
@router.post("/", response_model=schemas.TransactionOut)
def create_transaction(
    transaction: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    user=Depends(require_role(WRITE_ROLES)),
):
    db_trans = models.Transaction(
        date=transaction.date,
        type=transaction.type,
        category=transaction.category,
        desc=transaction.desc,
        method=transaction.method,
        amount=transaction.amount,
    )
    db.add(db_trans)
    db.commit()
    db.refresh(db_trans)
    return db_trans


# ---- İŞLEM GÜNCELLE ----
@router.put("/{transaction_id}", response_model=schemas.TransactionOut)
def update_transaction(
    transaction_id: int,
    transaction: schemas.TransactionUpdate,
    db: Session = Depends(get_db),
    user=Depends(require_role(WRITE_ROLES)),
):
    db_trans = (
        db.query(models.Transaction)
        .filter(models.Transaction.id == transaction_id)
        .first()
    )
    if not db_trans:
        raise HTTPException(status_code=404, detail="Transaction not found")

    db_trans.date = transaction.date
    db_trans.type = transaction.type
    db_trans.category = transaction.category
    db_trans.desc = transaction.desc
    db_trans.method = transaction.method
    db_trans.amount = transaction.amount

    db.commit()
    db.refresh(db_trans)
    return db_trans


# ---- İŞLEM SİL ----
@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user=Depends(require_role(DELETE_ROLES)),
):
    db_trans = (
        db.query(models.Transaction)
        .filter(models.Transaction.id == transaction_id)
        .first()
    )
    if not db_trans:
        raise HTTPException(status_code=404, detail="Transaction not found")

    db.delete(db_trans)
    db.commit()
    return {"ok": True}
