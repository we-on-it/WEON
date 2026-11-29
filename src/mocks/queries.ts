// ⚠️ 디미버스 시연용 더미 데이터입니다. 실제 서비스 데이터가 아니며, 백엔드 연결 후 교체·삭제합니다.
// 화면에서 가짜 DB를 읽을 때 쓰는 함수. 나중에 API 호출로 바꿀 때 이 파일만 고치면 되도록 화면은 db.ts를 직접 import하지 않는다.
import {
  activities,
  CURRENT_USER_ID,
  MOCK_NOW,
  NOW,
  events,
  milestones,
  notifications,
  subtasks as subtaskRows,
  tasks,
  teamMembers,
  teams,
  users,
} from './db';
import { saveNewTask, saveNotificationsRead } from './loadFromSupabase';
import { REQUEST_TYPES } from './types';
import type { Activity, ID, Milestone, Notification, ScheduleEvent, Subtask, Task, Team, TeamRole, User } from './types';

export { MOCK_NOW, NOW };

export const getUser = (id: ID): User | undefined => users.find((u) => u.id === id);

export const getTeam = (id: ID): Team | undefined => teams.find((t) => t.id === id);

/** 지금 로그인된 유저 */
export const getCurrentUser = (): User => getUser(CURRENT_USER_ID)!;

/** 내가 속한 팀 (내 역할 포함) */
export const getMyTeams = (): (Team & { myRole: TeamRole })[] =>
  teamMembers
    .filter((m) => m.userId === CURRENT_USER_ID)
    .map((m) => ({ ...getTeam(m.teamId)!, myRole: m.role }));

/** 팀원 목록 (팀장 먼저) */
export const getTeamMembers = (teamId: ID): (User & { role: TeamRole })[] =>
  teamMembers
    .filter((m) => m.teamId === teamId)
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'leader' ? -1 : 1))
    .map((m) => ({ ...getUser(m.userId)!, role: m.role }));

const myTeamIds = () => new Set(getMyTeams().map((t) => t.id));

/** 내가 볼 수 있는 일정 = 내 팀 일정 (일정은 모두 팀 소속). [from, to) 범위, 시작 시각 순 */
export const getMyEvents = (from: string, to: string): ScheduleEvent[] => {
  const ids = myTeamIds();
  const start = Date.parse(from);
  const end = Date.parse(to);
  return events
    .filter((e) => ids.has(e.teamId))
    .filter((e) => {
      const t = Date.parse(e.startAt);
      return t >= start && t < end;
    })
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
};

/** 캘린더 표시용 이름: "MIDU 회의" */
export const eventLabel = (e: ScheduleEvent): string => {
  const team = getTeam(e.teamId);
  return team ? `${team.name} ${e.title}` : e.title;
};

/** 나에게 배정된 태스크. 마감 빠른 순, 마감 없는 건 뒤로 */
export const getMyTasks = (): Task[] =>
  tasks
    .filter((k) => k.assigneeId === CURRENT_USER_ID)
    .sort((a, b) => (a.dueAt ? Date.parse(a.dueAt) : Infinity) - (b.dueAt ? Date.parse(b.dueAt) : Infinity));

export const getTeamTasks = (teamId: ID): Task[] => tasks.filter((k) => k.teamId === teamId);

/** 팀 히스토리 활동. 최신 순 */
export const getTeamActivities = (teamId: ID): Activity[] =>
  activities
    .filter((a) => a.teamId === teamId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

export const getTeamEvents = (teamId: ID): ScheduleEvent[] =>
  events.filter((event) => event.teamId === teamId)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

/** 내 알림, 최신순 */
export const getMyNotifications = () =>
  notifications
    .filter((n) => n.userId === CURRENT_USER_ID)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

/** 나에게 온 요청(보고·수정·찌르기·리마인드·마감 연기·댓글) 전체, 최신순 */
export const getMyRequests = (): Notification[] =>
  getMyNotifications().filter((n) => REQUEST_TYPES.includes(n.type));

/** 알림을 읽음으로 바꾼다. 더미 데이터를 바로 고치고, Supabase로 보고 있으면 DB에도 저장해요 */
export const markNotificationsRead = (ids: ID[]): void => {
  const set = new Set(ids);
  notifications.forEach((n) => {
    if (set.has(n.id)) n.read = true;
  });
  void saveNotificationsRead(ids);
};

/** 나에게 온 요청 중 안 읽은 것, 최신순 */
export const getMyUnreadRequests = (): Notification[] => getMyRequests().filter((n) => !n.read);

export const getMilestone = (id: ID): Milestone | undefined => milestones.find((m) => m.id === id);

/** 내 팀의 마일스톤 전체. 시작한 날 → 끝나는 날 순 */
export const getMyMilestones = (): Milestone[] => {
  const ids = myTeamIds();
  return milestones
    .filter((m) => ids.has(m.teamId))
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt) || Date.parse(a.endAt) - Date.parse(b.endAt));
};

/** 내 팀의 마일스톤 중 지금(NOW) 기간 안에 있는 것. 끝나는 날 → 시작한 날 순 */
export const getMyActiveMilestones = (): Milestone[] => {
  const ids = myTeamIds();
  const now = Date.parse(NOW);
  return milestones
    .filter((m) => ids.has(m.teamId) && Date.parse(m.startAt) <= now && now <= Date.parse(m.endAt))
    .sort((a, b) => Date.parse(a.endAt) - Date.parse(b.endAt) || Date.parse(a.startAt) - Date.parse(b.startAt));
};

/** 그 팀의 마일스톤. 시작한 날 → 끝나는 날 순 */
export const getTeamMilestones = (teamId: ID): Milestone[] =>
  milestones
    .filter((m) => m.teamId === teamId)
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt) || Date.parse(a.endAt) - Date.parse(b.endAt));

/** 새 태스크 팝업에서 넘기는 값 */
export type NewTaskInput = {
  teamId: ID;
  milestoneId: ID;
  /** 담당자 (그 팀 팀원) */
  assigneeId: ID;
  title: string;
  /** KST 문자열 ('2026-11-19T18:00:00+09:00') */
  dueAt: string;
  /** 프로젝트 핵심 태스크 (팀 공통) */
  core: boolean;
  description: string;
  /** 위에서부터 순서대로 */
  subtasks: { title: string; detail: string | null }[];
};

/**
 * 새 태스크를 만든다. 만든 사람은 나, 상태는 할 일.
 * 가짜 DB 배열에 바로 넣고, Supabase에서 받아온 데이터로 보고 있으면 DB에도 저장한다.
 */
export const createTask = async (input: NewTaskInput): Promise<Task> => {
  const now = MOCK_NOW;
  const task: Task = {
    id: crypto.randomUUID(),
    teamId: input.teamId,
    milestoneId: input.milestoneId,
    title: input.title,
    status: 'todo',
    progress: 0,
    siren: false,
    core: input.core,
    assigneeId: input.assigneeId,
    dueAt: input.dueAt,
    createdBy: CURRENT_USER_ID,
    createdAt: now,
    description: input.description,
    subtasks: input.subtasks.length > 0 ? { done: 0, total: input.subtasks.length } : undefined,
  };
  const subtasks: Omit<Subtask, 'taskId'>[] = input.subtasks.map((s, position) => ({
    id: crypto.randomUUID(), title: s.title, detail: s.detail, position, done: false, createdAt: now,
  }));
  tasks.push(task);
  subtaskRows.push(...subtasks.map((s) => ({ ...s, taskId: task.id })));
  await saveNewTask(task, subtasks);
  return task;
};
