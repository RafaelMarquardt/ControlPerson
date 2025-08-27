from pydantic import BaseModel
from datetime import date
from typing import Literal, Optional

class LancamentoIn(BaseModel):
    id_portador: int
    id_analitica: int
    valor: float
    tipo: Literal["entrada","saida"]
    descricao: Optional[str] = None
    data_lancamento: date
    pago: bool = False
    data_pagamento: Optional[date] = None

class LancamentoOut(LancamentoIn):
    id_lancamento: int
    class Config:
        from_attributes = True
