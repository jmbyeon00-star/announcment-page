'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { getAnnouncements, getStats, calculateDday } from './lib/api';

const ResearchProjectsPage = () => {
 
  const [searchTerm, setSearchTerm] = useState('');
  const [agencySearchTerm, setAgencySearchTerm] = useState('');
  const [selectedAgency, setSelectedAgency] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('전체');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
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
          id: project.ancm_id || `temp_${index}`,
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
  }, []);

  // ============================================
  // 공고기관별 통계 (전체 공고기관)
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
      .sort((a, b) => b.count - a.count);
  }, [projects]);

  // 검색어로 필터링된 공고기관 목록
  const filteredAgencies = useMemo(() => {
    if (!agencySearchTerm) return agencyStats;
    return agencyStats.filter(stat => 
      stat.name.toLowerCase().includes(agencySearchTerm.toLowerCase())
    );
  }, [agencyStats, agencySearchTerm]);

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
    if (selectedStatus && selectedStatus !== '전체') {
      filtered = filtered.filter(p => p.status === selectedStatus);
    }
    
    // 검색어 필터
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // 공고일 기간 필터
    if (startDate || endDate) {
      filtered = filtered.filter(p => {
        const projectDate = new Date(p.start_date);
        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;
        
        if (start && end) {
          return projectDate >= start && projectDate <= end;
        } else if (start) {
          return projectDate >= start;
        } else if (end) {
          return projectDate <= end;
        }
        return true;
      });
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
  }, [projects, selectedAgency, selectedStatus, searchTerm, sortField, sortDirection, startDate, endDate]);

  // ============================================
  // pg
  // ============================================
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProjects.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProjects, currentPage]);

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
  // 메인 
  // ============================================
  return (
    <div 
    className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50"
    >
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
       <div className="max-w-7xl mx-auto px-6 py-4">
         <div className="flex items-center justify-between">
           <div className="flex items-center space-x-3">
             <h1 className="text-2xl font-bold text-gray-900">
               IP<span className="text-[#4169E1]">FORCE</span>
             </h1>
           </div>
           <nav className="flex space-x-8 text-sm font-medium text-gray-600">
              <a href="#" className="text-[#4169E1] border-b-2 border-[#4169E1] pb-1">R&D Insight</a>
           </nav>
         </div>
       </div>
     </header>
 
     <div className="bg-gradient-to-r from-[#4169E1] to-[#5B7FFF] shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <nav className="flex space-x-6 text-sm font-medium text-white">
            <a href="#" className="hover:text-blue-100 transition">홈</a>
            <a href="#" className="bg-white/20 px-4 py-1 rounded-md">R&D 과제</a>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">국가 R&D 과제</h2>
        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] p-8 mb-8 border border-gray-100">
          <form onSubmit={(e) => e.preventDefault()}>
  <div className="space-y-6">
    {/* 공고명 검색 */}
    <div>
      <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
        <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>
        공고명
      </label>
      <div className="relative">
        <input
          type="text"
          placeholder="키워드를 입력해주세요."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                     hover:border-[#5B7FFF] 
                     focus:border-[#5B7FFF] 
                     focus:ring-0 
                     focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                     text-gray-900 bg-white"
        />
        <Search className="absolute right-3 top-3.5 text-gray-400" size={20} />
      </div>
    </div>

    {/* 공고기관명과 진행을 한 줄에 */}
    <div className="grid grid-cols-2 gap-6">
      {/* 공고기관명 */}
      <div>
        <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
          <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>공고기관명
        </label>
        <select
          value={selectedAgency.length > 0 ? selectedAgency[0] : ''}
          onChange={(e) => {
            if (e.target.value === '') {
              setSelectedAgency([]);
            } else {
              setSelectedAgency([e.target.value]);
            }
          }}
          className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                     hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                     bg-white ${selectedAgency.length === 0 ? 'text-gray-400' : 'text-gray-900'}`}
        >
          <option value="">전체</option>
          {agencyStats.map((stat) => (
            <option key={stat.name} value={stat.name} className="text-gray-900">
              {stat.name} ({stat.count})
            </option>
          ))}
        </select>
      </div>

      {/* 진행 */}
      <div>
        <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
          <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>진행
        </label>
        <div className="flex items-center gap-8 px-4 py-3 h-[52px]">
          <label className="flex items-center">
            <input
              type="radio"
              name="status"
              value="전체"
              checked={selectedStatus === '전체'}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-4 h-4 text-[#5B7FFF] focus:ring-[#5B7FFF]"
            />
            <span className="ml-2 text-gray-900 text-sm">전체</span>
          </label>

          <label className="flex items-center">
            <input
              type="radio"
              name="status"
              value="접수중"
              checked={selectedStatus === '접수중'}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-4 h-4 text-[#5B7FFF] focus:ring-[#5B7FFF]"
            />
            <span className="ml-2 text-gray-900 text-sm">접수중</span>
          </label>

          <label className="flex items-center">
            <input
              type="radio"
              name="status"
              value="접수예정"
              checked={selectedStatus === '접수예정'}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-4 h-4 text-[#5B7FFF] focus:ring-[#5B7FFF]"
            />
            <span className="ml-2 text-gray-700 text-sm">접수예정</span>
          </label>
        </div>
      </div>
    </div>

    {/* 공고일과 검색 버튼 */}
    <div className="grid grid-cols-2 gap-6">
      {/* 공고일 */}
      <div>
        <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
          <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>공고일
        </label>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                       hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 
                       focus:shadow-[0_0_15px_rgba(65,105,225,0.3)] text-gray-400 bg-white"
          />
          <span className="text-gray-700 text-sm">~</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                       hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 
                       focus:shadow-[0_0_15px_rgba(65,105,225,0.3)] text-gray-400 bg-white"
          />
        </div>
      </div>

      {/* 검색 버튼 */}
      <div className="flex items-end">
        <button
          type="button"
          onClick={() => setCurrentPage(1)}
          className="px-16 py-3 bg-gradient-to-r from-[#4169E1] to-[#5B7FFF] text-white 
                     font-semibold rounded-xl hover:shadow-lg transition-all transform hover:scale-105 h-[52px]"
        >
          검색
        </button>
      </div>
    </div>
  </div>
</form>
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
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full gap-1"
                    >
                      접수일
                    <span className="text-gray-400 text-[13px] font-black">
                      {sortField === "startDate" ? (sortDirection === 'asc' ? '▲' : '▼' ) : '↕'} </span>
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">
                    <button 
                      onClick={() => handleSort('endDate')}
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full gap-1"
                    >
                      마감일
                    <span className="text-gray-400 text-[13px] font-black" >
                      {sortField === "endDate" ? (sortDirection === 'asc' ? '▲' : '▼' ) : '↕'} </span>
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
                        <a 
                          href={project.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-center text-sm text-gray-900 leading-relaxed hover:text-[#4169E1] hover:underline cursor-pointer"
                        >
                          {project.title}
                        </a>
                      ) : (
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
<div className="mt-8 flex flex-col items-center space-y-4">
  
  <div className="flex items-center space-x-1">
    <button
        onClick={() => {
        const currentGroup = Math.floor((currentPage - 1) / 10);
        const newPage = Math.max(1, currentGroup * 10 -9);
        setCurrentPage(newPage);
      }}
      disabled={currentPage <= 10}
      className="p-2 text-gray-600 hover:text-[#4169E1] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      «
    </button>
    
    <button
      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
      disabled={currentPage === 1}
      className="p-2 text-gray-600 hover:text-[#4169E1] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ‹
    </button>

    {(() => {
      const startPage = Math.floor((currentPage - 1) / 10) * 10 + 1;
      const endPage = Math.min(startPage + 9, totalPages);

      const pages = [];
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      return pages.map((pageNum) => (
        <button
          key={pageNum}
          onClick={() => setCurrentPage(pageNum)}
          className={`min-w-[40px] h-[40px] flex items-center justify-center text-sm font-medium transition ${
            currentPage === pageNum
              ? 'bg-[#4169E1] text-white rounded-full'
              : 'text-gray-600 hover:text-[#4169E1]'
          }`}
        > 
        {pageNum}
        </button>
      ));
    })()}  
    <button
      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
      disabled={currentPage === totalPages}
      className="p-2 text-gray-600 hover:text-[#4169E1] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ›
    </button>

    <button
      onClick={() => {
        const nextGroupStart = Math.floor((currentPage - 1) / 10) * 10 + 11;
        setCurrentPage(Math.min(totalPages, nextGroupStart));
      }}
      disabled={Math.floor((currentPage - 1) / 10) * 10 + 11 > totalPages}
      className="p-2 text-gray-600 hover:text-[#4169E1] disabled:opacity-30 disabled:cursor-not-allowed"
    >
      »
    </button>
  </div>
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
