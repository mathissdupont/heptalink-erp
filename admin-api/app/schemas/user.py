from datetime import datetime
from pydantic import BaseModel, EmailStr


class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    is_active: bool = True
    is_superuser: bool = False
    role: str = "employee"  # employee, manager, admin
    role: str = "employee"  # employee, manager, admin


class UserCreate(UserBase):
    password: str




class UserRead(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
