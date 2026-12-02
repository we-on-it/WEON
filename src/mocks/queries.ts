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
import { deleteEventRow, deleteMilestoneRow, saveEventPatch, saveNewEvent, saveNewMilestones, saveMilestoneDates, saveNewTask, saveNotificationsRead } from './loadFromSupabase';
import { REQUEST_TYPES } from './types';
import type { Activity, ID, Milestone, MilestoneType, Notification, ScheduleEvent, Subtask, Task, Team, TeamRole, User } from './types';

export { MOCK_NOW, NOW };

export const getUser = (id: ID | null | undefined): User | undefined => (id ? users.find((u) => u.id === id) : undefined);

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
  pendingRead = Promise.all([pendingRead, saveNotificationsRead(ids)]).then(() => undefined);
};

/** 아직 DB에 저장 중인 읽음 표시 */
let pendingRead: Promise<void> = Promise.resolve();

/**
 * 읽음 표시 저장이 끝날 때까지 기다려요 (최대 1.5초). 알림을 누르자마자 다른 화면으로 가면
 * 저장 요청이 끊겨 다시 안 읽음으로 보여서, 이동하기 전에 기다려요
 */
export const whenNotificationsSaved = (): Promise<void> =>
  Promise.race([pendingRead, new Promise<void>((resolve) => setTimeout(resolve, 1500))]);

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

// ── 마일스톤 단계 (모든 화면 공통 기준) ──────────────────
// "지금 어느 단계인지"는 날짜로만 정해요. 진행률(progress)은 진행률 바에만 써요.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
/** 한국 날짜 번호. 'YYYY-MM-DD'도, DB가 주는 UTC 시각도 같은 한국 날짜로 읽어요 */
export const kstDayNumber = (iso: string): number =>
  Math.floor((Date.parse(iso.length === 10 ? `${iso}T00:00:00+09:00` : iso) + KST_OFFSET_MS) / 86_400_000);
/** 한국 날짜 'YYYY-MM-DD' */
export const kstDateString = (iso: string): string =>
  new Date(kstDayNumber(iso) * 86_400_000).toISOString().slice(0, 10);

export type MilestonePhase = 'todo' | 'in_progress' | 'done';

/** 마일스톤이 오늘 기준 어느 단계인지: 시작 전 · 진행 중(시작일~끝나는 날) · 완료(끝나는 날이 지남) */
export const milestonePhase = (m: { startAt: string; endAt?: string | null }, now: string = NOW): MilestonePhase => {
  const today = kstDayNumber(now);
  if (today < kstDayNumber(m.startAt)) return 'todo';
  if (today > kstDayNumber(m.endAt ?? m.startAt)) return 'done';
  return 'in_progress';
};

/**
 * 시작일 순으로 놓인 단계 목록에서 "지금 단계" 번호. 아직 안 끝난 첫 단계예요.
 * 모두 끝났으면 list.length (앞 단계는 전부 완료로 보여요)
 */
export const currentMilestoneIndex = (list: { startAt: string; endAt?: string | null }[], now: string = NOW): number => {
  const i = list.findIndex((m) => milestonePhase(m, now) !== 'done');
  return i < 0 ? list.length : i;
};

/** 내 팀의 마일스톤 중 지금 진행 중인 것. 끝나는 날 → 시작한 날 순 */
export const getMyActiveMilestones = (): Milestone[] =>
  getMyMilestones()
    .filter((m) => milestonePhase(m) === 'in_progress')
    .sort((a, b) => Date.parse(a.endAt) - Date.parse(b.endAt) || Date.parse(a.startAt) - Date.parse(b.startAt));

/** 그 팀에서 지금 진행 중인 첫 마일스톤 (새 태스크 팝업 기본값). 없으면 undefined */
export const getCurrentTeamMilestone = (teamId: ID): Milestone | undefined =>
  getTeamMilestones(teamId).find((m) => milestonePhase(m) === 'in_progress');

