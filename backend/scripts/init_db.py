import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import pandas as pd
from datetime import datetime
from config.database import get_db_connection, test_connection

def load_excel_to_db(excel_path: str) -> dict:
    
    print(f"📂 엑셀 파일 읽기: {excel_path}")
    df = pd.read_excel(excel_path)
    
    print(f"📊 총 {len(df)}건의 데이터 발견")
    
    if not test_connection():
        print("❌ DB 연결 실패")
        return {"success": False, "error": "DB 연결 실패"}
    
    print(f"\n💾 데이터베이스에 삽입 중...")
    start_time = datetime.now()
    
    try:
        with get_db_connection() as conn:
            cursor = conn.cursor()
            
            query = """
                INSERT INTO announcements 
                (organization, title, announcement_date, start_date, end_date, status, URL)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """
            
            values = []
            for idx, row in df.iterrows():
                values.append((
                    str(row['organization']) if pd.notna(row['organization']) else '',
                    str(row['title']) if pd.notna(row['title']) else '',
                    row['announcement_date'].date() if pd.notna(row['announcement_date']) else None,
                    row['start_date'].date() if pd.notna(row['start_date']) else None,
                    row['end_date'].date() if pd.notna(row['end_date']) else None,
                    str(row['status']) if pd.notna(row['status']) else None,
                    str(row['URL']) if pd.notna(row['URL']) else ''
                ))
            
            
            cursor.executemany(query, values)
            inserted = cursor.rowcount
        
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        
        print(f"\n✅ 완료!")
        print(f"  - 삽입: {inserted}건")
        print(f"  - 소요 시간: {duration:.2f}초")
        
        return {
            "success": True,
            "inserted": inserted,
            "duration_seconds": duration
        }
        
    except Exception as e:
        print(f"\n❌ 삽입 실패: {str(e)}")
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("사용법: python init_db.py <excel_file_path>")
        print("예시: python init_db.py C:\\Users\\...\\0127_combined.xlsx")
        sys.exit(1)
    
    excel_path = sys.argv[1]
    
    if not os.path.exists(excel_path):
        print(f"❌ 파일을 찾을 수 없습니다: {excel_path}")
        sys.exit(1)
    
    print("=" * 60)
    print("🚀 초기 데이터 로드 시작")
    print("=" * 60)
    
    result = load_excel_to_db(excel_path)
    
    if not result.get("success"):
        sys.exit(1)