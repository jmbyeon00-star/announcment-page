// app/lib/api.js
/**
 * FastAPI 백엔드와 통신하는 함수들
 */

const API_BASE_URL = 'http://localhost:8000';

/**
 * 공고 목록 조회
 * @param {Object} params - 필터 옵션
 * @param {string} params.status - 현황 필터 (접수중/접수예정/마감)
 * @param {string} params.organization - 기관명 필터
 * @param {number} params.limit - 최대 결과 개수
 * @param {number} params.offset - 페이징 오프셋
 * @returns {Promise<Array>} 공고 목록
 */
export async function getAnnouncements(params = {}) {
  try {
    const queryParams = new URLSearchParams();
    
    // 파라미터가 있으면 추가
    if (params.status) queryParams.append('status', params.status);
    if (params.organization) queryParams.append('organization', params.organization);
    
    // limit을 page_size로 변환
    if (params.limit) {
      queryParams.append('page_size', params.limit);
    }
    
    // offset은 사용하지 않고, page를 1로 고정 (전체 가져오기)
    queryParams.append('page', '1');

    const url = `${API_BASE_URL}/api/announcements?${queryParams.toString()}`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // 캐시 비활성화 (항상 최신 데이터)
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('공고 목록 조회 실패:', error);
    throw error;
  }
}

/**
 * 특정 공고 상세 조회
 * @param {string} ancmId - 공고 ID
 * @returns {Promise<Object>} 공고 상세 정보
 */
export async function getAnnouncementDetail(ancmId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/announcements/${ancmId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('공고 상세 조회 실패:', error);
    throw error;
  }
}

/**
 * 통계 조회
 * @returns {Promise<Object>} 통계 정보
 */
export async function getStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('통계 조회 실패:', error);
    throw error;
  }
}

/**
 * 전체 기관 목록 조회
 * @returns {Promise<Array>} 기관명 배열
 */
export async function getOrganizations() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/organizations`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`API 오류: ${response.status}`);
    }

    const data = await response.json();
    return data.organizations;
  } catch (error) {
    console.error('기관 목록 조회 실패:', error);
    throw error;
  }
}

/**
 * D-day 계산
 * @param {string} endDate - 마감일 (YYYY-MM-DD)
 * @returns {string} D-day 문자열 (예: "D-5", "D-day", "마감")
 */
export function calculateDday(endDate) {
  if (!endDate) return '-';
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  
  const diffTime = end - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) return '마감';
  if (diffDays === 0) return 'D-day';
  return `D-${diffDays}`;
}