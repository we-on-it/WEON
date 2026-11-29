import { getCurrentUser, getMyTeams, getTeamMembers } from '../../mocks/queries';
import { milestones } from '../../mocks/db';

/* ── 탭 ─────────────────────────────────────────────────────────────── */

/** Figma 순서: 내 정보 · 참여 프로젝트 · 알림 설정 · 계정 */
export const SETTINGS_TABS = ['profile', 'projects', 'notifications', 'account'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
export const SETTINGS_TAB_LABEL: Record<SettingsTab, string> = {
  profile: '내 정보',
  projects: '참여 프로젝트',
  notifications: '알림 설정',
  account: '계정',
};

/* ── 내 정보 · 계정 ─────────────────────────────────────────────────── */

export type SettingsProfile = {
  name: string;
  email: string;
  avatarUrl: string | null;
  /** 비밀번호 마지막 변경 (ISO). 없으면 줄을 숨겨요 */
  passwordChangedAt?: string;
  /** 로그인 방식 배지 (예: 이메일 · Google) */
  loginMethod: string;
};

/* ── 참여 프로젝트 ──────────────────────────────────────────────────── */

export type SettingsProject = {
  id: string;
  name: string;
  memberCount: number;
  /** 기간 (ISO). 둘 중 하나라도 없으면 기간 없이 인원만 보여요 */
  startAt?: string;
  endAt?: string;
  /** 종료된 프로젝트는 아래 '종료된 프로젝트'에 모이고, 나가기 메뉴가 없어요 */
  ended?: boolean;
};

/* ── 알림 설정 ─────────────────────────────────────────────────────── */

export const NOTIFY_KINDS = ['reminder', 'team', 'notice'] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];
export const NOTIFY_CHANNELS = ['pc', 'app', 'email'] as const;
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];

export const NOTIFY_KIND_INFO: Record<NotifyKind, { label: string; description: string; required?: boolean }> = {
  reminder: { label: '리마인드', description: '마감 알림 · 팀원이 보낸 리마인드', required: true },
  team: { label: '팀 활동', description: '수정 요청 · 보고 요청 · 댓글' },
  notice: { label: '공지 변경', description: '공지 등록 · 수정 · 단계 시작' },
};
export const NOTIFY_CHANNEL_LABEL: Record<NotifyChannel, string> = { pc: 'PC 푸시', app: '앱 푸시', email: '이메일' };

export const BADGE_MODES = ['count', 'dot', 'none'] as const;
export type BadgeMode = (typeof BADGE_MODES)[number];
export const BADGE_MODE_INFO: Record<BadgeMode, { label: string; description?: string }> = {
  count: { label: '숫자로 표시', description: '안 읽은 알람 수를 숫자로 표시해요' },
  dot: { label: '점으로 표시', description: '개수 없이 빨간 점만 표시해요' },
  none: { label: '표시 안 함' },
};

export const REMIND_TIMINGS = ['1h', '3h', 'morning'] as const;
export type RemindTiming = (typeof REMIND_TIMINGS)[number];
export const REMIND_TIMING_LABEL: Record<RemindTiming, string> = {
  '1h': '마감 1시간 전',
  '3h': '마감 3시간 전',
  morning: '당일 아침 9시',
};

/** 방해 금지 시간 선택지: 00:00 ~ 23:00, 1시간 단위 */
export const DND_HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

export type NotificationPrefs = {
  /** 종류별로 받을 곳. 알림센터는 항상 켜져 있어서 여기엔 없어요 */
  channels: Record<NotifyKind, Record<NotifyChannel, boolean>>;
  badge: BadgeMode;
  toast: boolean;
  sound: boolean;
  remindAt: RemindTiming[];
  dnd: { on: boolean; start: string; end: string };
};

/* ── 날짜 ──────────────────────────────────────────────────────────── */

/** 2026.10.02 */
export function formatDot(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

/* ── 시연용 데이터 (Storybook · weonit.kr) ───────────────────────────── */

/** Figma 시안의 알림 설정 값 */
export const demoNotificationPrefs: NotificationPrefs = {
  channels: {
    reminder: { pc: true, app: true, email: true },
    team: { pc: true, app: true, email: false },
    notice: { pc: false, app: true, email: false },
  },
  badge: 'count',
  toast: false,
  sound: false,
  remindAt: ['1h', 'morning'],
  dnd: { on: true, start: '00:00', end: '08:00' },
};

export function getDemoProfile(): SettingsProfile {
  const user = getCurrentUser();
  return {
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    // DB에 비밀번호 변경일이 아직 없어서 시안 값을 써요
    passwordChangedAt: '2026-10-02T12:00:00+09:00',
    loginMethod: '이메일',
  };
}

/**
 * 내가 속한 팀을 참여 프로젝트로 바꿔요. 팀에는 기간이 따로 없어서
 * 시작 = 팀을 만든 날, 끝 = 그 팀 마일스톤의 마지막 마감일로 보여줘요.
 */
export function getDemoProjects(): SettingsProject[] {
  return getMyTeams().map((team) => {
    const ends = milestones.filter((m) => m.teamId === team.id).map((m) => m.endAt).sort();
    return {
      id: team.id,
      name: team.name,
      memberCount: getTeamMembers(team.id).length,
      startAt: team.createdAt,
      endAt: ends[ends.length - 1],
    };
  });
}

/** Figma '종료된 프로젝트' 예시. DB에 종료 상태가 아직 없어서 Storybook에서만 붙여 봐요 */
export const demoEndedProject: SettingsProject = {
  id: 'ended-ux-study',
  name: '2026 1학기 UX 스터디',
  memberCount: 5,
  startAt: '2026-03-02T00:00:00+09:00',
  endAt: '2026-06-20T00:00:00+09:00',
  ended: true,
};
