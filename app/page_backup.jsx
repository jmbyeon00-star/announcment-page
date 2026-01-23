'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { getAnnouncements, getStats, calculateDday } from './lib/api';

const ResearchProjectsPage = () => {
 
  const [searchTerm, setSearchTerm] = useState('');
  const [agencySearchTerm, setAgencySearchTerm] = useState('');
  const [selectedAgency, setSelectedAgency] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const itemsPerPage = 20;


  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // ============================================
  // 데이터 로딩 
  // ============================================
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        // 접수중 + 접수예정 공고만 가져오기 (마감 제외)
        const [activeProjects, pendingProjects, statsData] = await Promise.all([
          getAnnouncements({ status: '접수중', limit: 500 }),
          getAnnouncements({ status: '접수예정', limit: 500 }),
          getStats()
        ]);

        // 두 배열 합치기
        const allProjects = [...activeProjects, ...pendingProjects].map((project, index) => ({
          ...project,
          id: project.ancm_id || `temp_${index}`,  // NULL이면 임시 ID
          // D-day 계산
          dday: calculateDday(project.end_date)
        }));

        setProjects(allProjects);
        setStats(statsData);
      } catch (err) {
        console.error('데이터 로딩 실패:', err);
        setError('데이터를 불러오는데 실패했습니다. 백엔드 서버가 실행 중인지 확인해주세요.');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []); // 빈 배열 = 컴포넌트 마운트 시 1회만 실행

  // ============================================
  // 공고기관별 통계
  // ============================================
  const agencyStats = useMemo(() => {
    const statsMap = {};
    projects.forEach(project => {
      if (statsMap[project.organization]) {
        statsMap[project.organization]++;
      } else {
        statsMap[project.organization] = 1;
      }
    });
    return Object.entries(statsMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [projects]);

  // ============================================
  // 필터링 및 정렬
  // ============================================
  const filteredProjects = useMemo(() => {
    let filtered = projects;
    
    // 기관 필터
    if (selectedAgency && selectedAgency.length > 0) {
      filtered = filtered.filter(p => selectedAgency.includes(p.organization));
    }
    
    // 현황 필터
    if (selectedStatus) {
      filtered = filtered.filter(p => p.status === selectedStatus);
    }
    
    // 검색어 필터
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 정렬
    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        let aVal = a[sortField];
        let bVal = b[sortField];
        
        if (sortField === 'startDate' || sortField === 'endDate') {
          aVal = new Date(a[sortField === 'startDate' ? 'start_date' : 'end_date']);
          bVal = new Date(b[sortField === 'startDate' ? 'start_date' : 'end_date']);
        }
        
        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    return filtered;
  }, [projects, selectedAgency, selectedStatus, searchTerm, sortField, sortDirection]);

  // ============================================
  // 페이지네이션
  // ============================================
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProjects.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProjects, currentPage]);

  // ============================================
  // 이벤트 핸들러
  // ============================================
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp size={16} /> : <ChevronDown size={16} />;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case '접수중':
        return 'bg-green-100 text-green-800';
      case '접수예정':
        return 'bg-yellow-100 text-yellow-800';
      case '마감':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // ============================================
  // 로딩 및 에러 상태 처리
  // ============================================
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#4169E1] mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">데이터 로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow-lg max-w-md">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">오류 발생</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-[#4169E1] text-white rounded-lg hover:bg-[#3558C4] transition"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // 메인 렌더링
  // ============================================
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#4169E1] to-[#5B7FFF] rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">N</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#4169E1] to-[#5B7FFF] bg-clip-text text-transparent">
                공고 검색
              </h1>
              <p className="text-xs text-gray-500">NTIS 공고 통합 검색</p>
            </div>
          </div>
          
          {/* 통계 표시 */}
          {stats && (
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-[#4169E1]">{stats.total}</div>
                <div className="text-xs text-gray-500">전체</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.접수중}</div>
                <div className="text-xs text-gray-500">접수중</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{stats.접수예정}</div>
                <div className="text-xs text-gray-500">접수예정</div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100">
          <form onSubmit={(e) => e.preventDefault()}>
            <div className="space-y-6">
              {/* 현황 선택 */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">현황</label>
                <div className="flex flex-wrap gap-3">
                  {['', '접수중', '접수예정'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setSelectedStatus(status)}
                      className={`px-6 py-2.5 rounded-lg font-medium transition shadow-sm ${
                        selectedStatus === status
                          ? 'bg-gradient-to-r from-[#4169E1] to-[#5B7FFF] text-white shadow-lg'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {status || '전체'}
                    </button>
                  ))}
                </div>
              </div>

              {/* 검색어 */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">공고명 검색</label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="검색어를 입력하세요"
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl 
                             focus:border-[#4169E1] focus:outline-none focus:ring-0 
                             focus:shadow-[0_0_15px_rgba(65,105,225,0.3)]
                             text-gray-900 bg-white"
                  />
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Agency Statistics Cards */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">공고기관별 통계</h3>
            {selectedAgency.length > 0 && (
              <button
                onClick={() => setSelectedAgency([])}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition"
              >
                전체보기
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {agencyStats.map((stat) => (
              <button
                key={stat.name}
                onClick={() => {
                  if (selectedAgency.includes(stat.name)) {
                    setSelectedAgency(selectedAgency.filter(a => a !== stat.name));
                  } else {
                    setSelectedAgency([...selectedAgency, stat.name]);
                  }
                }}
                className={`p-4 rounded-xl border-2 transition-all transform hover:scale-105 ${
                  selectedAgency.includes(stat.name)
                    ? 'bg-gradient-to-br from-[#4A5CFF] to-[#3A47D5] text-white border-[#4169E1] shadow-lg'
                    : 'bg-white text-gray-800 border-gray-200 hover:border-[#4169E1] hover:shadow-md'
                }`}
              >
                <div className="text-2xl font-bold mb-1">{stat.count}</div>
                <div className="text-xs font-medium opacity-90 line-clamp-2">{stat.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-600">
            검색된 정보: <span className="font-bold text-[#4169E1]">{filteredProjects.length} 건</span>
            {selectedAgency.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedAgency.map(agency => (
                  <span
                    key={agency}
                    className="inline-flex items-center px-3 py-1 bg-blue-100 text-[#4169E1] rounded-full text-xs font-semibold"
                  >
                    {agency}
                    <button
                      onClick={() => setSelectedAgency(selectedAgency.filter(a => a !== agency))}
                      className="ml-2 text-[#4169E1] hover:text-red-600"
                    >
                      ✕  
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Results Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-10">
                    <input type="checkbox" className="rounded" />
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-10">NO</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-70">공고명</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-44">공고기관</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-25">현황</th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">
                    <button 
                      onClick={() => handleSort('startDate')}
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full"
                    >
                      접수일
                      <SortIcon field="startDate" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">
                    <button 
                      onClick={() => handleSort('endDate')}
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full"
                    >
                      마감일
                      <SortIcon field="endDate" />
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">D-DAY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedProjects.map((project, index) => (
                  <tr key={project.id} className="hover:bg-blue-50/50 transition">
                    <td className="px-3 py-3">
                      <input type="checkbox" className="rounded" />
                    </td>
                    <td className="px-3 py-3 text-center text-sm font-medium text-gray-900">
                      {filteredProjects.length - (currentPage - 1) * itemsPerPage - index}
                    </td>
                    <td className="px-3 py-3">
                      {project.ancm_id ? (
                        // ancm_id가 있으면 클릭 가능한 링크
                        <a 
                          href={project.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-center text-sm text-gray-900 leading-relaxed hover:text-[#4169E1] hover:underline cursor-pointer"
                        >
                          {project.title}
                        </a>
                      ) : (
                        // ancm_id가 없으면 그냥 텍스트 (클릭 안 됨)
                        <div className="text-center text-sm text-gray-500 leading-relaxed">
                          {project.title}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={() => {
                          if (selectedAgency.includes(project.organization)) {
                            setSelectedAgency(selectedAgency.filter(a => a !== project.organization));
                          } else {
                            setSelectedAgency([...selectedAgency, project.organization]);
                          }
                        }}
                        className="text-[13px] text-[#4169E1] hover:text-[#3558C4] hover:underline font-medium"
                      >
                        {project.organization}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-block px-2 py-1 text-[11px] font-medium text-black rounded-full w-[65px] justify-center ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-[12px] text-gray-600">
                      {project.start_date}
                    </td>
                    <td className="px-3 py-3 text-center text-[12px] text-gray-600">
                      {project.end_date}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex px-2 py-1 text-xs font-bold text-red-700 bg-red-100 rounded">
                        {project.dday}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="mt-8 flex items-center justify-center space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft size={20} />
          </button>
          
          {[...Array(Math.min(10, totalPages))].map((_, i) => {
            const pageNum = i + 1;
            return (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  currentPage === pageNum
                    ? 'bg-gradient-to-r from-[#4169E1] to-[#5B7FFF] text-white shadow-lg'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
          
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ChevronRight size={20} />
          </button>
          
          <button 
            onClick={() => setCurrentPage(totalPages)}
            className="ml-4 px-6 py-2 bg-gradient-to-r from-gray-700 to-gray-800 text-white rounded-lg font-medium hover:from-gray-800 hover:to-gray-900 transition shadow-lg"
          >
            맨뒤
          </button>
        </div>

        {/* Results Footer */}
        <div className="mt-6 text-center text-sm text-gray-600">
          검색된 정보: <span className="font-bold text-[#4169E1]">{filteredProjects.length} 건</span>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20">
        <div className="bg-[#EEEEEE] py-5">
          <div className="max-w-7xl mx-auto px-6 flex justify-center items-center">
            <p className="text-xs text-medium text-black">
              © 2025 IPFORCE. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ResearchProjectsPage;