/** 새로 만들 마일스톤 하나. 날짜는 한국 날짜 'YYYY-MM-DD' (시작일 0시 ~ 끝나는 날 23:59) */
export type NewMilestoneInput = { type: MilestoneType; name: string; startDate: string; endDate: string };

/**
 * 마일스톤을 만든다. 가짜 DB 배열에 바로 넣고, Supabase에서 받아온 데이터로 보고 있으면 DB에도 저장한다.
 * DB 저장에 실패하면 넣은 것을 되돌리고 에러를 던져요.
 */
export const createMilestones = async (teamId: ID, items: NewMilestoneInput[]): Promise<Milestone[]> => {
  const created: Milestone[] = items.map((item) => ({
    id: crypto.randomUUID(),
    teamId,
    type: item.type,
    name: item.name,
    startAt: `${item.startDate}T00:00:00+09:00`,
    endAt: `${item.endDate}T23:59:00+09:00`,
    progress: 0,
  }));
  if (created.length === 0) return created;
  await saveNewMilestones(created);
  milestones.push(...created);
  return created;
};

/** 일정 추가 · 수정 팝업에서 넘기는 값. time이 null이면 하루 종일 */
export type EventInput = { title: string; date: string; time: string | null; memo?: string | null };

/** 한국 날짜 + 시각('HH:MM' · 없으면 0시) → '2026-11-21T11:00:00+09:00' */
const kstAt = (date: string, time: string | null) => `${date}T${time ?? '00:00'}:00+09:00`;
const DAY_MS = 86400000;
/** ISO 시각을 하루 단위로 옮겨요 (시각 · 시간대 표기는 그대로) */
const shiftIso = (iso: string, days: number) => {
  const day = new Date(Date.parse(iso.slice(0, 10) + 'T00:00:00Z') + days * DAY_MS).toISOString().slice(0, 10);
  return day + iso.slice(10);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / DAY_MS);

/**
 * 일정을 만든다 (일정 추가 팝업 · 새로 만들기). 날짜 · 시각은 한국 기준.
 * Supabase에서 받아온 데이터로 보고 있으면 DB에도 저장해요. 저장에 실패하면 넣지 않고 에러를 던져요
 */
export const createEvent = async (
  teamId: ID,
  input: EventInput | { title: string; startDate: string; endDate: string },
): Promise<ScheduleEvent> => {
  const simple = 'startDate' in input;
  const event: ScheduleEvent = simple
    ? { id: crypto.randomUUID(), teamId, title: input.title, startAt: kstAt(input.startDate, null),
        endAt: `${input.endDate}T23:59:00+09:00`, allDay: true, createdBy: CURRENT_USER_ID, memo: null }
    : { id: crypto.randomUUID(), teamId, title: input.title, startAt: kstAt(input.date, input.time),
        endAt: null, allDay: input.time === null, createdBy: CURRENT_USER_ID, memo: input.memo?.trim() || null };
  await saveNewEvent(event);
  events.push(event);
  return event;
};

/** 실패하면 되돌리는 일정 고치기 공통 */
async function patchEvent(id: ID, change: (e: ScheduleEvent) => void) {
  const e = events.find((x) => x.id === id);
  if (!e) return;
  const before = { ...e };
  change(e);
  try {
    await saveEventPatch(id, e);
  } catch (error) {
    Object.assign(e, before);
    throw error;
  }
}

/**
 * 일정 고치기 (일정 수정 팝업). 여러 날짜에 걸친 일정은 길이를 그대로 두고 함께 옮겨요
 */
export const updateEvent = (id: ID, input: EventInput): Promise<void> =>
  patchEvent(id, (e) => {
    const shift = daysBetween(e.startAt, input.date);
    e.title = input.title;
    e.memo = input.memo?.trim() || null;
    e.allDay = input.time === null;
    e.startAt = kstAt(input.date, input.time);
    if (e.endAt) e.endAt = shiftIso(e.endAt, shift);
  });

