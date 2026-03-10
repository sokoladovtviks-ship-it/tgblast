"""
Static file serving for the built React frontend.
Mounts the /app route to serve the Vite build output.
"""
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse


def mount_frontend(app: FastAPI):
    """Mount the built React frontend at /app."""
    # Look for built frontend relative to this file
    base = Path(__file__).parent.parent
    dist_path = base / "frontend" / "dist"

    if not dist_path.exists():
        # Try same-level dist (for packaged distribution)
        dist_path = base / "dist"

    if dist_path.exists():
        # Serve static assets
        app.mount(
            "/app/assets",
            StaticFiles(directory=str(dist_path / "assets")),
            name="frontend_assets"
        )

        @app.get("/app/{full_path:path}")
        async def serve_frontend(full_path: str):
            """Serve the React SPA for all /app/* routes."""
            index = dist_path / "index.html"
            return FileResponse(str(index))

        @app.get("/app")
        async def serve_frontend_root():
            index = dist_path / "index.html"
            return FileResponse(str(index))

        return True
    return False
