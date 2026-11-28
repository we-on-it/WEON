// 나의 태스크 화면에서 쓰는 날짜 계산·목록 고르기. 기준 시각은 MOCK_NOW (KST)
import {
  MOCK_NOW,
  getMilestone,
  getMyActiveMilestones,
  getMyTasks,
  getMyUnreadRequests,
} from '../../mocks/queries';
import type { Milestone, Notification, Task } from '../../mocks/types';

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;

/** KST 기준 날짜 번호 (1970-01-01 = 0). 시각은 버리고 날짜만 비교할 때 써요 */
export const kstDay = (iso: string): number => Math.floor((Date.parse(iso) + KST_OFFSET_MS) / DAY_MS);

/** KST 기준 Date (getUTC*로 읽으면 한국 시각이 나와요) */
const kstDate = (iso: string): Date => new Date(Date.parse(iso) + KST_OFFSET_MS);

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 마감까지 남은 날 수. 지났으면 음수, 오늘이면 0 */
export const daysUntil = (dueAt: string, now: string = MOCK_NOW): number => kstDay(dueAt) - kstDay(now);

/** '11/4' */
export const formatMonthDay = (iso: string): string => {
  const d = kstDate(iso);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};

/** 알림 시각: '오늘 09:10' · '어제 22:14' · '11/8 14:00' */
export const formatRelativeTime = (iso: string, now: string = MOCK_NOW): string => {
  const d = kstDate(iso);
  const time = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  const diff = kstDay(now) - kstDay(iso);
  if (diff === 0) return `오늘 ${time}`;
  if (diff === 1) return `어제 ${time}`;
  return `${formatMonthDay(iso)} ${time}`;
};

/** 중요한 태스크 패널에 보여줄 최대 개수 */
export const IMPORTANT_LIMIT = 4;

export type TaskItem = Task & {
  /** 마감까지 남은 날 수 (daysUntil) */
  days: number;
  milestone: Milestone | undefined;
};

export type MyTasksOverview = {
  /** 마감 지남 */
  overdue: TaskItem[];
  /** 오늘 마감 */
  dueToday: TaskItem[];
  /** 내일 ~ 이번 주 토요일 마감 */
  dueLaterThisWeek: TaskItem[];
  /** 진행 중인 태스크 수 */
  inProgressCount: number;
  /** 사이렌 켠 것 먼저, 그다음 마감 빠른 순으로 최대 IMPORTANT_LIMIT개 */
  important: TaskItem[];
  /** 안 읽은 요청, 최신순 */
  unreadRequests: Notification[];
  /** 지금 기간 안에 있는 마일스톤 */
  activeMilestones: Milestone[];
};

/**
 * 나의 태스크 홈에 보여줄 값을 한 번에 계산해요.
 * '이번 주'는 일요일 ~ 토요일이에요.
 */
export function getMyTasksOverview(now: string = MOCK_NOW): MyTasksOverview {
  // 마감일이 있는 미완료 태스크만 날짜 계산 대상 (getMyTasks가 마감 빠른 순으로 줘요)
  const open: TaskItem[] = getMyTasks()
    .filter((t): t is Task & { dueAt: string } => t.status !== 'done' && t.dueAt !== null)
    .map((t) => ({
      ...t,
      days: daysUntil(t.dueAt, now),
      milestone: t.milestoneId ? getMilestone(t.milestoneId) : undefined,
    }));

  const today = kstDay(now);
  const weekday = (today + 4) % 7; // 1970-01-01은 목요일 → 일요일 = 0
  const daysToSaturday = 6 - weekday;

  return {
    overdue: open.filter((t) => t.days < 0),
    dueToday: open.filter((t) => t.days === 0),
    dueLaterThisWeek: open.filter((t) => t.days > 0 && t.days <= daysToSaturday),
    inProgressCount: getMyTasks().filter((t) => t.status === 'in_progress').length,
    // sort는 안정 정렬이라 사이렌끼리·나머지끼리는 마감 순이 유지돼요
    important: [...open].sort((a, b) => Number(b.siren) - Number(a.siren)).slice(0, IMPORTANT_LIMIT),
    unreadRequests: getMyUnreadRequests(),
    activeMilestones: getMyActiveMilestones(),
  };
}

/* ── 태스크 관리 탭 ─────────────────────────────────────── */

/** '18:00' */
export const formatTime = (iso: string): string => {
  const d = kstDate(iso);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};

/** 최근 업데이트: '방금' · '3시간 전' · '어제' · '2일 전'. 없으면 null */
export const formatUpdatedAgo = (iso: string | undefined, now: string = MOCK_NOW): string | null => {
  if (!iso) return null;
  const hours = Math.floor((Date.parse(now) - Date.parse(iso)) / 3_600_000);
  if (hours < 1) return '방금';
  if (hours < 24) return `${hours}시간 전`;
  const days = kstDay(now) - kstDay(iso);
  return days <= 1 ? '어제' : `${days}일 전`;
};

/** 우선순위 4단계 (PriorityMenu의 PriorityLevel과 같은 값) */
export type Priority = 'highest' | 'high' | 'medium' | 'low';
const PRIORITY_ORDER: Priority[] = ['highest', 'high', 'medium', 'low'];

/**
 * 우선순위 자동 산정 (Figma Priority 설명).
 * 마감 지남·D-1 이내 = 최상, D-2~3 = 높음, D-4~7 = 보통, D-8 이후 = 낮음.
 * 마일스톤 마감이 태스크 마감보다 먼저면 한 단계 올려요. 마감이 없으면 낮음.
 */
export function autoPriority(task: Pick<Task, 'dueAt'>, milestone: Milestone | undefined, now: string = MOCK_NOW): Priority {
  if (!task.dueAt) return 'low';
  const days = daysUntil(task.dueAt, now);
  let index = days <= 1 ? 0 : days <= 3 ? 1 : days <= 7 ? 2 : 3;
  if (milestone && Date.parse(milestone.endAt) < Date.parse(task.dueAt)) index = Math.max(0, index - 1);
  return PRIORITY_ORDER[index];
}

/** 우선순위 정렬용 순서 (최상 = 0) */
export const priorityRank = (p: Priority): number => PRIORITY_ORDER.indexOf(p);

/** 세부 태스크가 있으면 완료 비율, 없으면 태스크 진행률 */
export const taskProgress = (task: Pick<Task, 'progress' | 'subtasks'>): number =>
  task.subtasks && task.subtasks.total > 0
    ? Math.round((task.subtasks.done / task.subtasks.total) * 100)
    : task.progress;
