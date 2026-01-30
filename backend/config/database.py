import pymysql
from pymysql.cursors import DictCursor
from contextlib import contextmanager
import os
from dotenv import load_dotenv

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "192.168.1.116"),
    "port": int(os.getenv("DB_PORT", 3306)),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD"),
    "database": os.getenv("DB_NAME", "jmbyeon_db"),
    "charset": os.getenv("DB_CHARSET", "utf8mb4"),
    "cursorclass": DictCursor,
    "autocommit": False
}

@contextmanager
def get_db_connection():
    connection = None
    try:
        connection = pymysql.connect(**DB_CONFIG)
        yield connection
        connection.commit()
    except Exception as e:
        if connection:
            connection.rollback()
        raise
    finally:
        if connection:
            connection.close()

def test_connection():
    """DB 연결 테스트"""
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) as count FROM announcements")
            result = cursor.fetchone()
            print(f"✅ DB 연결 성공! 현재 공고 수: {result['count']}건")
            return True
    except Exception as e:
        print(f"❌ DB 연결 실패: {e}")
        return False

if __name__ == "__main__":
    print("🔍 데이터베이스 연결 테스트 중...\n")
    test_connection()