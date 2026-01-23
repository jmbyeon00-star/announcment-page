# backend/crud.py
"""
CRUD (Create, Read, Update, Delete) 로직
- 데이터베이스 조회/수정 함수들
- main.py에서 이 함수들을 호출
"""

from database import get_db_connection
from typing import Optional, List, Dict

# ============================================
# 공고 목록 조회
# ============================================

def get_announcements(
    status: Optional[str] = None,
    organization: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
) -> List[Dict]:
    """
    공고 목록을 조회하는 함수
    
    매개변수:
    - status: 현황 필터 (예: "접수중")
    - organization: 기관명 필터 (예: "과학기술정보통신부")
    - limit: 최대 결과 개수 (기본 100개)
    - offset: 건너뛸 개수 (페이징용, 기본 0)
    
    반환: 공고 딕셔너리 리스트
    
    사용 예시:
    # 접수중인 공고만 20개
    announcements = get_announcements(status="접수중", limit=20)
    
    # 특정 기관의 공고
    announcements = get_announcements(organization="과학기술정보통신부")
    """
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # ================================
        # 동적 SQL 쿼리 생성
        # ================================
        
        # 기본 쿼리
        query = "SELECT * FROM announcements WHERE 1=1"
        params = []
        
        # status 필터가 있으면 조건 추가
        if status:
            query += " AND status = %s"
            params.append(status)
        
        # organization 필터가 있으면 조건 추가
        if organization:
            query += " AND organization = %s"
            params.append(organization)
        
        # 최신순 정렬
        query += " ORDER BY announcement_date DESC, created_at DESC"
        
        # 페이징
        query += " LIMIT %s OFFSET %s"
        params.extend([limit, offset])
        
        # ================================
        # 쿼리 실행
        # ================================
        cursor.execute(query, params)
        results = cursor.fetchall()
        
        # ================================
        # 날짜 형식 변환 (date/datetime → string)
        # ================================
        for row in results:
            # 날짜 필드 변환
            if row.get('announcement_date'):
                row['announcement_date'] = str(row['announcement_date'])
            if row.get('start_date'):
                row['start_date'] = str(row['start_date'])
            if row.get('end_date'):
                row['end_date'] = str(row['end_date'])
            # datetime 필드 변환
            if row.get('created_at'):
                row['created_at'] = str(row['created_at'])
            if row.get('updated_at'):
                row['updated_at'] = str(row['updated_at'])
        
        return results


# ============================================
# 특정 공고 상세 조회
# ============================================

def get_announcement_by_id(ancm_id: str) -> Optional[Dict]:
    """
    특정 공고의 상세 정보를 조회
    
    매개변수:
    - ancm_id: 공고 ID (예: "17430")
    
    반환: 공고 딕셔너리 (없으면 None)
    
    사용 예시:
    announcement = get_announcement_by_id("17430")
    if announcement:
        print(announcement['title'])
    """
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        query = "SELECT * FROM announcements WHERE ancm_id = %s"
        cursor.execute(query, (ancm_id,))
        result = cursor.fetchone()
        
        if result:
            # 날짜 형식 변환
            if result.get('announcement_date'):
                result['announcement_date'] = str(result['announcement_date'])
            if result.get('start_date'):
                result['start_date'] = str(result['start_date'])
            if result.get('end_date'):
                result['end_date'] = str(result['end_date'])
            # datetime 필드 변환
            if result.get('created_at'):
                result['created_at'] = str(result['created_at'])
            if result.get('updated_at'):
                result['updated_at'] = str(result['updated_at'])
        
        return result


# ============================================
# 통계 조회
# ============================================

def get_statistics() -> Dict:
    """
    전체 공고 통계를 조회
    
    반환 예시:
    {
        "total": 150,
        "접수중": 45,
        "접수예정": 30,
        "마감": 75,
        "organizations": 25
    }
    
    사용:
    stats = get_statistics()
    print(f"전체 공고: {stats['total']}건")
    """
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # ================================
        # 1. 전체 공고 수
        # ================================
        cursor.execute("SELECT COUNT(*) as total FROM announcements")
        total = cursor.fetchone()['total']
        
        # ================================
        # 2. 현황별 개수
        # ================================
        cursor.execute("""
            SELECT status, COUNT(*) as count 
            FROM announcements 
            GROUP BY status
        """)
        status_counts = cursor.fetchall()
        
        # 딕셔너리로 변환
        # [{"status": "접수중", "count": 45}, ...] 
        # → {"접수중": 45, ...}
        status_dict = {row['status']: row['count'] for row in status_counts}
        
        # ================================
        # 3. 기관 수
        # ================================
        cursor.execute("SELECT COUNT(DISTINCT organization) as org_count FROM announcements")
        org_count = cursor.fetchone()['org_count']
        
        # ================================
        # 결과 조합
        # ================================
        return {
            "total": total,
            "접수중": status_dict.get("접수중", 0),
            "접수예정": status_dict.get("접수예정", 0),
            "마감": status_dict.get("마감", 0),
            "organizations": org_count
        }


# ============================================
# 전체 기관 목록 조회
# ============================================

def get_all_organizations() -> List[str]:
    """
    모든 기관명 목록을 조회 (중복 제거)
    
    반환: 기관명 리스트
    ["과학기술정보통신부", "교육부", "문화체육관광부", ...]
    
    사용:
    organizations = get_all_organizations()
    # Next.js에서 드롭다운 필터 만들 때 사용
    """
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        query = """
            SELECT DISTINCT organization 
            FROM announcements 
            ORDER BY organization
        """
        cursor.execute(query)
        results = cursor.fetchall()
        
        # [{"organization": "교육부"}, ...] → ["교육부", ...]
        return [row['organization'] for row in results]


# ============================================
# 테스트 함수
# ============================================

def test_queries():
    """
    CRUD 함수들을 테스트
    터미널에서: python crud.py
    """
    print("🔍 CRUD 함수 테스트\n")
    
    # 1. 통계 조회
    print("📊 통계:")
    stats = get_statistics()
    print(f"   전체: {stats['total']}건")
    print(f"   접수중: {stats['접수중']}건")
    print(f"   접수예정: {stats['접수예정']}건")
    print(f"   마감: {stats['마감']}건")
    print(f"   기관 수: {stats['organizations']}개\n")
    
    # 2. 공고 목록 조회 (접수중만)
    print("🟢 접수중인 공고 (최대 5개):")
    announcements = get_announcements(status="접수중", limit=5)
    for ann in announcements:
        print(f"   - {ann['organization']}: {ann['title'][:40]}...")
    
    # 3. 기관 목록
    print(f"\n🏢 기관 목록 (총 {len(get_all_organizations())}개):")
    orgs = get_all_organizations()[:10]  # 처음 10개만
    for org in orgs:
        print(f"   - {org}")


if __name__ == "__main__":
    test_queries()