// 홈 화면에서 쓰는 날짜 계산·데이터 고르기. 기준 시각은 MOCK_NOW (KST)
import {
  MOCK_NOW,
  eventLabel,
  getCurrentUser,
  getMyEvents,
  getMyTasks,
  getMyTeams,
  getMyUnreadRequests,
  getTeam,
  getTeamMembers,
  getTeamTasks,
  getUser,
} from '../../mocks/queries';
import type { ID, Notification, ScheduleEvent, Task, Team, User } from '../../mocks/types';
import { daysUntil, formatMonthDay } from '../MyTasks/myTasksOverview';

export { daysUntil, formatMonthDay };

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;

/** KST 기준 날짜 번호 (1970-01-01 = 0) */
export const kstDay = (iso: string): number => Math.floor((Date.parse(iso) + KST_OFFSET_MS) / DAY_MS);

/** 날짜 번호 → 그날 0시(KST) ISO 문자열 */
const dayToIso = (day: number): string => new Date(day * DAY_MS - KST_OFFSET_MS).toISOString();

/** 날짜 번호 → KST 기준 Date (getUTC*로 읽으면 한국 날짜) */
const dayToDate = (day: number): Date => new Date(day * DAY_MS);

/** 0 = 일요일 … 6 = 토요일 (1970-01-01은 목요일) */
const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7;

const pad2 = (n: number) => String(n).padStart(2, '0');

/** '14:00' (KST) */
export const formatTime = (iso: string): string => {
  const d = new Date(Date.parse(iso) + KST_OFFSET_MS);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/* ── 인사말 ──────────────────────────────────────────── */

/** "아침" · "오후" · "저녁" (KST 시각 기준) */
export const greetingTime = (now: string = MOCK_NOW): string => {
  const hour = new Date(Date.parse(now) + KST_OFFSET_MS).getUTCHours();
  return hour < 12 ? '아침' : hour < 18 ? '오후' : '저녁';
};

/* ── 주간 캘린더 ─────────────────────────────────────── */

export type CalendarView = 'week' | 'month';

export type CalendarDay = {
  /** 날짜 번호 (kstDay) */
  day: number;
  /** 0 = 일요일 … 6 = 토요일 */
  weekday: number;
  /** 몇 월 (1~12) */
  month: number;
  /** 몇 일 (1~31) */
  date: number;
  isToday: boolean;
  /** 월간 보기에서 이 달 날짜인지 (앞뒤 다른 달 날짜는 false). 주간은 늘 true */
  inMonth: boolean;
  events: ScheduleEvent[];
};

/** from ~ to(포함) 날짜 칸 만들기 */
const buildDays = (from: number, to: number, today: number, month?: number): CalendarDay[] => {
  const events = getMyEvents(dayToIso(from), dayToIso(to + 1));
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const day = from + i;
    const d = dayToDate(day);
    return {
      day,
      weekday: weekdayOf(day),
      month: d.getUTCMonth() + 1,
      date: d.getUTCDate(),
      isToday: day === today,
      inMonth: month === undefined || d.getUTCMonth() + 1 === month,
      events: events.filter((e) => kstDay(e.startAt) === day),
    };
  });
};

export type CalendarWeek = {
  /** "2026년 11월 2주차" */
  title: string;
  days: CalendarDay[];
};

/**
 * 오늘이 속한 주에서 weekOffset만큼 옮긴 주 (일요일 ~ 토요일).
 * 주차는 그 주 일요일이 속한 달 기준, 달의 1일이 든 주를 1주차로 셉니다.
 */
export function getCalendarWeek(weekOffset = 0, now: string = MOCK_NOW): CalendarWeek {
  const today = kstDay(now);
  const sunday = today - weekdayOf(today) + weekOffset * 7;
  const days = buildDays(sunday, sunday + 6, today);

  const first = dayToDate(sunday);
  const firstOfMonth = sunday - (first.getUTCDate() - 1);
  const weekOfMonth = Math.floor((first.getUTCDate() - 1 + weekdayOf(firstOfMonth)) / 7) + 1;
  return { title: `${first.getUTCFullYear()}년 ${first.getUTCMonth() + 1}월 ${weekOfMonth}주차`, days };
}

