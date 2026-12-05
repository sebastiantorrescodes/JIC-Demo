from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import agency, connect, demo, me

app = FastAPI(title="Slate API", description="Consent-based verification for government services (demo)")

# Allow the Vite dev server to call the API directly
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agency.router)
app.include_router(connect.router)
app.include_router(me.router)
app.include_router(demo.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
