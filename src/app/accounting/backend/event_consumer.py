"""
Background task to automatically consume events every 5 seconds.
Integrates with FastAPI startup/shutdown events.
"""

import asyncio
import logging
from typing import Callable, Any, Dict
from concurrent.futures import ThreadPoolExecutor

logger = logging.getLogger(__name__)

# Thread pool for running sync functions in background
_executor = ThreadPoolExecutor(max_workers=1)


class EventConsumer:
    """Background task to periodically consume events from the queue."""
    
    def __init__(self, consume_func: Callable, interval: int = 5):
        """
        Args:
            consume_func: Function to call for event consumption (can be sync or async)
            interval: How often to consume events (in seconds)
        """
        self.consume_func = consume_func
        self.interval = interval
        self.task = None
        self.running = False
    
    async def start(self):
        """Start the background task."""
        if self.running:
            return
        
        self.running = True
        self.task = asyncio.create_task(self._consume_loop())
        logger.info(f"✅ Event consumer started (interval: {self.interval}s)")
    
    async def stop(self):
        """Stop the background task."""
        if not self.running:
            return
        
        self.running = False
        if self.task:
            self.task.cancel()
            try:
                await self.task
            except asyncio.CancelledError:
                pass
        logger.info("✅ Event consumer stopped")
    
    async def _consume_loop(self):
        """Main consumption loop."""
        while self.running:
            try:
                # Check if consume_func is a coroutine function (async)
                import inspect
                if inspect.iscoroutinefunction(self.consume_func):
                    # Call async function directly
                    result = await self.consume_func()
                else:
                    # Run sync function in thread pool
                    loop = asyncio.get_event_loop()
                    result = await loop.run_in_executor(_executor, self.consume_func)
                
                if result and isinstance(result, dict) and result.get("processed", 0) > 0:
                    logger.info(f"📨 Consumed {result['processed']} events")
            except Exception as e:
                logger.warning(f"⚠️ Event consumption error: {e}")
            
            await asyncio.sleep(self.interval)


# Global instance (to be initialized in main.py)
_event_consumer: EventConsumer | None = None


def get_event_consumer() -> EventConsumer | None:
    """Get the global event consumer instance."""
    return _event_consumer


def setup_event_consumer(app, consume_func: Callable, interval: int = 5):
    """
    Setup event consumer with FastAPI lifecycle events.
    
    Usage in main.py:
        from event_consumer import setup_event_consumer
        
        async def consume_events_bg():
            # Call the consume endpoint logic here
            pass
        
        app = FastAPI()
        setup_event_consumer(app, consume_events_bg, interval=5)
    """
    global _event_consumer
    
    _event_consumer = EventConsumer(consume_func, interval)
    
    @app.on_event("startup")
    async def startup():
        await _event_consumer.start()
    
    @app.on_event("shutdown")
    async def shutdown():
        await _event_consumer.stop()
    
    logger.info("✅ Event consumer configured")
