"""
크롤러 서비스
- IRIS, NTIS 크롤러 통합 실행
- DB 저장 및 중복 체크
"""

import logging
from datetime import datetime
from typing import Dict, Any
import pandas as pd

from crawlers import IRISCrawler, NTISCrawler
from services.db_service import DBService
from models.announcement import AnnouncementCreate

logger = logging.getLogger(__name__)


class CrawlerService: #크롤링&db저장
 
    @staticmethod
    def _save_to_db(df: pd.DataFrame, site_name: str) -> Dict[str, int]:

        saved_count = 0
        duplicated_count = 0
        error_count = 0
        
        for idx, row in df.iterrows():
            try:
                # URL 기준 중복 체크
                existing = DBService.check_duplicate(row['URL'], row.get('title', ''))
                
                if existing:
                    duplicated_count += 1
                    logger.debug(f"[{site_name}] 중복: {row['title'][:30]}...")
                    continue

                announcement_data = AnnouncementCreate(
                    organization=row.get('organization', ''),
                    title=row.get('title', ''),
                    URL=row.get('URL', ''),
                    announcement_date=row.get('announcement_date'),
                    start_date=row.get('start_date'),
                    end_date=row.get('end_date'),
                    status=row.get('status', '접수예정'),
                    budget=row.get('budget')
                )
                
                # DB 저장
                DBService.insert_announcement(announcement_data)
                saved_count += 1
                logger.debug(f"[{site_name}] 저장: {row['title'][:30]}...")
                
            except Exception as e:
                error_count += 1
                logger.error(f"[{site_name}] 저장 오류: {e}")
        
        return {
            'saved': saved_count,
            'duplicated': duplicated_count,
            'errors': error_count
        }
    
    @staticmethod
    def crawl_all_sites() -> Dict[str, Any]:
        """
        모든 사이트 크롤링 및 DB 저장
        
        Returns:
            dict: 전체 결과 (timestamp, duration, sites, total)
        """
        logger.info("="*60)
        logger.info("일일 크롤링 시작")
        logger.info("="*60)
        
        start_time = datetime.now()

        # 크롤러 리스트
        crawlers = [
            {'name': 'IRIS', 'crawler': IRISCrawler()},
            {'name': 'NTIS', 'crawler': NTISCrawler()}
        ]
        

        sites_result = {}
        total_crawled = 0
        total_saved = 0
        total_duplicated = 0
        total_errors = 0

        for crawler_info in crawlers:
            site_name = crawler_info['name']
            crawler = crawler_info['crawler']
            
            try:
                logger.info(f"\n[{site_name}] 크롤링 시작")
                
                df = crawler.crawl_today()
                crawled_count = len(df)
                
                if df.empty:
                    logger.info(f"[{site_name}] 수집 데이터 없음")
                    sites_result[site_name.lower()] = {
                        'crawled': 0,
                        'saved': 0,
                        'duplicated': 0,
                        'errors': 0
                    }
                    continue
                
                logger.info(f"[{site_name}] 수집: {crawled_count}건")
                
                save_result = CrawlerService._save_to_db(df, site_name)
                
                site_result = {
                    'crawled': crawled_count,
                    'saved': save_result['saved'],
                    'duplicated': save_result['duplicated'],
                    'errors': save_result['errors']
                }
                sites_result[site_name.lower()] = site_result
                
                total_crawled += crawled_count
                total_saved += save_result['saved']
                total_duplicated += save_result['duplicated']
                total_errors += save_result['errors']
                
                logger.info(f"[{site_name}] 완료: "
                          f"수집 {crawled_count}건 | "
                          f"저장 {save_result['saved']}건 | "
                          f"중복 {save_result['duplicated']}건")
                
            except Exception as e:
                logger.error(f"[{site_name}] 크롤링 실패: {e}")
                sites_result[site_name.lower()] = {
                    'crawled': 0,
                    'saved': 0,
                    'duplicated': 0,
                    'errors': 1
                }
                total_errors += 1
        
        duration = (datetime.now() - start_time).seconds
        total_result = {
            'timestamp': start_time.strftime('%Y-%m-%d %H:%M:%S'),
            'duration_seconds': duration,
            'sites': sites_result,
            'total': {
                'crawled': total_crawled,
                'saved': total_saved,
                'duplicated': total_duplicated,
                'errors': total_errors
            }
        }
        
        logger.info("="*60)
        logger.info(f"일일 크롤링 완료 (소요: {duration}초)")
        logger.info(f"전체: 수집 {total_crawled}건 | "
                   f"저장 {total_saved}건 | "
                   f"중복 {total_duplicated}건 | "
                   f"오류 {total_errors}건")
        logger.info("="*60)
        
        return total_result


# 테스트용
if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    print("🧪 크롤러 서비스 테스트\n")
    
    result = CrawlerService.crawl_all_sites()
    
    print("\n" + "="*60)
    print("📊 최종 결과")
    print("="*60)
    print(f"소요 시간: {result['duration_seconds']}초")
    print(f"\n전체:")
    print(f"  수집: {result['total']['crawled']}건")
    print(f"  저장: {result['total']['saved']}건")
    print(f"  중복: {result['total']['duplicated']}건")
    print(f"  오류: {result['total']['errors']}건")
    
    print(f"\n사이트별:")
    for site, stats in result['sites'].items():
        print(f"  [{site.upper()}] 수집:{stats['crawled']} | "
              f"저장:{stats['saved']} | "
              f"중복:{stats['duplicated']}")
    print("="*60)
