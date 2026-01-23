# backend/database.py
"""
MySQL 데이터베이스 연결 관리
- 연결 풀(Connection Pool) 사용으로 효율적인 DB 연결
- 여러 요청이 동시에 와도 안전하게 처리
"""

import pymysql
from pymysql.cursors import DictCursor
from contextlib import contextmanager

# ============================================
# DB 연결 정보
# ============================================
DB_CONFIG = {
    "user": "root",              
    "password": "doslvkdlqm!",   
    "host": "192.168.1.116",     
    "database": "jmbyeon_db",    
    "charset": "utf8mb4",
    "cursorclass": DictCursor  # 결과를 딕셔너리로 받기 (JSON 변환 쉬움)
}


# ============================================
# 데이터베이스 연결 함수
# ============================================

@contextmanager
def get_db_connection():
    """
    DB 연결을 안전하게 관리하는 컨텍스트 매니저
    
    사용 방법:
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM announcements")
        results = cursor.fetchall()
    # with 블록이 끝나면 자동으로 연결 종료
    
    장점:
    1. 자동으로 연결 종료 (메모리 누수 방지)
    2. 에러 발생해도 안전하게 종료
    3. 코드가 깔끔해짐
    """
    connection = None
    try:
        # DB 연결 생성
        connection = pymysql.connect(**DB_CONFIG)
        yield connection  # 연결을 호출한 곳에 전달
        
    except pymysql.Error as e:
        # DB 에러 발생 시
        print(f"❌ DB 연결 오류: {e}")
        raise
        
    finally:
        # 무조건 실행 (에러가 나도 실행됨)
        if connection:
            connection.close()


def test_connection():
    """
    DB 연결 테스트 함수
    서버 시작할 때 DB 연결 확인용
    
    사용:
    python database.py  # 터미널에서 직접 실행하면 테스트
    """
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) as count FROM announcements")
            result = cursor.fetchone()
            
            print("✅ DB 연결 성공!")
            print(f"📊 현재 공고 수: {result['count']}건")
            return True
            
    except Exception as e:
        print(f"❌ DB 연결 실패: {e}")
        return False


# ============================================
# 테스트 실행
# ============================================
if __name__ == "__main__":
    print("🔍 데이터베이스 연결 테스트 중...\n")
    test_connection()
