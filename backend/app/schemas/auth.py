from pydantic import BaseModel, EmailStr

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class LoginIn(BaseModel):
    email: EmailStr
    senha: str

class SignupIn(BaseModel):
    nome: str
    email: EmailStr
    senha: str
