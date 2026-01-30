"""
NTIS 크롤러 
- 오늘 날짜 NTIS 공고 크롤링
- 공고일이 오늘과 다르면 중단
- IRIS 바로가기 버튼 있으면 스킵
- URL 기준 중복 제거
- DataFrame 반환
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import logging
from utils.crawler_utils import format_date, remove_duplicates, get_today

logger = logging.getLogger(__name__)


class NTISCrawler:

    def __init__(self):
        self.base_url = "https://www.ntis.go.kr"
        self.list_url = f"{self.base_url}/rndgate/eg/un/ra/mng.do"
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    
    def _extract_detail_info(self, url):
        """
        상세 페이지에서 공고기관명, 공고일 추출
        IRIS 바로가기 버튼 존재 여부 확인
        
        Returns:
            tuple: (organization, announcement_date, has_iris_button)
        """
        try:
            response = requests.get(url, headers=self.headers, timeout=10)
            response.encoding = 'utf-8'
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # IRIS 바로가기 버튼 확인
            iris_button = soup.find('a', string=lambda x: x and 'IRIS 바로가기' in x)
            has_iris = iris_button is not None
            
            if has_iris:
                return None, None, True
            
            # 공고기관명 추출
            organization = None
            summary1_divs = soup.find_all('div', class_='summary1')
            for div in summary1_divs:
                for li in div.find_all('li'):
                    span_text = li.find('span')
                    if span_text and '공고기관명' in span_text.text:
                        organization = li.text.replace('공고기관명 :', '').strip()
                        break
                if organization:
                    break
            
            # 공고일 추출
            announcement_date = None
            summary2_divs = soup.find_all('div', class_='summary2')
            for div in summary2_divs:
                for li in div.find_all('li'):
                    span_text = li.find('span')
                    if span_text and '공고일' in span_text.text:
                        announcement_date_raw = li.text.replace('공고일 :', '').strip()
                        announcement_date = format_date(announcement_date_raw)
                        break
                if announcement_date:
                    break
            
            return organization, announcement_date, False
            
        except Exception as e:
            logger.error(f"NTIS 상세 페이지 추출 오류 ({url}): {e}")
            return None, None, False
    
    def _crawl_page(self, page_num, today):
        """
        단일 페이지 크롤링
        
        Args:
            page_num (int): 페이지 번호
            today (str): 오늘 날짜 (YYYY-MM-DD 형식)
        
        Returns:
            tuple: (announcements_list, should_stop)
        """
        url = f"{self.list_url}?pageIndex={page_num}"
        page_data = []
        should_stop = False
        
        try:
            response = requests.get(url, headers=self.headers, timeout=10)
            response.encoding = 'utf-8'
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # 테이블 찾기
            table = soup.find('table', class_='basic_list')
            if not table:
                logger.warning(f"NTIS 페이지 {page_num}: 테이블 없음")
                return [], True
            
            rows = table.find('tbody').find_all('tr')
            
            for row in rows:
                try:
                    cells = row.find_all('td')
                    
                    # 현황 (status)
                    status_cell = cells[2]
                    status_span = status_cell.find('span')
                    status = status_span.text.strip() if status_span else ''
                    
                    # 공고명 & URL
                    title_cell = cells[3]
                    title_link = title_cell.find('a')
                    if not title_link:
                        continue
                    
                    title = title_link.text.strip()
                    detail_url = title_link.get('href', '')
                    
                    # 전체 URL 생성
                    if detail_url.startswith('/'):
                        full_url = self.base_url + detail_url
                    else:
                        full_url = detail_url
                    
                    # 접수일 & 마감일
                    start_date = format_date(cells[5].text.strip())
                    end_date = format_date(cells[6].text.strip())
                    
                    # 상세 페이지에서 정보 추출
                    time.sleep(0.3)  
                    
                    organization, announcement_date, has_iris = self._extract_detail_info(full_url)
                    
                    # IRIS 바로가기 버튼 있으면 스킵
                    if has_iris:
                        logger.debug(f"NTIS 스킵 (IRIS 버튼): {title[:30]}...")
                        continue
                    
                    # 공고일이 오늘보다 이전이면 중단
                    if announcement_date and announcement_date < today:
                        logger.info(f"NTIS 크롤링 중단: 공고일({announcement_date}) < 오늘({today})")
                        should_stop = True
                        break
                    
                    # 공고일이 오늘이 아니면 스킵
                    if announcement_date != today:
                        continue
                    
                    # 데이터 저장
                    page_data.append({
                        'organization': organization or '',
                        'title': title,
                        'URL': full_url,
                        'announcement_date': announcement_date,
                        'start_date': start_date,
                        'end_date': end_date,
                        'status': status,
                        'budget': None
                    })
                    
                except Exception as e:
                    logger.error(f"NTIS 행 처리 오류: {e}")
                    continue
            
            return page_data, should_stop
            
        except Exception as e:
            logger.error(f"NTIS 페이지 {page_num} 크롤링 오류: {e}")
            return [], True
    
    def crawl_today(self, max_pages=5):
        """
        오늘 날짜 NTIS 공고 크롤링
        
        Args:
            max_pages (int): 최대 크롤링 페이지 수 (기본값: 5)
        
        Returns:
            pandas.DataFrame: 수집된 공고 데이터 (중복 제거됨)
        """
        try:
            logger.info("NTIS 크롤링 시작")
            
            today = get_today()
            all_data = []
            
            for page_num in range(1, max_pages + 1):
                logger.info(f"NTIS 페이지 {page_num}/{max_pages} 크롤링 중...")
                
                page_data, should_stop = self._crawl_page(page_num, today)
                
                if page_data:
                    all_data.extend(page_data)
                    logger.info(f"NTIS 페이지 {page_num}: {len(page_data)}건 수집")
                
                if should_stop:
                    logger.info(f"NTIS 크롤링 중단 (페이지 {page_num})")
                    break

                if page_num < max_pages:
                    time.sleep(0.5)
            
            if not all_data:
                logger.info("NTIS 오늘 날짜 공고 없음")
                return pd.DataFrame()
            
            # DataFrame 생성 및 중복 제거
            df = pd.DataFrame(all_data)
            df = remove_duplicates(df, 'NTIS')
            
            logger.info(f"NTIS 최종 수집: {len(df)}건")
            return df
            
        except Exception as e:
            logger.error(f"NTIS 크롤링 실패: {e}")
            return pd.DataFrame()


# 테스트용 
if __name__ == "__main__":
    import sys
    import os
    sys.path.append(os.path.dirname(os.path.dirname(__file__)))
    
    from datetime import datetime
    
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )

    crawler = NTISCrawler()
    df = crawler.crawl_today(max_pages=5)
    
    print("\n" + "="*80)
    print(f"수집 결과: {len(df)}건")
    print("="*80)
    
    if not df.empty:
        print(df.to_string())

        today = datetime.now().strftime('%Y%m%d')
        filename = f"ntis_test_{today}.csv"
        df.to_csv(filename, index=False, encoding='utf-8-sig')
        print(f"\n저장: {filename}")