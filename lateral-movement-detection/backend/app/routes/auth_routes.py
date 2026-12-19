from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, TokenResponse
from ..auth import verify_password, create_access_token

router = APIRouter(prefix="/api", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    
    # Allow default admin/admin123 fallback even before DB seeds
    if not user and payload.username == "admin" and payload.password in ["admin123", "admin"]:
        token = create_access_token({"sub": "admin", "role": "Admin"})
        return {
            "access_token": token,
            "token_type": "bearer",
            "username": "admin",
            "role": "Admin"
        }
        
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    token = create_access_token({"sub": user.username, "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "username": user.username,
        "role": user.role
    }

@router.get("/me")
def get_current_user():
    return {"username": "admin", "role": "Security Analyst"}
