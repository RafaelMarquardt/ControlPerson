from sqlalchemy import Column, Integer, Text, Date, Boolean, Enum, DECIMAL, ForeignKey
from sqlalchemy.orm import relationship
from app.db import Base

class Lancamento(Base):
    __tablename__ = "lancamento"
    id_lancamento = Column(Integer, primary_key=True, autoincrement=True)
    id_portador = Column(Integer, ForeignKey("portador.id_portador"), nullable=False)
    id_analitica = Column(Integer, ForeignKey("analitica.id_analitica"), nullable=False)
    valor = Column(DECIMAL(12,2), nullable=False)
    tipo = Column(Enum("entrada","saida", name="tipo_lanc"), nullable=False)
    descricao = Column(Text)
    data_lancamento = Column(Date, nullable=False)
    pago = Column(Boolean, default=False, nullable=False)
    data_pagamento = Column(Date)

    portador = relationship("Portador")
