from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db import get_db
from app.models.carteira import Carteira
from app.schemas.carteira import CarteiraIn, CarteiraOut
from app.deps import get_current_user

router = APIRouter(prefix="/carteiras", tags=["carteiras"])

@router.get("/", response_model=List[CarteiraOut])
def list_carteiras(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return db.query(Carteira).all()

@router.post("/", response_model=CarteiraOut)
def create_carteira(payload: CarteiraIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    c = Carteira(**payload.model_fields_set, **payload.model_dump())
    db.add(c); db.commit(); db.refresh(c)
    return c

@router.get("/{id_carteira}", response_model=CarteiraOut)
def get_carteira(id_carteira: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    c = db.get(Carteira, id_carteira)
    if not c: raise HTTPException(404, "Carteira não encontrada")
    return c

@router.delete("/{id_carteira}")
def delete_carteira(id_carteira: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    c = db.get(Carteira, id_carteira)
    if not c: raise HTTPException(404, "Carteira não encontrada")
    db.delete(c); db.commit()
    return {"ok": True}
