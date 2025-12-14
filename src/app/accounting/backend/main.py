# backend/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# BURASI ÖNEMLİ: BAŞINDA NOKTA YOK
from database import Base, engine
import models
from routers import transactions, invoices

# DB tablolarını oluştur
Base.metadata.create_all(bind=engine)

app = FastAPI()

# Frontend ile konuşabilsin diye CORS
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router'ları bağla
app.include_router(transactions.router)
app.include_router(invoices.router)


@app.get("/")
def root():
    return {"message": "Accounting backend running"}
