from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, validator
from typing import Optional
from datetime import date
import re
import sys
import os
sys.path.append(os.path.dirname(__file__))

from models.announcement import AnnouncementSearchParams
from services.db_service import DBService
from config.database import test_connection

app = FastAPI(
    title="공고 관리 시스템 API",
    description="연구개발 공고 관리 시스템",
    version="1.0.0"
)

# CORS 설정 (Next.js와 연결)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """루트"""
    return {
        "message": "공고 관리 시스템 API",
        "version": "1.0.0",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    """헬스 체크"""
    db_ok = test_connection()
    return {
        "status": "healthy" if db_ok else "unhealthy",
        "database": "connected" if db_ok else "disconnected"
    }

@app.get("/api/announcements")
async def get_announcements(
    keyword: Optional[str] = Query(None, description="검색 키워드"),
    organization: Optional[str] = Query(None, description="기관명"),
    status: Optional[str] = Query(None, description="상태"),
    start_date: Optional[date] = Query(None, description="시작일"),
    end_date: Optional[date] = Query(None, description="종료일"),
    sort_field: Optional[str] = Query(None),
    sort_order: str = Query("asc"),
    page: int = Query(1, ge=1, description="페이지"),
    page_size: int = Query(20, ge=1, le=1000, description="페이지 크기")
):
    """공고 목록 조회"""
    try:
        result = DBService.search_announcements(
            keyword=keyword,
            organization=organization,
            status=status,
            announcement_date_from=start_date,
            announcement_date_to=end_date,
            sort_field=sort_field,
            sort_order=sort_order,
            page=page,
            page_size=page_size
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/announcements/{announcement_id}")
async def get_announcement(announcement_id: int):
    """특정 공고 조회"""
    announcement = DBService.get_announcement_by_id(announcement_id)
    if not announcement:
        raise HTTPException(status_code=404, detail="공고를 찾을 수 없습니다")
    return announcement

@app.get("/api/stats")
async def get_statistics():
    """통계 정보 조회"""
    try:
        stats = DBService.get_statistics()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class BudgetUpdateRequest(BaseModel):
    """지원금 업데이트 요청 모델"""
    budget: str

    @validator('budget')
    def validate_budget(cls, v):
        """
        지원금 형식 : "35", "35-40","35~40" (한글, 특수기호 X) 빈값 허용
        """
        if not v or v.strip() == '':
            return ''
        v = v.strip()

        pattern = r'^\d+([~-]\d+)?$'
        if not re.match(pattern, v):
            raise ValueError('숫자 또는 숫자-/~숫자 형식만 입력 가능합니다')

        if '-' in v or '~' in v: 
            separator = '~' if '~' in v else '-'
            parts = v.split(separator)
        
            if len(parts) != 2:
                raise ValueError('잘못된 범위 형식입니다')
        
            start, end = int(parts[0]), int(parts[1])
            if start >= end:
                raise ValueError('시작 값이 종료 값보다 작아야 합니다')
    
        return v

@app.patch("/api/announcements/{announcement_id}/budget")
async def update_announcement_budget(
    announcement_id: int,
    request: BudgetUpdateRequest
):
    """공고 과제별 지원금 업데이트"""
    announcement = DBService.get_announcement_by_id(announcement_id)
    if not announcement:
        raise HTTPException(status_code=404, detail="공고를 찾을 수 없습니다")
    success = DBService.update_budget(announcement_id, request.budget)
    if not success:
        raise HTTPException(status_code=500, detail="업데이트 실패")

    return {
        "success": True,
        "message": "지원금이 업데이트되었습니다",
        "announcement_id": announcement_id,
        "budget": request.budget
    }

if __name__ == "__main__":
    import uvicorn
    
    print("🚀 서버 시작 중...")
    test_connection()
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
