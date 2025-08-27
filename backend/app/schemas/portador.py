from pydantic import BaseModel
from typing import Optional, Literal

class PortadorIn(BaseModel):
    id_carteira: int
    nome: str
    tipo: Literal["dinheiro","conta","cartao_credito","pix"]
    descricao: Optional[str] = None
    saldo_inicial: float = 0.0

class PortadorOut(PortadorIn):
    id_portador: int
    ativo: bool
    class Config:
        from_attributes = True
