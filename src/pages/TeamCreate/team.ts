import type { TeamColor } from './TeamColorPicker';

/** 1단계에서 받는 팀 정보 */
export type TeamCreateValues = {
  /** 프로젝트 이름 (앞뒤 공백 제거) */
  name: string;
  /** 수업/소속 (앞뒤 공백 제거) */
  course: string;
  startDate: Date;
  endDate: Date;
  memberCount: number;
  color: TeamColor;
};

/** 만든 팀. 1단계 값 + id · 초대 링크 */
export type CreatedTeam = TeamCreateValues & {
  id: string;
  /** 초대 링크 (예: weon.kr/invite/k3Xa9Qm). 한 번 만들면 바뀌지 않아요 */
  inviteLink: string;
};

/** 팀을 만드는 함수. 지금은 목 데이터(createMockTeam), 나중에 서버 호출로 바꿔요 */
export type CreateTeam = (values: TeamCreateValues) => CreatedTeam;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** 초대 코드 7자리 (헷갈리는 0 · O · 1 · l · I 제외) */
function randomInviteCode(length = 7): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

/** 목 데이터: 팀 id와 초대 링크를 새로 만들어요 */
export const createMockTeam: CreateTeam = (values) => ({
  ...values,
  id: crypto.randomUUID(),
  inviteLink: `weon.kr/invite/${randomInviteCode()}`,
});

/** 팀 프로필 글자: 이름 첫 글자 (앞뒤 공백 무시, 영문은 대문자). 예: "MIDU" → "M", "캡스톤" → "캡" */
export function getTeamInitial(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  return first.toUpperCase();
}
