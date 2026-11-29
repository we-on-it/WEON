// 팀 프로젝트 홈의 공지 바 → 팀 공지 화면에 넘길 데이터.
// ⚠️ 공지 테이블이 Supabase에 아직 없어서, 시연용 공지(noticeData.ts)를 쓰거나 홈의 공지 한 줄을 공지 한 개로 바꿔 보여줘요.
import { CURRENT_USER_ID } from '../../mocks/db';
import { getTeamMembers } from '../../mocks/queries';
import { NOTICE_TEAM_ID, demoNoticeMembers, demoNotices, type Notice, type NoticeMember } from '../TeamNotice/noticeData';
import type { Project } from './projectData';

/** 시연용 공지 묶음(noticeData)이 있는 팀인지. DB로 보면 팀 id가 uuid라 이름(MIDU)으로도 맞춰 봐요 */
const isDemoNoticeTeam = (project: Project) => project.id === NOTICE_TEAM_ID || project.name === 'MIDU';

export function noticeMembersFor(project: Project): NoticeMember[] {
  if (project.id === NOTICE_TEAM_ID) return demoNoticeMembers;
  const members = getTeamMembers(project.id)
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'leader' ? -1 : 1))
    .map(({ id, name, avatarUrl, role }) => ({ id, name, avatarUrl, role }));
  return members.length ? members : demoNoticeMembers;
}

/** 처음 보여줄 공지 목록 */
export function initialNoticesFor(project: Project, today: string): Notice[] {
  if (isDemoNoticeTeam(project)) return demoNotices;
  if (!project.notice) return [];
  const leader = noticeMembersFor(project).find((m) => m.role === 'leader');
  return [
    {
      id: `home-notice-${project.id}`,
      title: project.notice,
      body: '',
      authorId: leader?.id ?? CURRENT_USER_ID,
      createdAt: `${today}T09:00:00+09:00`,
      pinned: true,
      requestConfirm: false,
      confirmedBy: [],
      files: [],
    },
  ];
}

/** 홈 공지 바에 보여줄 한 줄: 고정 공지 → 최신 공지 순 */
export function headlineOf(notices: Notice[]): string | undefined {
  const sorted = [...notices].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  return sorted[0]?.title;
}
