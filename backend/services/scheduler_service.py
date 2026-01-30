"""
역할:
- 매일 21:00 자동 크롤링 실행
- 마감 상태 자동 업데이트
"""

import logging
from apscheduler.schedulers.background import BackgroundScheduler
from datetime import datetime

from services.crawler_service import CrawlerService
from services.db_service import DBService

logger = logging.getLogger(__name__)


class SchedulerService:
    """스케줄러 서비스"""
    
    _scheduler = None
    
    @staticmethod
    def daily_job():
        """
        매일 실행되는 작업
        
        1. 모든 사이트 크롤링
        2. 마감 상태 업데이트
        """
        logger.info("="*60)
        logger.info("일일 자동 작업 시작")
        logger.info(f"실행 시간: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        logger.info("="*60)
        
        try:
            # 1. 크롤링 실행
            logger.info("\n[1단계] 크롤링 시작")
            crawl_result = CrawlerService.crawl_all_sites()
            
            logger.info(f"\n크롤링 완료:")
            logger.info(f"  - 수집: {crawl_result['total']['crawled']}건")
            logger.info(f"  - 저장: {crawl_result['total']['saved']}건")
            logger.info(f"  - 중복: {crawl_result['total']['duplicated']}건")
            logger.info(f"  - 오류: {crawl_result['total']['errors']}건")
            
            # 2. 마감 상태 업데이트
            logger.info("\n[2단계] 마감 상태 업데이트")
            updated_count = DBService.update_expired_status()
            logger.info(f"  - 마감 처리: {updated_count}건")
            
            logger.info("\n="*60)
            logger.info("일일 자동 작업 완료")
            logger.info("="*60)
            
        except Exception as e:
            logger.error(f"일일 자동 작업 실패: {e}")
    
    @staticmethod
    def start():
        """스케줄러 시작"""
        if SchedulerService._scheduler is not None:
            logger.warning("스케줄러가 이미 실행 중입니다")
            return
        
        logger.info("="*60)
        logger.info("스케줄러 초기화")
        logger.info("="*60)
        
        SchedulerService._scheduler = BackgroundScheduler()
        
        #매일 21:00 실행
        SchedulerService._scheduler.add_job(
            SchedulerService.daily_job,
            'cron',
            hour=21,
            minute=0,
            id='daily_crawl_job',
            name='일일 크롤링 작업',
            replace_existing=True
        )
        
        SchedulerService._scheduler.start()
        
        logger.info("✅ 스케줄러 시작 완료")
        logger.info("⏰ 일일 크롤링: 매일 21:00")
        logger.info("="*60)
    
    @staticmethod
    def stop():
        if SchedulerService._scheduler is None:
            logger.warning("스케줄러가 실행 중이 아닙니다")
            return
        
        SchedulerService._scheduler.shutdown()
        SchedulerService._scheduler = None
        logger.info("스케줄러 중지 완료")
    
    @staticmethod
    def run_now():
        """즉시 실행 (테스트 실행용)"""
        logger.info("수동 실행 시작")
        SchedulerService.daily_job()
        logger.info("수동 실행 완료")
    
    @staticmethod
    def get_jobs():
        """등록된 작업 목록 조회"""
        if SchedulerService._scheduler is None:
            return []
        
        jobs = []
        for job in SchedulerService._scheduler.get_jobs():
            jobs.append({
                'id': job.id,
                'name': job.name,
                'next_run': job.next_run_time.strftime('%Y-%m-%d %H:%M:%S') if job.next_run_time else None
            })
        
        return jobs


# 테스트용
if __name__ == "__main__":
    import time

    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    print("🧪 스케줄러 서비스 테스트\n")
    print("선택:")
    print("1. 즉시 실행 (수동 테스트)")
    print("2. 스케줄러 시작 (21:00 대기)")
    print()
    
    choice = input("선택 (1 또는 2): ").strip()
    
    if choice == "1":
        print("\n📥 즉시 실행 모드\n")
        SchedulerService.run_now()
        print("\n✅ 완료!")
        
    elif choice == "2":
        # 스케줄러 시작
        print("\n⏰ 스케줄러 시작 모드\n")
        SchedulerService.start()

        jobs = SchedulerService.get_jobs()
        print("\n📋 등록된 작업:")
        for job in jobs:
            print(f"  - {job['name']}: 다음 실행 {job['next_run']}")
        
        print("\n⏳ 스케줄러 실행 중... (Ctrl+C로 종료)")
        
        try:
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n\n종료 중...")
            SchedulerService.stop()
            print("✅ 종료 완료")
    
    else:
        print("❌ 잘못된 선택")