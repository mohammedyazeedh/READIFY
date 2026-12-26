from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.cloudinary_config import configure_cloudinary
from app.core.exceptions import ServiceError
from app.database import Base, engine

# Import all models before creating tables
from app.models.book import Book  # noqa: F401
from app.models.favourite import Favourite  # noqa: F401
from app.models.library import Library  # noqa: F401
from app.models.note import BookNote  # noqa: F401
from app.models.otp import EmailOTP  # noqa: F401
from app.models.user import User  # noqa: F401

# Import routers
from app.routers import auth, favourites, library, notes


@asynccontextmanager
async def lifespan(_app: FastAPI):
    configure_cloudinary()
    Base.metadata.create_all(bind=engine)
    yield


# Initialize FastAPI application
app = FastAPI(
    title="Readify API",
    description="Personal Digital Library and Reading Tracker",
    version="1.0.0",
    lifespan=lifespan,
)


@app.exception_handler(ServiceError)
async def service_error_handler(_request: Request, exc: ServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "detail": exc.detail},
    )


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register Routers
app.include_router(auth.router)
app.include_router(library.router)
app.include_router(favourites.router)
app.include_router(notes.router)


# Root Endpoint
@app.get("/")
def root():
    return {
        "success": True,
        "message": "Welcome to Readify API",
    }


# Health Check Endpoint
@app.get("/health")
def health_check():
    return {
        "success": True,
        "message": "Readify API is running",
        "status": "healthy",
    }
