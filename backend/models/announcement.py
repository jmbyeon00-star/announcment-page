from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel

class AnnouncementBase(BaseModel):
    organization: str
    title: str
    URL: str
    announcement_date: Optional[date] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None
    budget: Optional[str] = None

class AnnouncementCreate(AnnouncementBase):
    """공고 생성용 모델"""
    pass

class AnnouncementUpdate(BaseModel):
    """공고 업데이트용 모델"""
    status: Optional[str] = None
    title: Optional[str] = None
    end_date: Optional[date] = None

class AnnouncementInDB(AnnouncementBase):
    """DB에서 조회한 공고 모델"""
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class AnnouncementSearchParams(BaseModel):
    """검색 파라미터"""
    keyword: Optional[str] = None
    organization: Optional[str] = None
    status: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    page: int = 1
    page_size: int = 20