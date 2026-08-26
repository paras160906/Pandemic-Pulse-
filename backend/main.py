import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.api.router import router as api_router
from backend.database.connection import engine, Base

app = FastAPI(
    title="Pandemic Pulse API",
    description="Big Data Analytics Platform for Global Public Health Monitoring",
    version="1.0.0"
)

# CORS Middleware allowing frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    # Ensure database schema is ready
    Base.metadata.create_all(bind=engine)

from fastapi.responses import HTMLResponse, FileResponse

app.include_router(api_router)

STATIC_INDEX = os.path.join(os.path.dirname(__file__), "static", "index.html")

@app.get("/app", response_class=HTMLResponse, summary="Interactive Web Dashboard")
@app.get("/", response_class=HTMLResponse, summary="Interactive Web Dashboard")
def serve_dashboard():
    if os.path.exists(STATIC_INDEX):
        return FileResponse(STATIC_INDEX)
    return HTMLResponse("<h1>Pandemic Pulse API is Live</h1><p>Visit <a href='/docs'>/docs</a> for API documentation.</p>")

@app.get("/api-status")
def root_status():
    return {
        "status": "healthy",
        "service": "Pandemic Pulse API",
        "version": "1.0.0",
        "docs": "/docs",
        "app": "/app"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
