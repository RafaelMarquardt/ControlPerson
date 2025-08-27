from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db import get_db
from app.models.portador import Portador
from app.schemas.portador import PortadorIn, PortadorOut
from app.deps import get_current_user

router = APIRouter(prefix="/portadores", tags=["portadores"])

@router.get("/", response_model=List[PortadorOut])
def list_portadores(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Portador).all()

@router.post("/", response_model=PortadorOut)
def create_portador(payload: PortadorIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    p = Portador(**payload.model_dump())
    db.add(p); db.commit(); db.refresh(p)
    return p

@router.get("/{id_portador}", response_model=PortadorOut)
def get_portador(id_portador: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    p = db.get(Portador, id_portador)
    if not p: raise HTTPException(404, "Portador não encontrado")
    return p
