import { getCurrentUser, getMyTeams, getTeamEvents, getTeamTasks, getUser, MOCK_NOW } from '../../mocks/queries';
import type { Task } from '../../mocks/types';
import type { ProjectColor } from '../../components/Sidebar/Sidebar';

export type BoardTask = Pick<Task, 'id' | 'title' | 'status'> & {
  /** 저장된 태스크는 마감일이 꼭 있지만, 새로 만드는 중인 빈 태스크는 아직 null이에요 */
  dueAt: string | null;
  siren?: boolean;
  recentReport?: string;
  assignee: string;
  progress: number;
  comments: number;
  files: number;
};

export type ProjectEvent = {
  title: string;
  startAt: string;
  endAt?: string | null;
  allDay?: boolean;
  kind?: 'milestone' | 'event';
  color?: ProjectColor;
};

export type ProjectActivity = {
  id: string;
  kind: '태스크 추가' | '태스크 수정' | '상태 변경' | '일정 추가' | '마일스톤 추가' | '역할 변경 수락' | '문서 등록';
  title: string;
  author: string;
  time: number;
  detail?: string;
};

export type ProjectTemplate = { name: string; url: string; filename: string };
export type Project = {
  id: string;
  name: string;
  color: ProjectColor;
  description: string;
  tasks: BoardTask[];
  history?: ProjectActivity[];
  schedule: ProjectEvent[];
  notice?: string;
  rules: string[];
  templates: ProjectTemplate[];
  milestone?: { title: string; steps: string[]; current: number };
};

function template(name: string, sections: string[]): ProjectTemplate {
  const markdown = ['# ' + name, ...sections.map((section) => '## ' + section)].join('\n\n');
  return { name, filename: name + '.md', url: 'data:text/markdown;charset=utf-8,' + encodeURIComponent(markdown) };
}

const miduSettings = {
  notice: '11/30 중간 발표 이후 피드백 정리한 거 꼭 확인해주세요',
  rules: ['회의 1시간 이상 지각 금지', '태스크에 피드백 달기', '마감기한 및 진행상황은 24시간 내로 공유'],
  templates: [
    template('최종 발표 자료', ['프로젝트 개요', '최종 결과', '회고']),
    template('자료조사 보고 자료양식', ['조사 주제', '조사 결과', '출처']),
    template('중간 보고서 양식', ['진행 현황', '피드백', '다음 단계']),
  ],
  milestone: { title: '앱 프로토타입 + 발표자료 20p', steps: ['리서치', '와이어프레임', '프로토타입', '발표준비'], current: 1 },
};

// MIDU 데모의 활동은 페이지와 Storybook에서 같은 시안을 사용합니다.
export function miduHistory(today: string): ProjectActivity[] {
  const time = Date.parse(today + 'T08:50:00+09:00');
  const status = {
    kind: '상태 변경', author: '김민지', title: '전시용 썸네일 제작하기', detail: '시작 전 → 진행 중',
  } as const;
  return [
    { ...status, id: 'thumbnail-start', time },
    { id: 'role-accepted', kind: '역할 변경 수락', author: '김민지', title: '이지은 역할 변경', detail: '개발 → 디자인', time },
    { id: 'interview-document', kind: '문서 등록', author: '김민지', title: '사용자 인터뷰 정리.docx', detail: '사용자 리서치 · 첨부파일 1개 추가', time: time - 86400000 },
    { ...status, id: 'poster-start', title: '전시 포스터 제작하기', time: time - 172800000 },
    { ...status, id: 'interview-complete', title: '인터뷰 질문지 작성하기', detail: '진행 중 → 완료', time: time - 172860000 },
  ];
}

export function getHomeProjects(): Project[] {
  return getMyTeams().map((team) => ({
    // 프로젝트 색은 DB의 팀 accent를 그대로 써요 (나의 태스크 사이드바와 같은 색)
    id: team.id, name: team.name, description: team.description, color: team.accent,
    rules: [], templates: [],
    ...(team.name === 'MIDU' ? miduSettings : {}),
    schedule: [
      ...(team.name === 'MIDU' ? [
        { title: '리서치 · 사용자 인터뷰', kind: 'milestone' as const, startAt: '2026-11-04', endAt: '2026-11-11', color: 'pink' as const },
        { title: '문제정의', kind: 'milestone' as const, startAt: '2026-11-12', endAt: '2026-11-17', color: 'orange' as const },
      ] : []),
      ...getTeamEvents(team.id),
    ],
    history: [
      ...(team.slug === 'midu' ? miduHistory(demoToday) : []),
      ...getTeamTasks(team.id).map<ProjectActivity>(task => ({
        id: 'created-' + task.id, kind: '태스크 추가', title: task.title,
        author: getUser(task.createdBy)?.name ?? '팀원', time: Date.parse(task.createdAt),
      })),
    ],
    tasks: getTeamTasks(team.id).map((task) => ({
      ...task, assignee: getUser(task.assigneeId)?.name ?? '',
      comments: 0, files: 0,
    })),
  }));
}

export const homeUser = getCurrentUser();
export const demoToday = MOCK_NOW.slice(0, 10);

/** WEON 데모의 마감 시각은 KST로 저장됩니다. */
export function deadline(dueAt: string | null, today: string) {
  if (!dueAt) return { days: null, date: '미정' } as const;
  return {
    days: Math.round((Date.parse(dueAt.slice(0, 10)) - Date.parse(today)) / 86_400_000),
    date: dueAt.slice(5, 10).replace('-', '/') + ' ' + dueAt.slice(11, 16),
  } as const;
}
