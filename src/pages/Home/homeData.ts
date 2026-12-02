// 홈 화면에서 쓰는 날짜 계산·데이터 고르기. 기준 시각은 MOCK_NOW (KST)
import {
  MOCK_NOW,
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
import { formatWeekOfMonth } from './weekOfMonth';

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

/** 시간대별 인사 문구 (KST 시각 기준) */
const greetingPhrase = (hour: number): string => {
  if (hour >= 6 && hour < 11) return '좋은 아침입니다.'; // 06:00–10:59
  if (hour >= 11 && hour < 14) return '점심은 챙기셨나요?'; // 11:00–13:59
  if (hour >= 14 && hour < 18) return '오후도 힘내봐요.'; // 14:00–17:59
  if (hour >= 18 && hour < 22) return '오늘 하루도 수고했어요!'; // 18:00–21:59
  return '늦은 시간까지 고생 많아요.'; // 22:00–05:59
};

/** "홍길동 님, 점심은 챙기셨나요?" */
export const greetingMessage = (name: string, now: string = MOCK_NOW): string => {
  const hour = new Date(Date.parse(now) + KST_OFFSET_MS).getUTCHours();
  return `${name} 님, ${greetingPhrase(hour)}`;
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
  /** "2026년 11월 2주차" (가운데 날짜 기준) */
  title: string;
  /** 가운데 날짜 -3일 ~ +3일, 7일. 첫 칸이 일요일이 아닐 수 있어요 */
  days: CalendarDay[];
};

/**
 * 주간 캘린더 7일: 가운데 날짜 -3일 ~ +3일 (일~토 고정이 아니에요).
 * 처음엔 오늘이 가운데(4번째 칸)이고, weekOffset 1마다 가운데 날짜가 7일씩 옮겨가요.
 * 제목 "N월 M주차"는 가운데 날짜가 속한 달에서 몇 번째 주인지 (weekOfMonth.ts).
 */
export function getCalendarWeek(weekOffset = 0, now: string = MOCK_NOW): CalendarWeek {
  const today = kstDay(now);
  const center = today + weekOffset * 7;
  const days = buildDays(center - 3, center + 3, today);
  return { title: formatWeekOfMonth(dayToIso(center)), days };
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

/** 캘린더 일정 표시용 이름: 팀 이름을 뺀 제목 (팀은 배지·라벨·점 색으로 보여줘요) */
export const calendarEventTitle = (e: ScheduleEvent): string => e.title;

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

/**
 * 아직 끝나지 않은 내 태스크, 마감 빠른 순 (마감 지난 것 → 오늘 → 그 뒤).
 * 나의 태스크 홈과 같은 기준이라 두 화면에 같은 태스크가 같은 순서로 나와요
 */
export function getTodos(limit = 4): Task[] {
  return getMyTasks()
    .filter((t) => t.status !== 'done' && t.dueAt !== null)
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

/**
 * 내 팀에서 다른 팀원이 맡은 태스크. 내 일은 찌를 수 없어서 빼요.
 * 팀마다 '안 끝난 것(마감 빠른 순) → 완료된 것' 순으로 줄을 세우고, 팀을 돌아가며 하나씩 골라요.
 * 그래서 마감 지난 태스크가 많은 팀 하나가 칸을 다 차지하지 않고, 완료된 태스크('확인하기')는 남는 칸에만 나와요.
 * 고른 뒤에는 안 끝난 것 → 완료된 것, 그 안에서 마감 빠른 순으로 보여줘요.
 */
export function getTeamTaskRows(teamId: string = ALL_TEAMS, limit = 5): TeamTaskItem[] {
  const me = getCurrentUser().id;
  const teams = teamId === ALL_TEAMS ? getMyTeams().map((t) => t.id) : [teamId];
  const order = (a: Task, b: Task) =>
    Number(a.status === 'done') - Number(b.status === 'done') || Date.parse(a.dueAt!) - Date.parse(b.dueAt!);
  const queues = teams.map((id) =>
    getTeamTasks(id)
      .filter((t) => t.assigneeId !== me && t.dueAt !== null)
      .sort(order),
  );
  const picked: Task[] = [];
  for (let round = 0; picked.length < limit && queues.some((q) => q.length > round); round++) {
    for (const q of queues) {
      if (picked.length < limit && q[round]) picked.push(q[round]);
    }
  }
  return picked.sort(order).map((t) => ({ ...t, assignee: getUser(t.assigneeId) }));
}
