"""
Entry point for TGBlast backend.
Run with: python run.py
"""
import uvicorn
import sys
import os

# Add parent directory to path so 'backend' package is importable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

if __name__ == "__main__":
    port = int(os.environ.get("TGBLAST_PORT", 8765))
    uvicorn.run(
        "backend.main:app",
        host="127.0.0.1",
        port=port,
        reload=False,
        log_level="info",
    )
