'use client';

import React, { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';

const ResearchProjectsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [agencySearchTerm, setAgencySearchTerm] = useState('');
  const [selectedAgency, setSelectedAgency] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const itemsPerPage = 20;

  // 샘플 데이터
  const projects = [
    {
      id: 125,
      title: '2025년도 헬시플레저형 웰니스케어산업 육성사업 참여 예비 신청 모집 공고(기업협력형 웰니스케어 인재양성기관 선정(3개소) 예정)',
      agency: '한국보건산업진흥원',
      status: '접수중',
      startDate: '2026-01-13',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 124,
      title: '2025년도 제품출시형 일자리 기술창업경진 대회 개최 지원사업 공고',
      agency: '한국산업기술진흥원',
      status: '접수예정',
      startDate: '2026-01-08',
      endDate: '2026-02-13',
      dday: 'D-23'
    },
    {
      id: 123,
      title: '2025년도 바이오헬스산업기술개발사업 신규 지원과제(상시) 공고 추가 안내(제5회 신청 접수)',
      agency: '한국산업기술평가관리원',
      status: '접수예정',
      startDate: '2026-01-09',
      endDate: '2026-02-13',
      dday: 'D-24'
    },
    {
      id: 122,
      title: '2025년도 탄소중립 및 제조업의 글로벌 경쟁력 강화(탄소중립기술)을 위한 신규과제 공고 추가 안내 글(7차)',
      agency: '한국산업기술평가관리원',
      status: '접수예정',
      startDate: '2026-01-09',
      endDate: '2026-02-19',
      dday: 'D-31'
    },
    {
      id: 121,
      title: '2025년도 핵심 원자력기술개발사업 신규과제 2단계 제출서류 공고',
      agency: '한국에너지기술평가원',
      status: '접수중',
      startDate: '2026-01-13',
      endDate: '2026-02-11',
      dday: 'D-23'
    },
    {
      id: 120,
      title: '2025년도 핵심 원자력기술개발사업 신규과제 2단계 제출서류 공고',
      agency: '한국에너지기술평가원',
      status: '접수중',
      startDate: '2026-01-13',
      endDate: '2026-02-11',
      dday: 'D-23'
    },
    {
      id: 119,
      title: '2025년도 핵심 원자력기술개발사업 신규과제 2단계 제출서류 공고',
      agency: '한국에너지기술평가원',
      status: '접수중',
      startDate: '2026-01-13',
      endDate: '2026-02-11',
      dday: 'D-23'
    },
    {
      id: 118,
      title: '2025년도 재난대응학 바이오헬스 거점 사업 공고',
      agency: '한국연구재단',
      status: '접수중',
      startDate: '2026-01-10',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 117,
      title: '2026년도 지역혁신 랩(리빙랩) 전시용 기술개발 시범사업 공고',
      agency: '한국산업기술평가관리원',
      status: '접수중',
      startDate: '2026-01-08',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 116,
      title: '2026년도 나노융합산업 나노랩(제조용) 기술개발 고도화사업 공고',
      agency: '한국산업기술평가관리원',
      status: '접수예정',
      startDate: '2026-01-09',
      endDate: '2026-02-19',
      dday: 'D-31'
    },
    {
      id: 115,
      title: '2025년도 문화체육관광 분야 기술개발(디지털헤리티지) 플랫폼고도화 공고',
      agency: '한국콘텐츠진흥원',
      status: '접수중',
      startDate: '2026-01-12',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 114,
      title: '2025년도 문화체육관광 분야 기술개발(디지털헤리티지) 플랫폼고도화 공고',
      agency: '한국콘텐츠진흥원',
      status: '접수중',
      startDate: '2026-01-12',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 113,
      title: '디지털 실감콘텐츠 수출지원 신규과제 공고',
      agency: '한국전파기반',
      status: '접수중',
      startDate: '2026-01-12',
      endDate: '2026-02-10',
      dday: 'D-22'
    },
    {
      id: 112,
      title: '(접수-수정본) 2025년도 원천기술확보 (농수축산업별) 조·재난대응 추가 공고(구두-제1차 합동평가위원회)',
      agency: '농촌진흥청농업과학기술원',
      status: '접수예정',
      startDate: '2026-01-20',
      endDate: '2026-02-26',
      dday: 'D-38'
    },
    {
      id: 111,
      title: '2025년도 차세대 디자인기술 개발 엔지니어링 센터구축 사업 모집 공고(구두-1차 디자인임원격려회)',
      agency: '한국산업기술평가관리원',
      status: '접수예정',
      startDate: '2026-01-08',
      endDate: '2026-02-19',
      dday: 'D-31'
    },
    {
      id: 110,
      title: '2025년도 헬스케어소재/광복지역실용화 기술개발 시범사업 공고',
      agency: '중소벤처기업부평가관리원',
      status: '접수중',
      startDate: '2026-01-08',
      endDate: '2026-02-11',
      dday: 'D-23'
    },
    {
      id: 109,
      title: '2025년도 재난 및 안전관리기술개발 신규과제 선정·계획(선정평가 진행중)',
      agency: '한국산업기술평가관리원',
      status: '접수중',
      startDate: '2026-01-09',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 108,
      title: '2025년도 서울형 시민참여형 창업지원 재난기술개발 사업 공고',
      agency: '한국산업기술평가관리원',
      status: '접수예정',
      startDate: '2026-01-08',
      endDate: '2026-02-19',
      dday: 'D-31'
    },
    {
      id: 107,
      title: '2025년도 문화체육관광 분야 기술개발(디지털헤리티지) 플랫폼고도화 공고',
      agency: '한국콘텐츠진흥원',
      status: '접수중',
      startDate: '2026-01-12',
      endDate: '2026-02-12',
      dday: 'D-24'
    },
    {
      id: 106,
      title: '2025년도 문화체육관광 분야 기술개발(디지털헤리티지) 플랫폼고도화 공고',
      agency: '한국콘텐츠진흥원',
      status: '접수중',
      startDate: '2026-01-12',
      endDate: '2026-02-12',
      dday: 'D-24'
    }
  ];

  // 공고기관별 통계 계산
  const agencyStats = useMemo(() => {
    const stats = {};
    projects.forEach(project => {
      if (stats[project.agency]) {
        stats[project.agency]++;
      } else {
        stats[project.agency] = 1;
      }
    });
    return Object.entries(stats)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [projects]);

  // 필터링 및 정렬된 프로젝트
  const filteredProjects = useMemo(() => {
  let filtered = projects;
  
  if (selectedAgency && selectedAgency.length > 0) {
    filtered = filtered.filter(p => selectedAgency.includes(p.agency));
  }
  
  if (selectedStatus) {
    filtered = filtered.filter(p => p.status === selectedStatus);
  }
  
  if (searchTerm) {
    filtered = filtered.filter(p => 
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) 
    );
  }
  
  if (agencySearchTerm) {
    filtered = filtered.filter(p => 
      p.agency.toLowerCase().includes(agencySearchTerm.toLowerCase())
    );
  }
    // 정렬 추가
    if (sortField) {
      filtered = [...filtered].sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];
        
        if (sortDirection === 'asc') {
          return aValue > bValue ? 1 : -1;
        } else {
          return aValue < bValue ? 1 : -1;
        }
      });
    }
    
    return filtered;
  }, [selectedAgency, selectedStatus, searchTerm, agencySearchTerm, projects, sortField, sortDirection]);

  // 페이지네이션
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const paginatedProjects = filteredProjects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const getStatusColor = (status) => {
    switch(status) {
      case '접수중': return 'bg-cyan-500';
      case '접수예정': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) {
      return <span className="text-gray-400 ml-1">↕</span>;
    }
    return sortDirection === 'asc' ? 
      <ChevronUp size={16} className="inline ml-1" /> : 
      <ChevronDown size={16} className="inline ml-1" />;
  };

  return (
    <div 
      className="min-h-screen bg-gray-50"
      style={{ fontFamily: "'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-gray-900">
                <span className="text-[#1E56A0]">IP</span>-Force
              </h1>
            </div>
            <nav className="flex space-x-8 text-sm font-medium text-gray-600">
              <a href="#" className="hover:text-[#4169E1] transition">IP Insight</a>
              <a href="#" className="text-[#4169E1] border-b-2 border-[#4169E1] pb-1">R&D Insight</a>
              <a href="#" className="hover:text-[#4169E1] transition">고객센터</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Sub Navigation */}
      <div className="bg-gradient-to-r from-[#4A5CFF] to-[#3A47D5] shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <nav className="flex space-x-6 text-sm font-medium text-white">
            <a href="#" className="hover:text-blue-100 transition">홈</a>
            <a href="#" className="bg-white/20 px-4 py-1 rounded-md">국가 R&D 과제</a>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Page Title */}
        <h2 className="text-3xl font-bold text-gray-900 mb-8">국가 R&D 과제</h2>

      {/* Search Section */}
        
      <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] p-8 mb-8 border border-gray-100">
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="space-y-6">
            {/* 공고명 */}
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
                 
                            !text-gray-900 bg-white"
              />
              <Search className="absolute right-3 top-3.5 text-gray-400" size={20} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* 공고기관명 */}
            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
                <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>
                공고기관명
              </label>
              <input
                type="text"
                placeholder="공고기관명을 입력해주세요."
                value={agencySearchTerm}
                onChange={(e) => setAgencySearchTerm(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                            hover:border-[#5B7FFF] 
                            focus:border-[#5B7FFF] 
                            focus:ring-0 
                            focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                            !text-gray-900 bg-white"
              />
            </div>

            {/* 진행 */}
            <div>
              <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
                <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>
                진행
              </label>
              <select 
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                            hover:border-[#5B7FFF] 
                            focus:border-[#5B7FFF] 
                            focus:ring-0 
                            focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]      
                            !text-gray-900 bg-white"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                <option value="">전체</option>
                <option value="접수중">접수중</option>
                <option value="접수예정">접수예정</option>
              </select>
            </div>
          </div>

          {/* 공고일 */}
          <div>
            <label className="flex items-center text-sm font-semibold text-gray-700 mb-2">
              <span className="w-1 h-4 bg-[#5B7FFF] mr-2"></span>
              공고일
            </label>
            <div className="flex items-center space-x-3">
              <input
                type="date"
                defaultValue="2025-12-21"
                className="w-60 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                            hover:border-[#5B7FFF] 
                 
                            focus:border-[#5B7FFF] 
                            focus:ring-0 
                            focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                 
                            !text-gray-900 bg-white"
             />
             <span className="text-gray-500">~</span>
             <input
               type="date"
               defaultValue="2026-01-20"
              className="w-60 px-4 py-3 border-2 border-gray-200 rounded-xl outline-none transition-all duration-200
                            /* 1. 마우스를 올렸을 때: 테두리 색상이 바뀌며 가시적으로 강조됨 */
                            hover:border-[#5B7FFF] 
                 
                            /* 2. 클릭했을 때: 선 굵기는 유지하고 은은한 파란색 그라데이션 광채 추가 */
                            focus:border-[#5B7FFF] 
                            focus:ring-0 
                            focus:shadow-[0_0_15px_rgba(91,127,255,0.3)]
                 
                            !text-gray-900 bg-white"
             />
           </div>
          </div>

          <div className="flex justify-center space-x-4">
            <button className="px-8 py-3 bg-[#4A5CFF] text-white rounded-lg font-medium hover:bg-[#3A47D5] transition shadow-md">
              검색
            </button>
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
          </div>a
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {agencyStats.map((stat, index) => (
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
                      {project.id}
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-center text-sm text-gray-900 leading-relaxed">
                        {project.title}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        onClick={() => {
                          if (selectedAgency.includes(project.agency)) {
                            setSelectedAgency(selectedAgency.filter(a => a !== project.agency));
                          } else {
                            setSelectedAgency([...selectedAgency, project.agency]);
                          }
                        }}
                        className="text-[13px] text-[#4169E1] hover:text-[#3558C4] hover:underline font-medium"
                      >
                        {project.agency}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-block px-2 py-1 text-[11px] font-medium text-black rounded-full w-[65px] justify-center ${getStatusColor(project.status)}`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-[12px] text-gray-600">
                      {project.startDate}
                    </td>
                    <td className="px-3 py-3 text-center text-[12px] text-gray-600">
                      {project.endDate}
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
          
          <button className="ml-4 px-6 py-2 bg-gradient-to-r from-gray-700 to-gray-800 text-white rounded-lg font-medium hover:from-gray-800 hover:to-gray-900 transition shadow-lg">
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
        <div className="bg-[#EEEEEE] py-5 ">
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
