"""Serve the built React app alongside the API in the deployment container."""

from pathlib import Path

from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles

from main import app


class FrontendFiles(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code != 404 or path.split("/", 1)[0] in {"api", "assets"} or Path(path).suffix:
                raise
            # React Router resolves direct visits to extensionless page URLs.
            return await super().get_response("index.html", scope)


dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
app.mount("/", FrontendFiles(directory=dist, html=True), name="frontend")