/** 일정을 며칠 옮기기 (캘린더 · 타임라인에서 끌어 옮겼을 때). 시각과 길이는 그대로예요 */
export const moveEvent = (id: ID, days: number): Promise<void> =>
  patchEvent(id, (e) => {
    e.startAt = shiftIso(e.startAt, days);
    if (e.endAt) e.endAt = shiftIso(e.endAt, days);
  });

/** 일정 지우기. DB에서 지운 뒤 화면에서 빼요 */
export const deleteEvent = async (id: ID): Promise<void> => {
  await deleteEventRow(id);
  const i = events.findIndex((x) => x.id === id);
  if (i >= 0) events.splice(i, 1);
};

/** 그 마일스톤에 연결된 태스크 (마일스톤 삭제 팝업의 목록) */
export const getMilestoneTasks = (id: ID): Task[] => tasks.filter((t) => t.milestoneId === id);

/**
 * 마일스톤 지우기. 태스크는 꼭 마일스톤 하나에 속해서, 연결된 태스크가 있으면 지우지 않고 에러를 던져요
 * (화면에서도 '삭제할 수 없어요' 팝업으로 먼저 막아요)
 */
export const deleteMilestone = async (id: ID): Promise<void> => {
  if (getMilestoneTasks(id).length) throw new Error('연결된 태스크가 있어 삭제할 수 없어요.');
  await deleteMilestoneRow(id);
  const i = milestones.findIndex((x) => x.id === id);
  if (i >= 0) milestones.splice(i, 1);
};

/** 배열에서 조건에 맞는 항목을 그 자리에서 빼요 (db.ts 배열은 다른 화면도 같이 봐요) */
const removeWhere = <T,>(list: T[], hit: (x: T) => boolean) => {
  for (let i = list.length - 1; i >= 0; i--) if (hit(list[i])) list.splice(i, 1);
};

/** 지운 팀을 가짜 DB에서도 빼요 (DB 삭제는 teamApi의 deleteTeamInDb가 해요). 다른 화면에 그 팀 것이 남지 않게 */
export const forgetTeam = (id: ID): void => {
  const goneTasks = new Set(tasks.filter((t) => t.teamId === id).map((t) => t.id));
  removeWhere(subtaskRows, (s) => goneTasks.has(s.taskId));
  removeWhere(tasks, (t) => t.teamId === id);
  removeWhere(milestones, (m) => m.teamId === id);
  removeWhere(events, (e) => e.teamId === id);
  removeWhere(activities, (a) => a.teamId === id);
  removeWhere(notifications, (n) => n.teamId === id);
  removeWhere(teamMembers, (m) => m.teamId === id);
  removeWhere(teams, (t) => t.id === id);
};

/**
 * 마일스톤 기간을 바꾼다 (한국 날짜 'YYYY-MM-DD', 시작일 0시 ~ 끝나는 날 23:59).
 * 가짜 DB에 바로 반영하고 DB에도 저장해요. 저장에 실패하면 되돌리고 에러를 던져요
 */
export const updateMilestoneDates = async (id: ID, startDate: string, endDate: string): Promise<void> => {
  const m = milestones.find((x) => x.id === id);
  if (!m) return;
  const before = { startAt: m.startAt, endAt: m.endAt };
  m.startAt = `${startDate}T00:00:00+09:00`;
  m.endAt = `${endDate}T23:59:00+09:00`;
  try {
    await saveMilestoneDates(id, m.startAt, m.endAt);
  } catch (error) {
    Object.assign(m, before);
    throw error;
  }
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
  /** 담당자 (그 팀 팀원). 없으면 null */
  assigneeId: ID | null;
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
  // DB에 먼저 저장하고, 성공했을 때만 화면 데이터에 넣어요 (실패하면 팝업이 에러를 보여 줘요)
  await saveNewTask(task, subtasks);
  tasks.push(task);
  subtaskRows.push(...subtasks.map((s) => ({ ...s, taskId: task.id })));
  return task;
};
