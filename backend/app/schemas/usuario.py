from pydantic import BaseModel, EmailStr
from datetime import datetime

class UsuarioOut(BaseModel):
    id_usuario: int
    nome: str
    email: EmailStr
    ativo: bool
    data_criacao: datetime
    class Config:
        from_attributes = True
