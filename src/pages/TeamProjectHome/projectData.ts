import { libraryFiles, type LibraryFile } from './libraryData';
import { getCurrentUser, getMilestone, getMyMilestones, getMyTeams, getTeamActivities, getTeamEvents, getTeamMembers, getTeamTasks, getUser, kstDateString, NOW } from '../../mocks/queries';
import type { ActivityKind, Milestone, Task, TeamRole, User } from '../../mocks/types';

export const PROJECT_COLORS = ['teal', 'orange', 'purple', 'pink', 'black'] as const;
/** 팀·일정 색 (colors.css accent 색 + 색 없음 black) */
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export type BoardTask = Pick<Task, 'id' | 'title' | 'status' | 'core'> & {
  /** 저장된 태스크는 마감일이 꼭 있지만, 새로 만드는 중인 빈 태스크는 아직 null이에요 */
  dueAt: string | null;
  projectId?: string;
  recentReport?: string;
  milestone?: Pick<Milestone, 'type' | 'name'>;
  assignee: string;
  /** 담당자 프로필 이미지. 없으면 이름 첫 글자 아바타 */
  assigneeAvatarUrl?: string | null;
  assigneeId?: string;
  progress: number;
  comments: number;
  files: number;
};

/** 히스토리에서 누가 했는지 모를 때 (등록자 필터에 보이는 이름) */
export const UNKNOWN_AUTHOR = '알 수 없음';

export type ProjectEvent = {
  id?: string;
  title: string;
  /** 마일스톤은 한국 날짜 'YYYY-MM-DD' (끝나는 날 포함) */
  startAt: string;
  endAt?: string | null;
  allDay?: boolean;
  kind?: 'milestone' | 'event';
  /** 마일스톤 유형 (kind=milestone일 때). 화면에는 표시하지 않아요 */
  milestoneType?: Milestone['type'];
  /** 팀 accent 색. 없으면 중립 색으로 그려요 */
  color?: ProjectColor;
  /** 일정 메모 (kind=event). 일정 팝오버 · 수정 팝업에 보여줘요 */
  memo?: string | null;
};

/** DB 마일스톤 → 일정 한 줄. 날짜는 한국 날짜로 바꿔요 (DB는 UTC 시각으로 줘요) */
export function milestoneEvent(m: Milestone, color: ProjectColor): ProjectEvent {
  return { id: m.id, title: m.name, kind: 'milestone', milestoneType: m.type,
    startAt: kstDateString(m.startAt), endAt: kstDateString(m.endAt), allDay: true, color };
}

export type ProjectActivity = {
  id: string;
  kind: '태스크 삭제' | '태스크 추가' | '태스크 수정' | '상태 변경' | '진행 보고' | '결과물 제출' | '일정 추가' | '마일스톤 추가' | '역할 변경 수락' | '문서 등록';
  title: string;
  author: string;
  /** 한 사람 프로필 이미지. 없으면 이름 첫 글자 아바타 */
  authorAvatarUrl?: string | null;
  time: number;
  detail?: string;
};

export type ProjectTemplate = { name: string; url: string; filename: string; addedBy?: string; addedOn?: string };
export type Project = {
  myRole?: TeamRole;
  id: string;
  name: string;
  color: ProjectColor;
  description: string;
  /** 수업/소속 · 설명 (팀 설정에서 고치는 원래 값). 없으면 description을 수업/소속으로 봐요 */
  course?: string;
  about?: string;
  /** 프로젝트 기간 (DB teams.start_date · end_date, 'YYYY-MM-DD'). 없으면 undefined */
  startDate?: string;
  endDate?: string;
  tasks: BoardTask[];
  members?: Pick<User, 'id' | 'name' | 'avatarUrl'>[];
  history?: ProjectActivity[];
  schedule: ProjectEvent[];
  notice?: string;
  rules: string[];
  templates: ProjectTemplate[];
  files?: LibraryFile[];
};

function template(name: string, sections: string[], addedBy = '김민지'): ProjectTemplate {
  const markdown = ['# ' + name, ...sections.map((section) => '## ' + section)].join('\n\n');
  return { name, addedBy, addedOn: '2026-11-18', filename: name + '.md', url: 'data:text/markdown;charset=utf-8,' + encodeURIComponent(markdown) };
}

