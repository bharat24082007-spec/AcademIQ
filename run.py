"""Launch script for AcademiQ AI server."""
import subprocess
import sys
import os

if __name__ == "__main__":
    python_path = sys.executable
    uvicorn_path = os.path.join(os.path.dirname(python_path), "Scripts", "uvicorn.exe")

    # Try uvicorn directly via python -m
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    # Use subprocess.run to be more robust on Windows
    subprocess.run([
        sys.executable, "-m", "uvicorn",
        "app.main:app",
        "--host", "0.0.0.0",
        "--port", "8000",
        "--reload"
    ])
