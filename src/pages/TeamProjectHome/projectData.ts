import { libraryFiles, type LibraryFile } from './libraryData';
import { getCurrentUser, getMilestone, getMyMilestones, getMyTeams, getTeamActivities, getTeamEvents, getTeamMembers, getTeamTasks, getUser, MOCK_NOW } from '../../mocks/queries';
import type { ActivityKind, Milestone, Task, User } from '../../mocks/types';

export const PROJECT_COLORS = ['teal', 'orange', 'purple', 'pink', 'black'] as const;
/** 팀·일정 색 (colors.css accent 색 + 색 없음 black) */
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export type BoardTask = Pick<Task, 'id' | 'title' | 'status'> & {
  /** 저장된 태스크는 마감일이 꼭 있지만, 새로 만드는 중인 빈 태스크는 아직 null이에요 */
  dueAt: string | null;
  projectId?: string;
  siren?: boolean;
  recentReport?: string;
  milestone?: Pick<Milestone, 'type' | 'name'>;
  assignee: string;
  assigneeId?: string;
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
  kind: '태스크 삭제' | '태스크 추가' | '태스크 수정' | '상태 변경' | '일정 추가' | '마일스톤 추가' | '역할 변경 수락' | '문서 등록';
  title: string;
  author: string;
  time: number;
  detail?: string;
};

export type ProjectTemplate = { name: string; url: string; filename: string; addedBy?: string; addedOn?: string };
export type Project = {
  id: string;
  name: string;
  color: ProjectColor;
  description: string;
  tasks: BoardTask[];
  members?: Pick<User, 'id' | 'name' | 'avatarUrl'>[];
  history?: ProjectActivity[];
  schedule: ProjectEvent[];
  notice?: string;
  rules: string[];
  templates: ProjectTemplate[];
  files?: LibraryFile[];
  milestone?: { title: string; steps: string[]; current: number };
};

function template(name: string, sections: string[], addedBy = '김민지'): ProjectTemplate {
  const markdown = ['# ' + name, ...sections.map((section) => '## ' + section)].join('\n\n');
  return { name, addedBy, addedOn: '2026-11-18', filename: name + '.md', url: 'data:text/markdown;charset=utf-8,' + encodeURIComponent(markdown) };
}

const teamSettings: Partial<Record<string, Pick<Project, 'notice' | 'rules' | 'templates' | 'milestone' | 'files'>>> = {
  capstone: {
    notice: '중간 점검 전에 프로토타입 진행 상황을 공유해주세요',
    rules: ['작업을 시작할 때 태스크 상태 변경하기', '중간 점검 전에 팀원 리뷰 받기'],
    templates: [template('중간 점검 보고서', ['구현 범위', '테스트 결과', '다음 작업'], '캡스톤')],
  },
  'grad-show': {
    notice: '포스터 시안과 전시장 준비 현황을 확인해주세요',
    rules: ['전시 준비 일정 변경 시 팀에 공유하기', '홍보물은 배포 전에 함께 검토하기'],
    templates: [template('전시 준비 체크리스트', ['홍보물', '전시장', '참여 학생'], '졸준위')],
  },
  midu: {
    files: libraryFiles,
    notice: '11/30 중간 발표 이후 피드백 정리한 거 꼭 확인해주세요',
    rules: ['회의 1시간 이상 지각 금지', '태스크에 피드백 달기', '마감기한 및 진행상황은 24시간 내로 공유'],
    templates: [
      template('최종 발표 자료', ['프로젝트 개요', '최종 결과', '회고']),
      template('자료조사 보고 자료양식', ['조사 주제', '조사 결과', '출처']),
      template('중간 보고서 양식', ['진행 현황', '피드백', '다음 단계']),
    ],
    milestone: { title: '앱 프로토타입 + 발표자료 20p', steps: ['리서치', '와이어프레임', '프로토타입', '발표준비'], current: 1 },
  },
};

const ACTIVITY_LABEL: Record<ActivityKind, ProjectActivity['kind']> = {
  task_created: '태스크 추가',
  task_updated: '태스크 수정',
  task_status_changed: '상태 변경',
  event_created: '일정 추가',
  milestone_created: '마일스톤 추가',
  role_change_accepted: '역할 변경 수락',
  document_uploaded: '문서 등록',
};

// Storybook 히스토리 시안(Figma)용 활동. 페이지는 DB의 activities를 써요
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
  const milestones = getMyMilestones();
  return getMyTeams().map((team): Project => {
    // slug 마이그레이션 전에는 로더가 팀 id를 slug로 반환해요.
    const legacySlugs: Record<string, string> = { MIDU: 'midu', '캡스톤': 'capstone', '졸준위': 'grad-show' };
    const slug = team.slug === team.id ? legacySlugs[team.name] ?? team.slug : team.slug;
    const phases = milestones.filter(item => item.teamId === team.id);
    const next = phases.findIndex(item => item.progress < 100);
    return {
      // 프로젝트 색은 DB의 팀 accent를 그대로 써요 (나의 태스크 사이드바와 같은 색)
      id: team.id, name: team.name, description: team.description, color: team.accent,
      rules: [], templates: [],
      milestone: phases.length ? { title: team.description || '프로젝트 마일스톤', steps: phases.map(item => item.name),
        current: next < 0 ? phases.length : next } : undefined,
      ...teamSettings[slug],
      schedule: [
        ...(slug === 'midu' ? [
          { title: '리서치 · 사용자 인터뷰', kind: 'milestone' as const, startAt: '2026-11-04', endAt: '2026-11-11', color: 'pink' as const },
          { title: '문제정의', kind: 'milestone' as const, startAt: '2026-11-12', endAt: '2026-11-17', color: 'orange' as const },
        ] : phases.map(item => ({ title: item.name, kind: 'milestone' as const,
          startAt: item.startAt, endAt: item.endAt, allDay: true, color: team.accent }))),
        ...getTeamEvents(team.id).map(event => ({ ...event, color: team.accent })),
      ],
      // DB activities 테이블 (로컬 더미면 db.ts의 activities)
      history: getTeamActivities(team.id).map<ProjectActivity>((activity) => ({
        id: activity.id, kind: ACTIVITY_LABEL[activity.kind], title: activity.title,
        author: (activity.actorId && getUser(activity.actorId)?.name) || '팀원',
        time: Date.parse(activity.createdAt), detail: activity.detail ?? undefined,
      })),
      members: getTeamMembers(team.id),
      tasks: getTeamTasks(team.id).map((task) => ({
        ...task, milestone: getMilestone(task.milestoneId), assignee: getUser(task.assigneeId)?.name ?? '',
        comments: task.commentCount ?? 0, files: task.fileCount ?? 0,
      })),
    };
  });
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