const referenceHomeSettings = {
  notice: '11/30 중간 발표 이후 피드백 정리한 거 꼭 확인해주세요',
  rules: ['회의 1시간 이상 지각 금지', '태스크에 피드백 달기', '마감기한 및 진행상황은 24시간 내로 공유'],
  templates: [
    template('최종 발표 자료', ['프로젝트 개요', '최종 결과', '회고']),
    template('자료조사 보고 자료양식', ['조사 주제', '조사 결과', '출처']),
    template('중간 보고서 양식', ['진행 현황', '피드백', '다음 단계']),
  ],
};

/** DB 태스크 → 보드 카드 한 장 */
export function toBoardTask(task: Task): BoardTask {
  const assignee = getUser(task.assigneeId);
  return { ...task, milestone: getMilestone(task.milestoneId), assignee: assignee?.name ?? '', assigneeAvatarUrl: assignee?.avatarUrl ?? null, comments: task.commentCount ?? 0, files: task.fileCount ?? 0 };
}

const teamSettings: Partial<Record<string, typeof referenceHomeSettings & { files?: LibraryFile[] }>> = {
  midu: { ...referenceHomeSettings, files: libraryFiles },
  capstone: referenceHomeSettings,
  'grad-show': referenceHomeSettings,
};

const ACTIVITY_LABEL: Record<ActivityKind, ProjectActivity['kind']> = {
  task_created: '태스크 추가',
  task_updated: '태스크 수정',
  task_status_changed: '상태 변경',
  event_created: '일정 추가',
  milestone_created: '마일스톤 추가',
  role_change_accepted: '역할 변경 수락',
  document_uploaded: '문서 등록',
  task_reported: '진행 보고',
  task_submitted: '결과물 제출',
  task_deleted: '태스크 삭제',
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
    return {
      // 프로젝트 색은 DB의 팀 accent를 그대로 써요 (나의 태스크 사이드바와 같은 색)
      id: team.id, myRole: team.myRole, name: team.name, description: team.description, course: team.course, about: team.about, color: team.accent,
      startDate: team.startDate, endDate: team.endDate,
      rules: [], templates: [],
      ...teamSettings[slug],
      // 마일스톤은 모두 DB milestones에서 (홈 탭 단계 목록 · 전체 일정이 같은 데이터)
      schedule: [
        ...phases.map(item => milestoneEvent(item, team.accent)),
        ...getTeamEvents(team.id).map(event => ({ ...event, color: team.accent })),
      ],
      // DB activities 테이블 (로컬 더미면 db.ts의 activities)
      history: getTeamActivities(team.id).map<ProjectActivity>((activity) => {
        const actor = activity.actorId ? getUser(activity.actorId) : undefined;
        return {
        id: activity.id, kind: ACTIVITY_LABEL[activity.kind], title: activity.title,
        // 로그인 없이 사이트에서 바꾸면 DB가 누가 했는지 몰라요(actor_id null) → '알 수 없음' (히스토리는 이름 없이 써요)
        author: actor?.name || UNKNOWN_AUTHOR, authorAvatarUrl: actor?.avatarUrl ?? null,
        time: Date.parse(activity.createdAt), detail: activity.detail ?? undefined,
        };
      }),
      members: getTeamMembers(team.id),
      tasks: getTeamTasks(team.id).map(toBoardTask),
    };
  });
}

export const homeUser = getCurrentUser();
/** 화면의 '오늘' (KST 날짜). 실제 페이지는 연 날짜, Storybook은 MOCK_NOW 날짜 */
export const demoToday = NOW.slice(0, 10);

/** WEON 데모의 마감 시각은 KST로 저장됩니다. */
export function deadline(dueAt: string | null, today: string) {
  if (!dueAt) return { days: null, date: '미정' } as const;
  return {
    days: Math.round((Date.parse(dueAt.slice(0, 10)) - Date.parse(today)) / 86_400_000),
    date: dueAt.slice(5, 10).replace('-', '/') + ' ' + dueAt.slice(11, 16),
  } as const;
}
