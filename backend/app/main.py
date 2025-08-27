# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import auth, carteiras, portadores, lancamentos

# 1) Instancia o app
app = FastAPI(title=settings.APP_NAME)

# 2) CORS: libera o front acessar a API em dev (Vite)
#    - se você usar proxy do Vite, pode desligar isso depois
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    # adicione seu domínio de produção quando tiver:
    # "https://teu-dominio.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,       # quem pode chamar a API
    allow_credentials=True,      # cookies/sessões se precisar
    allow_methods=["*"],         # GET/POST/PUT/DELETE…
    allow_headers=["*"],         # Authorization, Content-Type, etc.
)

# 3) Endpoint simples pra checar se a API está viva
@app.get("/health")
def health():
    return {"status": "ok"}

# 4) Registra os módulos de rotas
#    Cada router define um prefixo (ex.: /carteiras) e os métodos
app.include_router(auth.router)
app.include_router(carteiras.router)
app.include_router(portadores.router)
app.include_router(lancamentos.router)
