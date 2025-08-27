from sqlalchemy import Column, Integer, String, Text, Boolean, Enum, DECIMAL, ForeignKey
from sqlalchemy.orm import relationship
from app.db import Base

class Portador(Base):
    __tablename__ = "portador"
    id_portador = Column(Integer, primary_key=True, autoincrement=True)
    id_carteira = Column(Integer, ForeignKey("carteira.id_carteira"), nullable=False)
    nome = Column(String(100), nullable=False)
    tipo = Column(Enum("dinheiro","conta","cartao_credito","pix", name="tipo_portador"), nullable=False)
    descricao = Column(Text)
    saldo_inicial = Column(DECIMAL(12,2), default=0, nullable=False)
    ativo = Column(Boolean, default=True, nullable=False)

    carteira = relationship("Carteira")
