from fastapi import FastAPI

app = FastAPI(title="ZeroGuard")


@app.get("/health")
def health():
    return {"status": "ok"}

