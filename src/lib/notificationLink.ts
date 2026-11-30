import { getMyTeams } from '../mocks/queries';
import type { Notification, NotificationType } from '../mocks/types';

/** 태스크 상세에 들어온 곳. 사이드바가 이 메뉴를 켜요 (task/App.tsx) */
export type TaskFrom = 'notifications' | 'my-tasks';

/**
 * 알림 종류 → 태스크 상세에서 먼저 보여 줄 곳.
 * 보고 요청 · 찌르기는 진행 상황 보고(#report), 수정 요청 · 댓글은 댓글(#comments),
 * 나머지 태스크 알림은 태스크 상세 맨 위로 가요
 */
const TASK_SECTION: Partial<Record<NotificationType, string>> = {
  report_request: '#report',
  nudge: '#report',
  revision_request: '#comments',
  comment: '#comments',
  deadline_reminder: '',
  deadline_extension: '',
  task_assigned: '',
};

/** 팀 프로젝트 홈 주소 (tab: 팀 프로젝트 홈 탭 slug, 홈 탭이면 생략) */
const teamHref = (teamId: string, tab?: string) => {
  const slug = getMyTeams().find((t) => t.id === teamId)?.slug;
  const query = new URLSearchParams();
  if (slug) query.set('team', slug);
  if (tab) query.set('tab', tab);
  const qs = query.toString();
  return `team-project-home/${qs ? `?${qs}` : ''}`;
};

/**
 * 알림을 눌렀을 때 갈 주소. 사이트 루트 기준 경로라 앞에 '../'(하위 화면) 같은 base를 붙여 써요.
 * - 태스크 알림 → 그 태스크 상세 (종류에 따라 보고 · 댓글 위치로)
 * - 일정 추가 → 그 팀의 전체 일정 탭
 * - 팀 초대 → 그 팀 프로젝트 홈
 * 갈 곳을 모르면 null
 */
export function notificationHref(n: Notification, from: TaskFrom, base = '../'): string | null {
  const section = TASK_SECTION[n.type];
  if (section !== undefined && n.taskId) {
    return `${base}task/?id=${encodeURIComponent(n.taskId)}&from=${from}${section}`;
  }
  if (!n.teamId) return null;
  if (n.type === 'event_created') return base + teamHref(n.teamId, 'schedule');
  return base + teamHref(n.teamId);
}
