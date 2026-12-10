from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.api.v1.controls import router as controls_router
from app.api.v1.rag_llm import router as rag_llm_router
from app.api.v1.governance import router as governance_router
from app.api.v1.rag_llm import router as rag_llm_router
from app.api.v1.health import router as health_router
from app.api.v1.rag_llm import router as rag_llm_router
from app.api.v1.research import router as research_router
from app.api.v1.rag_llm import router as rag_llm_router
from app.core.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response


app = FastAPI(title="PROJECT AEGIS API", version="0.6.0-phase6")

app.add_middleware(SecurityHeadersMiddleware)

origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected error occurred. Check server logs for details.",
        },
    )


app.include_router(health_router)
app.include_router(rag_llm_router)
app.include_router(governance_router)
app.include_router(rag_llm_router)
app.include_router(controls_router)
app.include_router(rag_llm_router)
app.include_router(research_router)
app.include_router(rag_llm_router)
