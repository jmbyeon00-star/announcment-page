"""
데이터베이스 서비스
- 공고 CRUD 작업
- 중복 체크
- 검색 및 통계
"""

from typing import Optional, Dict, Any
from datetime import date

from config.database import get_db_connection
from models.announcement import AnnouncementCreate, AnnouncementUpdate


class DBService:
    
    @staticmethod
    def check_duplicate(url: str, title: str) -> Optional[Dict[str, Any]]:
        """중복 체크 - URL 우선"""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            query = "SELECT id, title, status FROM announcements WHERE URL = %s"
            cursor.execute(query, (url,))
            return cursor.fetchone()
    
    @staticmethod
    def insert_announcement(announcement: AnnouncementCreate) -> int:
        """단일 공고 삽입"""
        with get_db_connection() as conn:
            cursor = conn.cursor()

            query = """
                INSERT INTO announcements 
                (organization, title, announcement_date, start_date, end_date, status, URL, budget)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """
            cursor.execute(query, (
                announcement.organization,
                announcement.title,
                announcement.announcement_date,
                announcement.start_date,
                announcement.end_date,
                announcement.status,
                announcement.URL,
                announcement.budget
            ))
            return cursor.lastrowid
    
    @staticmethod
    def update_announcement(announcement_id: int, data: AnnouncementUpdate) -> bool:
        """공고 업데이트"""
        update_fields = []
        values = []
        
        if data.status is not None:
            update_fields.append("status = %s")
            values.append(data.status)
        if data.title is not None:
            update_fields.append("title = %s")
            values.append(data.title)
        if data.end_date is not None:
            update_fields.append("end_date = %s")
            values.append(data.end_date)
        
        if not update_fields:
            return False
        
        values.append(announcement_id)
        
        with get_db_connection() as conn:
            cursor = conn.cursor()
            query = f"UPDATE announcements SET {', '.join(update_fields)} WHERE id = %s"
            cursor.execute(query, values)
            return cursor.rowcount > 0

    @staticmethod
    def update_budget(announcement_id: int, budget: str) -> bool:
        """과제별 지원금 업데이트"""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            query = "UPDATE announcements SET budget = %s WHERE id = %s"
            cursor.execute(query, (budget, announcement_id))
            return cursor.rowcount > 0
    
    @staticmethod
    def get_announcement_by_id(announcement_id: int) -> Optional[Dict[str, Any]]:
        """ID로 공고 조회"""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            query = "SELECT * FROM announcements WHERE id = %s"
            cursor.execute(query, (announcement_id,))
            return cursor.fetchone()
    
    @staticmethod
    def search_announcements(
        keyword: Optional[str] = None,
        organization: Optional[str] = None,
        status: Optional[str] = None,
        announcement_date_from: Optional[date] = None,
        announcement_date_to: Optional[date] = None,
        sort_field: Optional[str] = None,
        sort_order: str = "asc",
        page: int = 1,
        page_size: int = 20
    ) -> Dict[str, Any]:
        """공고 검색"""
        conditions = []
        params = []

        conditions.append("status != %s")
        params.append("마감")
        
        if keyword:
            conditions.append("(title LIKE %s OR organization LIKE %s)")
            params.extend([f"%{keyword}%", f"%{keyword}%"])
        
        if organization:
            if ',' in organization:
                orgs = organization.split(',')
                placeholders = ','.join(['%s'] * len(orgs))
                conditions.append(f"organization IN ({placeholders})")
                params.extend(orgs)
            else:
                conditions.append("organization = %s")
                params.append(organization)
        
        if status:
            conditions.append("status = %s")
            params.append(status)
        
        if announcement_date_from:
            conditions.append("announcement_date >= %s")
            params.append(announcement_date_from)
        
        if announcement_date_to:
            conditions.append("announcement_date <= %s")
            params.append(announcement_date_to)
        
        where_clause = " AND ".join(conditions) if conditions else "1=1"

        sort_mapping = {
            "announcement_date": "announcement_date",
            "start_date": "start_date",
            "end_date": "end_date",
            "organization": "organization"
        }
        target_column = sort_mapping.get(sort_field, "announcement_date")
        direction = "ASC" if sort_order.lower() == "asc" else "DESC"
        order_by_clause = f"ORDER BY {target_column} {direction}, id DESC"
        
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            count_query = f"SELECT COUNT(*) as total FROM announcements WHERE {where_clause}"
            cursor.execute(count_query, params)
            total_res = cursor.fetchone()
            total = total_res['total'] if total_res else 0
            
            offset = (page - 1) * page_size
            data_query = f"""
                SELECT * FROM announcements 
                WHERE {where_clause}
                {order_by_clause}
                LIMIT %s OFFSET %s
            """
            cursor.execute(data_query, params + [page_size, offset])
            items = cursor.fetchall()
            
            return {
                "total": total,
                "page": page,
                "page_size": page_size,
                "total_pages": (total + page_size - 1) // page_size,
                "items": items
            }
    
    @staticmethod
    def get_statistics() -> Dict[str, Any]:
        """통계 정보 조회"""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            cursor.execute("""
                SELECT 
                    COUNT(*) as total,
                    COUNT(CASE WHEN status = '진행중' THEN 1 END) as active,
                    COUNT(CASE WHEN status = '마감' THEN 1 END) as closed
                FROM announcements
            """)
            overall = cursor.fetchone()
            
            cursor.execute("""
                SELECT organization, COUNT(*) as count
                FROM announcements
                GROUP BY organization
                ORDER BY count DESC
            """)
            by_organization = cursor.fetchall()
            
            cursor.execute("""
                SELECT status, COUNT(*) as count
                FROM announcements
                GROUP BY status
            """)
            by_status = cursor.fetchall()
            
            return {
                "overall": overall,
                "by_organization": by_organization,
                "by_status": by_status
            }

    @staticmethod
    def update_expired_status() -> int:
        """마감일 지난 공고 상태 업데이트"""
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            query = """
                UPDATE announcements 
                SET status = '마감'
                WHERE end_date < CURDATE()
                AND status != '마감'
            """
            
            cursor.execute(query)
            updated_count = cursor.rowcount
            
            return updated_count