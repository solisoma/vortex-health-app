from fastapi import HTTPException
from sqlalchemy.orm import Session
import bcrypt as _bcrypt

from db.models import User


def _hash_password(plain: str) -> str:
    return _bcrypt.hashpw(plain.encode(), _bcrypt.gensalt()).decode()


def _verify_password(plain: str, hashed: str) -> bool:
    return _bcrypt.checkpw(plain.encode(), hashed.encode())


class AuthService:
    @staticmethod
    def register(db: Session, name: str, email: str, password: str, role: str) -> User:
        if role not in ("doctor", "researcher", "both"):
            raise HTTPException(status_code=400, detail="role must be doctor, researcher, or both")
        existing = db.query(User).filter(User.email == email.lower()).first()
        if existing:
            raise HTTPException(status_code=409, detail="Email already registered")
        user = User(
            name=name.strip(),
            email=email.lower().strip(),
            hashed_password=_hash_password(password),
            role=role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def login(db: Session, email: str, password: str) -> User:
        user = db.query(User).filter(User.email == email.lower()).first()
        if not user or not _verify_password(password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        return user
