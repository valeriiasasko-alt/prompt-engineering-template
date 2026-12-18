import uvicorn


def dev() -> None:
    """Run the local development API server."""
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        reload_dirs=["app"],
    )
