from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db import get_db
from app.models.lancamento import Lancamento
from app.schemas.lancamento import LancamentoIn, LancamentoOut
from app.deps import get_current_user

router = APIRouter(prefix="/lancamentos", tags=["lancamentos"])

@router.get("/", response_model=List[LancamentoOut])
def list_lancamentos(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Lancamento).order_by(Lancamento.data_lancamento.desc()).limit(100).all()

@router.post("/", response_model=LancamentoOut)
def create_lancamento(payload: LancamentoIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    l = Lancamento(**payload.model_dump())
    db.add(l); db.commit(); db.refresh(l)
    return l

@router.get("/{id_lanc}", response_model=LancamentoOut)
def get_lancamento(id_lanc: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    l = db.get(Lancamento, id_lanc)
    if not l: raise HTTPException(404, "Lançamento não encontrado")
    return l
