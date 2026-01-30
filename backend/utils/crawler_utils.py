"""
크롤러 공통 유틸리티
- 날짜 포맷팅
- 중복 제거
- 상태 계산
"""

import pandas as pd
from datetime import datetime
from typing import Optional
import logging

logger = logging.getLogger(__name__)


def format_date(date_str: str) -> str:
    """
    날짜 형식 변환: 2026.01.23 → 2026-01-23
    
    Args:
        date_str: 원본 날짜 문자열
    
    Returns:
        변환된 날짜 문자열 (YYYY-MM-DD)
    """
    if not date_str:
        return ""
    return date_str.replace('.', '-').strip()


def calculate_status(start_date: str, end_date: str) -> str:
    """
    공고 상태 계산
    
    Args:
        start_date: 접수 시작일 (YYYY-MM-DD)
        end_date: 접수 마감일 (YYYY-MM-DD)
    
    Returns:
        상태: "접수예정", "접수중", "마감", "정보없음"
    """
    if not start_date or not end_date:
        return "정보없음"
    
    today = datetime.now().strftime('%Y-%m-%d')
    
    if today < start_date:
        return "접수예정"
    elif start_date <= today <= end_date:
        return "접수중"
    else:
        return "마감"


def remove_duplicates(df: pd.DataFrame, site_name: str) -> pd.DataFrame:
    """
    URL 기준 중복 제거
    
    Args:
        df: 원본 DataFrame
        site_name: 사이트 이름 (로깅용)
    
    Returns:
        중복 제거된 DataFrame
    """
    if df.empty:
        return df
    
    before_count = len(df)
    df = df.drop_duplicates(subset=['URL'], keep='first')
    after_count = len(df)
    
    if before_count != after_count:
        logger.info(f"{site_name} 중복 제거: {before_count - after_count}건")
    
    return df


def get_today() -> str:
    """
    오늘 날짜 반환 (YYYY-MM-DD)
    """
    return datetime.now().strftime('%Y-%m-%d')