# backend/main_with_scheduler.py
"""
스케줄러가 포함된 FastAPI 서버
- 서버 시작시 스케줄러도 같이 시작
- 이 파일로 실행하면 API + 자동 업데이트 모두 작동
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List
import crud
from models import AnnouncementResponse, StatsResponse
from scheduler import start_scheduler

# ============================================
# FastAPI 앱 생성
# ============================================
app = FastAPI(
    title="공고 관리 API (스케줄러 포함)",
    description="공공기관 공고 데이터 + 자동 현황 업데이트",
    version="1.0.0"
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================
# 서버 시작/종료 이벤트
# ============================================

@app.on_event("startup")
async def startup_event():
    """
    서버가 시작될 때 실행
    스케줄러를 시작함
    """
    print("\n🚀 FastAPI 서버 시작!")
    
    # 스케줄러 시작
    app.state.scheduler = start_scheduler()
    
    print("✅ API 서버 준비 완료: http://localhost:8000")
    print("📚 API 문서: http://localhost:8000/docs\n")


@app.on_event("shutdown")
async def shutdown_event():
    """
    서버가 종료될 때 실행
    스케줄러도 같이 종료
    """
    print("\n⏹️  서버 종료 중...")
    if hasattr(app.state, 'scheduler'):
        app.state.scheduler.shutdown()
    print("✅ 종료 완료\n")


# ============================================
# API 엔드포인트들 (main.py와 동일)
# ============================================

@app.get("/")
def read_root():
    return {
        "message": "공고 관리 API 서버 (스케줄러 포함)",
        "status": "running",
        "scheduler": "매일 오전 6시 자동 업데이트",
        "endpoints": {
            "공고 목록": "/api/announcements",
            "공고 상세": "/api/announcements/{id}",
            "통계": "/api/stats",
            "문서": "/docs"
        }
    }


@app.get("/api/announcements", response_model=List[AnnouncementResponse])
def get_announcements(
    status: Optional[str] = Query(None, description="현황 필터"),
    organization: Optional[str] = Query(None, description="기관명 필터"),
    limit: int = Query(100, description="최대 결과 개수"),
    offset: int = Query(0, description="페이징")
):
    try:
        announcements = crud.get_announcements(
            status=status,
            organization=organization,
            limit=limit,
            offset=offset
        )
        return announcements
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"서버 오류: {str(e)}")


@app.get("/api/announcements/{ancm_id}", response_model=AnnouncementResponse)
def get_announcement_detail(ancm_id: str):
    try:
        announcement = crud.get_announcement_by_id(ancm_id)
        if not announcement:
            raise HTTPException(status_code=404, detail="공고를 찾을 수 없습니다")
        return announcement
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"서버 오류: {str(e)}")


@app.get("/api/stats", response_model=StatsResponse)
def get_statistics():
    try:
        stats = crud.get_statistics()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"서버 오류: {str(e)}")


@app.get("/api/organizations")
def get_organizations():
    try:
        organizations = crud.get_all_organizations()
        return {"organizations": organizations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"서버 오류: {str(e)}")


# ============================================
# 수동 업데이트 API (추가)
# ============================================

@app.post("/api/update-status")
def manual_update_status():
    """
    수동으로 현황 업데이트를 실행하는 API
    테스트나 긴급 상황에 사용
    
    사용: POST http://localhost:8000/api/update-status
    """
    try:
        from scheduler import update_announcement_status
        update_announcement_status()
        return {"message": "현황 업데이트 완료"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"업데이트 실패: {str(e)}")


# ============================================
# 서버 실행
# ============================================
if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main_with_scheduler:app",
        host="0.0.0.0",
        port=8000,
        reload=False  # 스케줄러 때문에 reload=False 권장
    )
