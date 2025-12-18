# backend/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
import asyncio

# BURASI ÖNEMLİ: BAŞINDA NOKTA YOK
from database import Base, engine, get_db
import models
from routers import transactions, invoices, events, payroll_import
from event_consumer import EventConsumer

logger = logging.getLogger(__name__)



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
app.include_router(events.router)
app.include_router(payroll_import.router)


# Setup automatic event consumption
async def consume_events_bg():
    """Background event consumption wrapper (async).
    
    Runs in async context, so DB session creation is safe and per-event.
    """
    db = None
    try:
        # Create DB session inside async context
        db = next(get_db())
        from routers.events import consume_events
        return consume_events(db)
    except Exception as e:
        logger.error(f"Event consumption error: {e}")
        return {"processed": 0, "error": str(e)}
    finally:
        if db:
            db.close()


_event_consumer = EventConsumer(consume_events_bg, interval=5)


@app.on_event("startup")
async def startup():
    """Start background event consumer."""
    await _event_consumer.start()


@app.on_event("shutdown")
async def shutdown():
    """Stop background event consumer."""
    await _event_consumer.stop()


@app.get("/")
def root():
    return {"message": "Accounting backend running"}
