'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { getStats, calculateDday } from './lib/api';

const ResearchProjectsPage = () => {
 
  const [tempSearchTerm, setTempSearchTerm] = useState('');
  const [tempSelectedAgency, setTempSelectedAgency] = useState('');
  const [tempSelectedStatus, setTempSelectedStatus] = useState('전체');
  const [tempStartDate, setTempStartDate] = useState('');
  const [tempEndDate, setTempEndDate] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAgency, setSelectedAgency] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('전체');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');

  const [projects, setProjects] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // ✅ 지원금 편집 상태
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [budgetValue, setBudgetValue] = useState('');
  const [budgetError, setBudgetError] = useState('');

  // ============================================
  // 초기 로딩: 통계용 전체 데이터
  // ============================================
  useEffect(() => {
    async function loadAllData() {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch(
          'http://localhost:8000/api/announcements?page=1&page_size=1000'
        );
        
        if (!response.ok) throw new Error(`API 오류: ${response.status}`);
        
        const data = await response.json();
        
        const projectsWithDday = data.items.map((project) => ({
          ...project,
          id: project.id,
          dday: calculateDday(project.end_date)
        }));
        
        setAllProjects(projectsWithDday);
        
        const statsData = await getStats();
        setStats(statsData);
        
      } catch (err) {
        console.error('데이터 로딩 실패:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    
    loadAllData();
  }, []);

  // ============================================
  // 페이지/필터 변경 시: 해당 페이지 데이터만 로드
  // ============================================
  useEffect(() => {
    async function loadPageData() {
      try {
        setLoading(true);
        
        const params = new URLSearchParams({
          page: currentPage,
          page_size: 20,
          sort_field: sortField || '',
          sort_order: sortDirection
        });
        
        if (searchTerm) {
          params.append('keyword', searchTerm);
        }
        
        if (selectedAgency.length > 0) {
          params.append('organization', selectedAgency.join(','));
        }
        
        if (selectedStatus && selectedStatus !== '전체') {
          params.append('status', selectedStatus);
        }
        if (startDate) {
          params.append('start_date', startDate);
        }
        if (endDate) {
          params.append('end_date', endDate);
        }
        
        const response = await fetch(
          `http://localhost:8000/api/announcements?${params.toString()}`
        );
        
        if (!response.ok) throw new Error(`API 오류: ${response.status}`);
        
        const data = await response.json();
        
        const projectsWithDday = data.items.map((project) => ({
          ...project,
          id: project.id,
          dday: calculateDday(project.end_date)
        }));
        
        setProjects(projectsWithDday);
        setTotalCount(data.total);
        setTotalPages(data.total_pages);
        
      } catch (err) {
        console.error('페이지 로딩 실패:', err);
      } finally {
        setLoading(false);
      }
    }
    
    if (allProjects.length > 0) {
      loadPageData();
    }
  }, [currentPage, searchTerm, selectedAgency, selectedStatus, startDate, endDate, allProjects.length, sortField, sortDirection]);

  // ============================================
  // 검색 버튼 
  // ============================================
  const handleSearch = () => {
    setSearchTerm(tempSearchTerm);
    setSelectedAgency(tempSelectedAgency ? [tempSelectedAgency] : []);
    setSelectedStatus(tempSelectedStatus);
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
    setCurrentPage(1);
  };

  // ============================================
  // 기관 토글 함수 
  // ============================================
  const toggleAgency = (agencyName) => {
    setSelectedAgency(prev => 
      prev.includes(agencyName)
        ? prev.filter(a => a !== agencyName)
        : [...prev, agencyName]
    );
    setCurrentPage(1);
  };

  // ============================================
  // ✅ 지원금 편집 함수들
  // ============================================
  const handleBudgetClick = (project) => {
    setEditingBudgetId(project.id);
    setBudgetValue(project.budget || '');
    setBudgetError('');
  };

  const validateBudget = (value) => {
    if (!value.trim()) {
      return { valid: true, message: '' };
    }

    const pattern = /^\d+([~-]\d+)?$/;
    if (!pattern.test(value)) {
      return { valid: false, message: '숫자 또는 "숫자-숫자" 형식만 가능' };
    }

    if (value.includes('-') || value.includes('~')) {
      const separator = value.includes('~') ? '~' : '-';
      const [start, end] = value.split(separator).map(Number);
      if (start >= end) {
        return { valid: false, message: '시작 값이 종료 값보다 작아야 함' };
      }
    }

    return { valid: true, message: '' };
  };

  const handleBudgetChange = (e) => {
    const value = e.target.value;
    
    if (value && !/^[\d~-]*$/.test(value)) {
      return;
    }

    setBudgetValue(value);
    
    const validation = validateBudget(value);
    setBudgetError(validation.valid ? '' : validation.message);
  };

  const saveBudget = async (projectId) => {
    const validation = validateBudget(budgetValue);
    
    if (!validation.valid) {
      setBudgetError(validation.message);
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:8000/api/announcements/${projectId}/budget`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ budget: budgetValue.trim() }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        const errorMsg = errorData.detail?.[0]?.msg || errorData.detail || '저장 실패';
        throw new Error(errorMsg);
      }

      setProjects(prev =>
        prev.map(p => p.id === projectId ? { ...p, budget: budgetValue.trim() } : p)
      );

      setEditingBudgetId(null);
      setBudgetValue('');
      setBudgetError('');

    } catch (error) {
      console.error('지원금 저장 실패:', error);
      setBudgetError(typeof error === 'string' ? error : error.message || '저장 실패');
    }
  };

  const cancelBudgetEdit = () => {
    setEditingBudgetId(null);
    setBudgetValue('');
    setBudgetError('');
  };

  const handleBudgetKeyDown = (e, projectId) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveBudget(projectId);
    } else if (e.key === 'Escape') {
      cancelBudgetEdit();
    }
  };

  // ============================================
  // 공고기관 바로가기 (상위 10개) - 전체 데이터 기준
  // ============================================
  const agencyStatsTop10 = useMemo(() => {
    const statsMap = {};
    allProjects.forEach(project => {
      if (statsMap[project.organization]) {
        statsMap[project.organization]++;
      } else {
        statsMap[project.organization] = 1;
      }
    });
    return Object.entries(statsMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [allProjects]);

  // 공고기관 드롭다운 - 전체 데이터 기준
  const allAgencies = useMemo(() => {
    const statsMap = {};
    allProjects.forEach(project => {
      if (statsMap[project.organization]) {
        statsMap[project.organization]++;
      } else {
        statsMap[project.organization] = 1;
      }
    });
    return Object.entries(statsMap)
      .map(([name, count]) => ({ name, count }) )
      .sort((a, b) => b.count - a.count);
  }, [allProjects]);

  // ============================================
  // 현황 sort
  // ============================================
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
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
  if (loading && allProjects.length === 0) {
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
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
          <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }}>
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
                    value={tempSearchTerm}
                    onChange={(e) => setTempSearchTerm(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                               hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 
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
                    value={tempSelectedAgency}
                    onChange={(e) => setTempSelectedAgency(e.target.value)}
                    className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                               hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                               bg-white ${tempSelectedAgency === '' ? 'text-gray-400' : 'text-gray-900'}`}
                  >
                    <option value="">전체</option>
                    {allAgencies.map((stat) => (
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
                        name="tempStatus"
                        value="전체"
                        checked={tempSelectedStatus === '전체'}
                        onChange={(e) => setTempSelectedStatus(e.target.value)}
                        className="w-4 h-4 text-[#5B7FFF] focus:ring-[#5B7FFF]"
                      />
                      <span className="ml-2 text-gray-900 text-sm">전체</span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="tempStatus"
                        value="접수중"
                        checked={tempSelectedStatus === '접수중'}
                        onChange={(e) => setTempSelectedStatus(e.target.value)}
                        className="w-4 h-4 text-[#5B7FFF] focus:ring-[#5B7FFF]"
                      />
                      <span className="ml-2 text-gray-900 text-sm">접수중</span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="tempStatus"
                        value="접수예정"
                        checked={tempSelectedStatus === '접수예정'}
                        onChange={(e) => setTempSelectedStatus(e.target.value)}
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
                      value={tempStartDate}
                      onChange={(e) => setTempStartDate(e.target.value)}
                      className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                                 hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 
                                 focus:shadow-[0_0_15px_rgba(65,105,225,0.3)] text-gray-400 bg-white"
                    />
                    <span className="text-gray-700 text-sm">~</span>
                    <input
                      type="date"
                      value={tempEndDate}
                      onChange={(e) => setTempEndDate(e.target.value)}
                      className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                                 hover:border-[#5B7FFF] focus:border-[#5B7FFF] focus:ring-0 
                                 focus:shadow-[0_0_15px_rgba(65,105,225,0.3)] text-gray-400 bg-white"
                    />
                  </div>
                </div>

                {/* 검색 버튼 */}
                <div className="flex items-end">
                  <button
                    type="submit"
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

        {/* 공고기관별 통계 박스 */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">공고기관 바로가기</h3>
            {selectedAgency.length > 0 && (
              <button
                onClick={() => setSelectedAgency([])}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition"
              >
                전체보기
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-10 gap-3">
            {agencyStatsTop10.map((stat) => (
              <div key={stat.name} className="flex flex-col items-center">
                <button
                  onClick={() => toggleAgency(stat.name)}
                  className={`w-full p-3 rounded-lg border-2 transition-all transform hover:scale-105 ${
                    selectedAgency.includes(stat.name)
                      ? 'bg-gradient-to-br from-[#4A5CFF] to-[#3A47D5] text-white border-[#4169E1] shadow-lg'
                      : 'bg-[#F0F7FF] text-gray-800 border-none hover:border-[#4169E1] hover:shadow-md'
                  }`}
                >
                  <div className="text-[10px] font-medium line-clamp-2 h-8">{stat.name}</div>
                </button>
                <div className="text-[11px] text-gray-500 mt-1">({stat.count})</div>
              </div>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-600">
            검색된 정보: <span className="font-bold text-[#4169E1]">{totalCount} 건</span>
            {selectedAgency.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedAgency.map(agency => (
                  <span
                    key={agency}
                    className="inline-flex items-center px-3 py-1 bg-blue-100 text-[#4169E1] rounded-full text-xs font-semibold"
                  >
                    {agency}
                    <button
                      onClick={() => toggleAgency(agency)}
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
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-3">NO</th>
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-65">공고명</th>
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-40">공고기관</th>
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">현황</th>
                  <th className="px-2 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">
                    <button 
                      onClick={() => handleSort('start_date')}
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full gap-1"
                    >
                      접수일
                    <span className="text-gray-400 text-[13px] font-black">
                      {sortField === "start_date" ? (sortDirection === 'asc' ? '▲' : '▼' ) : '↕'} </span>
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-20">
                    <button 
                      onClick={() => handleSort('end_date')}
                      className="hover:text-[#4169E1] transition flex items-center justify-center w-full gap-1"
                    >
                      마감일
                    <span className="text-gray-400 text-[13px] font-black" >
                      {sortField === "end_date" ? (sortDirection === 'asc' ? '▲' : '▼' ) : '↕'} </span>
                    </button>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-24">과제별 지원금
                    <br /><span className="text-[10px] font-bold lowercase"> (단위: 억)</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {projects.map((project, index) => (
                  <tr key={project.id} className="hover:bg-blue-50/50 transition">
                    <td className="px-3 py-3 text-center text-sm font-medium text-gray-900">
                      {totalCount - (currentPage - 1) * 20 - index}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {project.URL ? (
                        <a 
                          href={project.URL} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-gray-900 leading-relaxed hover:text-[#4169E1] hover:underline cursor-pointer"
                        >
                          {project.title}
                        </a>
                      ) : (
                        <div className="text-sm text-gray-500 leading-relaxed">
                          {project.title}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={() => toggleAgency(project.organization)}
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
                    <td className="px-3 py-3 text-center">
                      <div className="text-[12px] text-gray-600">{project.end_date}</div>
                      <div className="text-[11px] font-bold text-red-600 mt-1">{project.dday}</div>
                    </td>
                    <td className="px-3 py-3 text-center"
                      onMouseEnter={() => handleBudgetClick(project)}
                      onMouseLeave={() => {
                        if (editingBudgetId === project.id && !budgetValue) {
                          cancelBudgetEdit();
                        }
                      }}
                    >
                      {editingBudgetId === project.id ? (
                        <div className="flex flex-col items-center gap-1">
                          <input
                            type="text"
                            value={budgetValue}
                            onChange={handleBudgetChange}
                            onKeyDown={(e) => handleBudgetKeyDown(e, project.id)}
                            placeholder="예:35 또는 30-40"
                            autoFocus
                            className={`w-25 px-0.5 py-0.5 text-[12px] text-gray-900 placeholder-gray-400 border-2 rounded ${
                              budgetError
                                ? 'border-red-500 focus:border-red-500'
                                : 'border-blue-500 focus:border-blue-600'
                            } outline-none bg-white`}
                          />
                          {budgetError && (
                            <span className="text-[10px] text-red-600">{budgetError}</span>
                          )}
                          <div className="flex gap-1 mt-1">
                            <button
                              onClick={() => saveBudget(project.id)}
                              disabled={!!budgetError}
                              className="px-1.5 py-0.5 text-[9px] bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                            >
                              저장
                            </button>
                            <button
                              onClick={cancelBudgetEdit}
                              className="px-1.5 py-0.5 text-[9px] bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                            >
                              취소
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[12px] text-gray-700 font-medium hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded transition">
                          {project.budget || '-'}
                        </div> )}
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
          검색된 정보: <span className="font-bold text-[#4169E1]">{totalCount} 건</span>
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
