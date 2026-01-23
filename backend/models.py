# backend/models.py
"""
데이터 모델 정의 (Pydantic)
- API 응답 형식을 정의
- 자동으로 JSON 변환
- 데이터 유효성 검사
"""

from pydantic import BaseModel, Field
from datetime import date
from typing import Optional

# ============================================
# 공고 응답 모델
# ============================================

class AnnouncementResponse(BaseModel):
    """
    공고 데이터 응답 형식
    
    FastAPI가 이 모델을 보고:
    1. 자동으로 JSON 변환
    2. API 문서(/docs)에 표시
    3. 데이터 타입 검증
    
    예시 JSON:
    {
        "ancm_id": "17430",
        "organization": "과학기술정보통신부",
        "title": "2025년 AI 연구개발 지원사업 공고",
        "url": "https://...",
        "announcement_date": "2025-01-15",
        "start_date": "2025-01-20",
        "end_date": "2025-02-28",
        "status": "접수중",
        "created_at": "2025-01-22 10:30:00",
        "updated_at": "2025-01-22 10:30:00"
    }
    """
    
    ancm_id: Optional[str] = Field(None, description="공고 고유 ID (없을 수도 있음)")
    organization: str = Field(..., description="공고 기관명")
    title: str = Field(..., description="공고 제목")
    url: str = Field(..., description="공고 URL")
    
    # Optional = 없을 수도 있음 (NULL 허용)
    announcement_date: Optional[date] = Field(None, description="공고일")
    start_date: Optional[date] = Field(None, description="접수 시작일")
    end_date: Optional[date] = Field(None, description="접수 마감일")
    
    status: str = Field(..., description="현황 (접수중/접수예정/마감)")
    
    created_at: Optional[str] = Field(None, description="DB 생성 시각")
    updated_at: Optional[str] = Field(None, description="DB 수정 시각")
    
    class Config:
        # Pydantic 설정
        json_schema_extra = {
            "example": {
                "ancm_id": "17430",
                "organization": "과학기술정보통신부",
                "title": "2025년 AI 연구개발 지원사업 공고",
                "url": "https://example.com/17430",
                "announcement_date": "2025-01-15",
                "start_date": "2025-01-20",
                "end_date": "2025-02-28",
                "status": "접수중",
                "created_at": "2025-01-22 10:30:00",
                "updated_at": "2025-01-22 10:30:00"
            }
        }


# ============================================
# 통계 응답 모델
# ============================================

class StatsResponse(BaseModel):
    """
    공고 통계 데이터 응답 형식
    
    예시 JSON:
    {
        "total": 150,
        "접수중": 45,
        "접수예정": 30,
        "마감": 75,
        "organizations": 25
    }
    """
    
    total: int = Field(..., description="전체 공고 수")
    접수중: int = Field(0, description="접수중인 공고 수")
    접수예정: int = Field(0, description="접수예정 공고 수")
    마감: int = Field(0, description="마감된 공고 수")
    organizations: int = Field(..., description="총 기관 수")
    
    class Config:
        json_schema_extra = {
            "example": {
                "total": 150,
                "접수중": 45,
                "접수예정": 30,
                "마감": 75,
                "organizations": 25
            }
        }


# ============================================
# 왜 Pydantic을 사용하나?
# ============================================
"""
1. 자동 JSON 변환
   - DB에서 가져온 딕셔너리를 자동으로 JSON으로 변환
   - 날짜도 자동으로 문자열로 변환

2. 타입 안전성
   - ancm_id는 무조건 문자열
   - total은 무조건 정수
   - 잘못된 데이터가 들어오면 자동으로 에러

3. API 문서 자동 생성
   - FastAPI가 이 모델을 보고 자동으로 Swagger 문서 생성
   - http://localhost:8000/docs 에서 확인 가능

4. 코드 자동완성
   - IDE에서 자동완성 지원
   - 오타 방지
"""