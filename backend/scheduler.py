# backend/scheduler.py
"""
공고 현황 자동 업데이트 스케줄러
- APScheduler로 매일 정해진 시간에 update_status.py 실행
- FastAPI 서버와 함께 실행됨
"""

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from datetime import datetime
import pymysql
from database import DB_CONFIG

# ============================================
# 현황 업데이트 함수
# ============================================

def update_announcement_status():
    """
    모든 공고의 현황을 자동으로 업데이트
    (update_status.py의 로직을 여기에 통합)
    
    실행 시점:
    - 매일 오전 6시 (설정 가능)
    
    작업 내용:
    1. 마감일 지난 공고 → "마감"
    2. 접수일 도래한 공고 → "접수중"
    """
    
    print(f"\n{'='*60}")
    print(f"🔄 [{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] 현황 자동 업데이트 시작")
    print(f"{'='*60}")
    
    connection = pymysql.connect(**DB_CONFIG)
    cursor = connection.cursor()
    
    today = datetime.now().strftime('%Y-%m-%d')
    
    try:
        # ================================
        # 1. 마감된 공고 처리
        # ================================
        sql_expired = """
        UPDATE announcements 
        SET status = '마감', updated_at = NOW()
        WHERE end_date < %s AND status != '마감'
        """
        cursor.execute(sql_expired, (today,))
        expired_count = cursor.rowcount
        print(f"⚫ 마감 처리: {expired_count}건")
        
        # ================================
        # 2. 접수 시작된 공고 처리
        # ================================
        sql_active = """
        UPDATE announcements 
        SET status = '접수중', updated_at = NOW()
        WHERE start_date <= %s 
        AND end_date >= %s 
        AND status = '접수예정'
        """
        cursor.execute(sql_active, (today, today))
        active_count = cursor.rowcount
        print(f"🟢 접수중 전환: {active_count}건")
        
        # DB에 반영
        connection.commit()
        
        # ================================
        # 결과 출력
        # ================================
        print(f"\n✅ 업데이트 완료!")
        print(f"   • 총 {expired_count + active_count}건 업데이트됨")
        
        # 현재 통계
        cursor.execute("SELECT status, COUNT(*) as cnt FROM announcements GROUP BY status")
        print(f"\n📊 현재 현황:")
        for row in cursor.fetchall():
            status_emoji = {"접수중": "🟢", "접수예정": "🟡", "마감": "⚫"}
            emoji = status_emoji.get(row[0], "⚪")
            print(f"   {emoji} {row[0]}: {row[1]}건")
        
        print(f"{'='*60}\n")
        
    except Exception as e:
        print(f"❌ 업데이트 실패: {e}")
        connection.rollback()
        
    finally:
        cursor.close()
        connection.close()


# ============================================
# 스케줄러 설정
# ============================================

def start_scheduler():
    """
    스케줄러를 시작하는 함수
    FastAPI 서버가 시작될 때 같이 실행됨
    
    스케줄 설정:
    - 매일 오전 6시에 update_announcement_status() 실행
    - 서버가 꺼지지 않는 한 계속 실행됨
    """
    
    scheduler = BackgroundScheduler(timezone="Asia/Seoul")
    
    # ================================
    # 크론 스케줄 설정
    # ================================
    # CronTrigger(hour=6, minute=0) = 매일 오전 6시
    # 
    # 다른 예시:
    # - 매 시간: CronTrigger(minute=0)
    # - 매일 정오: CronTrigger(hour=12, minute=0)
    # - 매주 월요일 오전 9시: CronTrigger(day_of_week='mon', hour=9)
    
    scheduler.add_job(
        update_announcement_status,
        CronTrigger(hour=6, minute=0),  # 매일 오전 6시
        id='update_status_job',
        name='공고 현황 자동 업데이트',
        replace_existing=True
    )
    
    # 스케줄러 시작
    scheduler.start()
    
    print("\n" + "="*60)
    print("⏰ 스케줄러 시작됨!")
    print("📅 스케줄: 매일 오전 6시에 현황 업데이트")
    print("="*60 + "\n")
    
    return scheduler


# ============================================
# 즉시 실행 (테스트용)
# ============================================

def run_update_now():
    """
    스케줄 기다리지 않고 즉시 실행
    테스트용
    
    터미널에서: python scheduler.py
    """
    print("🧪 테스트 모드: 즉시 업데이트 실행\n")
    update_announcement_status()


# ============================================
# 테스트 실행
# ============================================

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "--test":
        # python scheduler.py --test
        run_update_now()
    else:
        # python scheduler.py
        print("📌 스케줄러를 단독으로 실행합니다")
        print("   (보통은 FastAPI 서버와 함께 실행됨)\n")
        
        scheduler = start_scheduler()
        
        try:
            # 스케줄러 계속 실행
            # Ctrl+C로 종료할 때까지 대기
            import time
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n\n⏹️  스케줄러 종료")
            scheduler.shutdown()