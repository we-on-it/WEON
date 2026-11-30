import { getMyNotifications, getMyTeams, getTeam, getUser, MOCK_NOW } from '../../mocks/queries';
import type { Notification, NotificationType, TeamAccent } from '../../mocks/types';

/* ── 탭(알림 종류) ──────────────────────────────────────────────────── */

/** Figma 탭 순서: 전체 · 리마인드 · 팀 활동 · 공지 변경 (설정 > 알림 설정의 종류와 같아요) */
export const NOTIFICATION_TABS = ['all', 'reminder', 'team', 'notice'] as const;
export type NotificationTab = (typeof NOTIFICATION_TABS)[number];
export type NotificationCategory = Exclude<NotificationTab, 'all'>;

export const NOTIFICATION_TAB_LABEL: Record<NotificationTab, string> = {
  all: '전체',
  reminder: '리마인드',
  team: '팀 활동',
  notice: '공지 변경',
};

/**
 * DB 알림 종류 → 탭. 설정 화면 설명(리마인드 = 마감 알림 · 팀원이 보낸 리마인드,
 * 팀 활동 = 수정 요청 · 보고 요청 · 댓글, 공지 변경 = 공지 등록 · 수정 · 단계 시작)에 맞췄어요.
 * 공지 알림 종류가 DB에 아직 없어서 '일정 추가'를 공지 변경에 넣었어요
 */
export const CATEGORY_OF: Record<NotificationType, NotificationCategory> = {
  deadline_reminder: 'reminder',
  nudge: 'reminder',
  deadline_extension: 'reminder',
  report_request: 'team',
  revision_request: 'team',
  comment: 'team',
  task_assigned: 'team',
  team_invite: 'team',
  event_created: 'notice',
};

/* ── 화면에 쓰는 알림 한 줄 ─────────────────────────────────────────── */

export type NotificationEntry = {
  id: string;
  category: NotificationCategory;
  /** 팀 배지. 팀이 없는 알림이면 null */
  team: { id: string; name: string; accent: TeamAccent } | null;
  /** 알림을 보낸 사람 (아바타). 마감 리마인드처럼 시스템이 보낸 알림이면 null */
  actor: { name: string; avatarUrl: string | null } | null;
  message: string;
  read: boolean;
  createdAt: string;
  /** 원래 데이터 (누르면 어디로 갈지 정할 때) */
  source?: Notification;
};

export type ProjectOption = { id: string; name: string };

export function toEntry(n: Notification): NotificationEntry {
  const team = n.teamId ? getTeam(n.teamId) : undefined;
  const actor = n.actorId ? getUser(n.actorId) : undefined;
  return {
    id: n.id,
    category: CATEGORY_OF[n.type],
    team: team ? { id: team.id, name: team.name, accent: team.accent } : null,
    actor: actor ? { name: actor.name, avatarUrl: actor.avatarUrl } : null,
    message: n.message,
    read: n.read,
    createdAt: n.createdAt,
    source: n,
  };
}

export const getDemoEntries = (): NotificationEntry[] => getMyNotifications().map(toEntry);
export const getDemoProjects = (): ProjectOption[] => getMyTeams().map((t) => ({ id: t.id, name: t.name }));
export const DEMO_NOW = MOCK_NOW;

/* ── 날짜 묶기 ─────────────────────────────────────────────────────── */

const DAY = 24 * 60 * 60 * 1000;
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

/** 그 날 0시 (기기 시간대) */
const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** 오늘 0시부터 며칠 전인지 (오늘 0, 어제 1, …) */
export const daysAgo = (iso: string, now: number) => Math.round((startOfDay(now) - startOfDay(Date.parse(iso))) / DAY);

export function dayLabel(iso: string, now: number) {
  const ago = daysAgo(iso, now);
  if (ago <= 0) return '오늘';
  if (ago === 1) return '어제';
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY[d.getDay()]})`;
}

/** 09:10 */
export function timeLabel(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 최신순 목록을 날짜별로 묶어요 */
export function groupByDay(items: NotificationEntry[], now: number) {
  const groups: { label: string; items: NotificationEntry[] }[] = [];
  for (const item of items) {
    const label = dayLabel(item.createdAt, now);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

/** 처음엔 지난 7일(오늘 포함)만 보여요 */
export const RECENT_DAYS = 7;
