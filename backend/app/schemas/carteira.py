from pydantic import BaseModel
from typing import Optional

class CarteiraIn(BaseModel):
    nome: str
    descricao: Optional[str] = None
    id_usuario_admin: int

class CarteiraOut(CarteiraIn):
    id_carteira: int
    ativo: bool
    class Config:
        from_attributes = True
