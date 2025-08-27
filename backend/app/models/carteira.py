from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.db import Base

class Carteira(Base):
    __tablename__ = "carteira"
    id_carteira = Column(Integer, primary_key=True, autoincrement=True)
    nome = Column(String(100), nullable=False)
    descricao = Column(Text)
    id_usuario_admin = Column(Integer, ForeignKey("usuario.id_usuario"), nullable=False)
    ativo = Column(Boolean, default=True, nullable=False)
    data_criacao = Column(DateTime, server_default=func.now(), nullable=False)

    admin = relationship("Usuario")
