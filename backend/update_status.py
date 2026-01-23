"""
매일 실행하면 공고 현황을 자동 업데이트하는 스크립트
- 마감일 지난 공고 → "마감"
- 접수일 도래한 공고 → "접수중"
"""

import pymysql
from datetime import datetime

# DB 연결 정보
DB_CONFIG = {
    "user": "root",
    "password": "doslvkdlqm!",
    "host": "192.168.1.116",
    "database": "jmbyeon_db",
    "charset": "utf8mb4"
}

def update_all_status():
    """모든 공고의 현황을 오늘 날짜 기준으로 업데이트"""
    
    print("🔄 DB 연결 중...")
    connection = pymysql.connect(**DB_CONFIG)
    cursor = connection.cursor()
    
    today = datetime.now().strftime('%Y-%m-%d')
    print(f"📅 오늘 날짜: {today}\n")
    
    try:
        # 1. 마감된 공고 찾아서 업데이트
        print("⚫ 마감된 공고 처리 중...")
        sql_expired = """
        UPDATE announcements 
        SET status = '마감', updated_at = NOW()
        WHERE end_date < %s AND status != '마감'
        """
        cursor.execute(sql_expired, (today,))
        expired_count = cursor.rowcount
        print(f"   → {expired_count}건 마감 처리\n")
        
        # 2. 접수예정 → 접수중 전환
        print("🟢 접수 시작된 공고 처리 중...")
        sql_active = """
        UPDATE announcements 
        SET status = '접수중', updated_at = NOW()
        WHERE start_date <= %s 
        AND end_date >= %s 
        AND status = '접수예정'
        """
        cursor.execute(sql_active, (today, today))
        active_count = cursor.rowcount
        print(f"   → {active_count}건 접수중으로 전환\n")
        
        # DB에 반영
        connection.commit()
        
        # 결과 출력
        print("="*50)
        print(f"✅ 현황 업데이트 완료!")
        print(f"   • 마감 처리: {expired_count}건")
        print(f"   • 접수중 전환: {active_count}건")
        print(f"   • 총 {expired_count + active_count}건 업데이트됨")
        print("="*50)
        
        # 현재 현황 통계
        print("\n📊 현재 현황 통계:")
        cursor.execute("SELECT status, COUNT(*) as cnt FROM announcements GROUP BY status")
        for row in cursor.fetchall():
            status_emoji = {"접수중": "🟢", "접수예정": "🟡", "마감": "⚫"}
            emoji = status_emoji.get(row[0], "⚪")
            print(f"   {emoji} {row[0]}: {row[1]}건")
        
    except Exception as e:
        print(f"❌ 오류 발생: {e}")
        connection.rollback()
        
    finally:
        cursor.close()
        connection.close()
        print("\n🔚 DB 연결 종료")

if __name__ == "__main__":
    print("🚀 공고 현황 자동 업데이트 시작!\n")
    update_all_status()
    print("\n✨ 완료!")