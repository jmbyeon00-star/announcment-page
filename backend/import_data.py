# backend/import_data.py
import pandas as pd
import pymysql
from datetime import datetime

DB_CONFIG = {
    "user": "root",
    "password": "doslvkdlqm!",
    "host": "192.168.1.116",
    "database": "jmbyeon_db",
    "charset": "utf8mb4"
}

def parse_date(date_str):
    """날짜 문자열을 DATE 형식으로 변환"""
    if pd.isna(date_str) or date_str == '':
        return None
    
    if isinstance(date_str, pd.Timestamp):
        return date_str.strftime('%Y-%m-%d')
    
    try:
        dt = pd.to_datetime(date_str)
        return dt.strftime('%Y-%m-%d')
    except:
        return None

def calculate_status(start_date, end_date):
    """현황 자동 계산: 접수중, 접수예정, 마감"""
    today = datetime.now().date()
    
    if isinstance(start_date, str):
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
    if isinstance(end_date, str):
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
    
    if end_date < today:
        return "마감"
    
    if start_date and start_date > today:
        return "접수예정"
    
    return "접수중"

def import_excel_to_db(excel_file):
    """엑셀 데이터를 DB에 저장"""
    
    print("📂 엑셀 파일 읽는 중...")
    df = pd.read_excel(excel_file)
    print(f"✅ 총 {len(df)}개의 공고 발견\n")
    
    connection = pymysql.connect(**DB_CONFIG)
    cursor = connection.cursor()
    
    success_count = 0
    duplicate_count = 0
    error_count = 0
    status_count = {"접수중": 0, "접수예정": 0, "마감": 0}
    
    try:
        for index, row in df.iterrows():
            try:
                ancm_id = str(int(row['ancmId'])) if pd.notna(row['ancmId']) else None
                organization = row['공고기관명']
                title = row['공고명'] if pd.notna(row['공고명']) else ''
                url = row['URL']
                announcement_date = parse_date(row['공고일'])
                start_date = parse_date(row['접수일'])
                end_date = parse_date(row['마감일'])
                
                if start_date and end_date:
                    status = calculate_status(start_date, end_date)
                else:
                    status = row['현황'] if pd.notna(row['현황']) else '접수중'
                
                status_count[status] = status_count.get(status, 0) + 1
                
                sql = """
                INSERT INTO announcements 
                (ancm_id, organization, title, url, announcement_date, start_date, end_date, status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    title = VALUES(title),
                    status = VALUES(status),
                    updated_at = CURRENT_TIMESTAMP
                """
                
                cursor.execute(sql, (
                    ancm_id,
                    organization,
                    title,
                    url,
                    announcement_date,
                    start_date,
                    end_date,
                    status
                ))
                
                success_count += 1
                
                status_emoji = {"접수중": "🟢", "접수예정": "🟡", "마감": "⚫"}
                emoji = status_emoji.get(status, "⚪")
                
                short_title = title[:30] + "..." if len(title) > 30 else title
                print(f"{emoji} [{success_count}] {organization}: {short_title} ({status})")
                
            except pymysql.IntegrityError:
                duplicate_count += 1
                print(f"⚠️  중복: ancmId={ancm_id}")
                
            except Exception as e:
                error_count += 1
                print(f"❌ 오류 [{index+1}행]:")
                print(f"   에러 내용: {e}")
                print(f"   공고기관: {row.get('공고기관명', 'N/A')}")
                print(f"   공고명 길이: {len(str(row.get('공고명', '')))}")
        
        connection.commit()
        
        print("\n" + "="*60)
        print(f"✅ 성공: {success_count}건")
        print(f"⚠️  중복: {duplicate_count}건")
        print(f"❌ 실패: {error_count}건")
        print(f"📊 총 처리: {success_count + duplicate_count + error_count}건")
        print(f"\n📈 현황별 통계:")
        print(f"  🟢 접수중: {status_count.get('접수중', 0)}건")
        print(f"  🟡 접수예정: {status_count.get('접수예정', 0)}건")
        print(f"  ⚫ 마감: {status_count.get('마감', 0)}건")
        print("="*60)
        
    finally:
        cursor.close()
        connection.close()
        print("\n🔚 DB 연결 종료")

if __name__ == "__main__":
    excel_file = "0119_irisntis_.xlsx"
    
    print("🚀 데이터 임포트 시작!\n")
    import_excel_to_db(excel_file)
    print("\n✨ 완료!")