export type CalendarMonth = {
  /** "2026년 11월" */
  title: string;
  /** 주(일~토) 단위로 나눈 날짜 칸. 앞뒤 다른 달 날짜도 채워요 */
  weeks: CalendarDay[][];
};

/** 오늘이 속한 달에서 monthOffset만큼 옮긴 달. 1일이 든 주의 일요일 ~ 말일이 든 주의 토요일 */
export function getCalendarMonth(monthOffset = 0, now: string = MOCK_NOW): CalendarMonth {
  const today = kstDay(now);
  const t = dayToDate(today);
  const target = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + monthOffset, 1));
  const year = target.getUTCFullYear();
  const month = target.getUTCMonth() + 1;
  const first = Date.UTC(year, month - 1, 1) / DAY_MS;
  const last = Date.UTC(year, month, 0) / DAY_MS;
  const start = first - weekdayOf(first);
  const end = last + (6 - weekdayOf(last));

  const days = buildDays(start, end, today, month);
  const weeks = Array.from({ length: days.length / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  return { title: `${year}년 ${month}월`, weeks };
}

/** 오늘 일정 수 (인사말 "오늘 N개의 일정이 있으시네요") */
export const countTodayEvents = (now: string = MOCK_NOW): number => {
  const today = kstDay(now);
  return getMyEvents(dayToIso(today), dayToIso(today + 1)).length;
};

/** 캘린더 일정 표시용 이름: 팀 일정은 팀 이름을 뺀 제목 (팀은 배지·라벨로 보여줘요) */
export const calendarEventTitle = (e: ScheduleEvent): string => (e.teamId ? e.title : eventLabel(e));

/* ── 나에게 온 요청 ──────────────────────────────────── */

export type RequestItem = Notification & {
  /** 아바타로 보여줄 사람 (문구가 "OOO님이 …"로 시작하면 그 사람). 없으면 팀 */
  sender: User | undefined;
  team: Team | undefined;
};

/** 안 읽은 요청, 최신순 */
export function getRequests(limit = 4): RequestItem[] {
  return getMyUnreadRequests()
    .slice(0, limit)
    .map((n) => {
      const name = n.message.match(/^(.+?)님이/)?.[1];
      const sender = name ? findUserByName(name, n.teamId) : undefined;
      return { ...n, sender, team: n.teamId ? getTeam(n.teamId) : undefined };
    });
}

/** 요청 문구 속 이름으로 같은 팀 팀원 찾기 */
const findUserByName = (name: string, teamId: ID | null): User | undefined =>
  teamId ? getTeamMembers(teamId).find((u) => u.name === name) : undefined;

/* ── 나의 할 일 ──────────────────────────────────────── */

/** 이번 주 일요일 이후 마감인 내 태스크, 마감 빠른 순 */
export function getTodos(limit = 4, now: string = MOCK_NOW): Task[] {
  const today = kstDay(now);
  const sunday = today - weekdayOf(today);
  return getMyTasks()
    .filter((t) => t.dueAt !== null && kstDay(t.dueAt) >= sunday)
    .slice(0, limit);
}

/* ── 할 일 표 (팀원 할 일) ────────────────────────────── */

export const ALL_TEAMS = 'all';

/** 내 팀 목록 (필터용) */
export const getTeamFilters = (): { id: string; name: string }[] => [
  { id: ALL_TEAMS, name: '전체' },
  ...getMyTeams().map((t) => ({ id: t.id, name: t.name })),
];

export type TeamTaskItem = Task & { assignee: User | undefined };

/** 내 팀에서 다른 팀원이 맡은 태스크, 마감 빠른 순. 내 일은 찌를 수 없어서 빼요 */
export function getTeamTaskRows(teamId: string = ALL_TEAMS, limit = 5): TeamTaskItem[] {
  const me = getCurrentUser().id;
  const teams = teamId === ALL_TEAMS ? getMyTeams().map((t) => t.id) : [teamId];
  return teams
    .flatMap((id) => getTeamTasks(id))
    .filter((t) => t.assigneeId !== me && t.dueAt !== null)
    .sort((a, b) => Date.parse(a.dueAt!) - Date.parse(b.dueAt!))
    .slice(0, limit)
    .map((t) => ({ ...t, assignee: getUser(t.assigneeId) }));
}
