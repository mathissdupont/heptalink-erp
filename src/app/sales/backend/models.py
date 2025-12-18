from __future__ import annotations

from typing import List

from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship

from database import Base  

from pydantic import BaseModel, Field


# ============================
#  SQLAlchemy ORM MODELLERİ
# ============================


class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    sale_code = Column(String, unique=True, index=True, nullable=False)
    date_time = Column(String, nullable=False)          # şimdilik ISO string
    cashier = Column(String, nullable=False)
    total_amount = Column(Float, nullable=False)
    payment_method = Column(String, nullable=False)
    status = Column(String, nullable=False, default="Tamamlandı")

    # İlişki: 1 satış -> N kalem
    items = relationship("SaleItem", back_populates="sale")


class SaleItem(Base):
    __tablename__ = "sale_items"

    id = Column(Integer, primary_key=True, index=True)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    product_id = Column(Integer, nullable=False)
    product_name = Column(String, nullable=False, default="Ürün")
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    line_total = Column(Float, nullable=False)

    sale = relationship("Sale", back_populates="items")

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_code = Column(String, unique=True, index=True, nullable=False)

    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False)
    date_time = Column(String, nullable=False)
    customer = Column(String, nullable=False)
    amount = Column(Float, nullable=False)

    invoice_type = Column(String, nullable=False, default="Normal")   # Normal / E-Fatura
    status = Column(String, nullable=False, default="Kesildi")        # Taslak / Kesildi / İptal

    sale = relationship("Sale")

    @property
    def sale_code(self) -> str:
        # Pydantic modelde sale_code alanını doldurmak için
        return self.sale.sale_code if self.sale else ""

# ============================
#  Pydantic ŞEMA MODELLERİ
#  (API giriş / çıkışları)
# ============================


class SaleItemPayload(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
    unit_price: float = Field(ge=0)


class CreateSaleRequest(BaseModel):
    cashier: str
    payment_method: str
    discount_amount: float = 0
    items: List[SaleItemPayload]


class CreateSaleResponse(BaseModel):
    sale_id: int
    sale_code: str

    class Config:
        from_attributes = True 
