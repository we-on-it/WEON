// ⚠️ 디미버스 시연용 더미 데이터입니다. 자료실 테이블이 Supabase에 생기면 타입은 그대로 옮기고 데이터는 교체합니다.
import { MOCK_NOW } from '../../mocks/db';
import { getTeamMembers } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
import feedbackPdfUrl from '../TeamNotice/files/midterm-feedback.pdf?url';

/** 추천 양식 (WEON이 기본으로 주는 양식) */
export type RecommendedTemplate = {
  id: ID;
  name: string;
  description: string;
  /** 받을 수 있는 형식. 뱃지로 보여요 */
  formats: ('docx' | 'pdf')[];
};

/** 팀이 가져다 쓰는 중인 양식 */
export type TeamTemplate = {
  id: ID;
  name: string;
  /** 원본 양식 이름 (예: WEON 회의록 양식) */
  source: string;
  addedBy: ID;
  addedAt: string;
};

/** 자료실 파일 */
export type LibraryFile = {
  id: ID;
  name: string;
  /** 바이트 */
  size: number;
  uploadedBy: ID;
  /** 마지막 수정 시각 (ISO 8601, KST) */
  updatedAt: string;
  /** 다운로드 주소. 없으면 카드를 눌러도 onOpenFile만 불려요 */
  url?: string;
};

export type LibraryMember = { id: ID; name: string; avatarUrl: string | null };

export const LIBRARY_TEAM_ID = 't1';

export const demoLibraryMembers: LibraryMember[] = getTeamMembers(LIBRARY_TEAM_ID).map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));

const [leader, m1, m2, m3] = getTeamMembers(LIBRARY_TEAM_ID)
  .sort((a, b) => (a.role === b.role ? 0 : a.role === 'leader' ? -1 : 1))
  .map((m) => m.id);

export const demoLibraryNow = MOCK_NOW;

export const demoRecommendedTemplates: RecommendedTemplate[] = [
  { id: 'r1', name: '주간 회의록', description: '안건, 결정 사항, 다음 할 일에 대해 쓸 수 있어요', formats: ['docx', 'pdf'] },
  { id: 'r2', name: '자료 조사 보고서', description: '조사 목적, 출처, 핵심 내용을 정리할 수 있어요', formats: ['docx', 'pdf'] },
  { id: 'r3', name: '중간 보고서', description: '진행 상황, 문제점, 다음 계획을 정리할 수 있어요', formats: ['docx', 'pdf'] },
];

export const demoTeamTemplates: TeamTemplate[] = [
  { id: 'tt1', name: '주간 회의록', source: 'WEON 회의록 양식', addedBy: leader, addedAt: '2026-11-04T10:00:00+09:00' },
  { id: 'tt2', name: '자료 조사 보고서', source: 'WEON 보고서 양식', addedBy: leader, addedAt: '2026-11-06T14:30:00+09:00' },
];

const MB = 1024 * 1024;
export const demoLibraryFiles: LibraryFile[] = [
  { id: 'lf1', name: '최종 발표자료.pptx', size: 12.8 * MB, uploadedBy: m1, updatedAt: '2026-11-09T18:20:00+09:00' },
  { id: 'lf2', name: '11월 2주차 주간 회의록.docx', size: 0.4 * MB, uploadedBy: leader, updatedAt: '2026-11-10T21:40:00+09:00' },
  { id: 'lf3', name: '중간발표_피드백정리.pdf', size: 100274, url: feedbackPdfUrl, uploadedBy: leader, updatedAt: '2026-11-10T22:02:00+09:00' },
  { id: 'lf4', name: '사용자 인터뷰 결과.docx', size: 1.1 * MB, uploadedBy: m2, updatedAt: '2026-11-07T13:05:00+09:00' },
  { id: 'lf5', name: '메인 화면 와이어프레임.png', size: 3.6 * MB, uploadedBy: m1, updatedAt: '2026-11-05T16:45:00+09:00' },
  { id: 'lf6', name: '경쟁 서비스 분석.xlsx', size: 0.8 * MB, uploadedBy: m3, updatedAt: '2026-11-03T11:10:00+09:00' },
  { id: 'lf7', name: '자료 조사 보고서.docx', size: 2.2 * MB, uploadedBy: m2, updatedAt: '2026-11-02T20:30:00+09:00' },
  { id: 'lf8', name: '프로젝트 기획서.pdf', size: 5.1 * MB, uploadedBy: leader, updatedAt: '2026-10-28T09:15:00+09:00' },
];
