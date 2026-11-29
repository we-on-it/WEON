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

/** 팀을 만드는 함수. 화면은 DB에 저장(teamApi.ts의 createTeamInDb), 스토리는 목 데이터(createMockTeam) */
export type CreateTeam = (values: TeamCreateValues) => Promise<CreatedTeam>;

/** 이미 만든 팀의 정보를 고치는 함수 (2단계 [이전] → 고치고 다시 [다음]). id · 초대 링크는 그대로예요 */
export type UpdateTeam = (team: CreatedTeam) => Promise<void>;

/** 초대 링크 앞부분. 뒤에 초대 코드 7자리가 붙어요 */
export const INVITE_LINK_PREFIX = 'weon.kr/invite/';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** 초대 코드 7자리 (헷갈리는 0 · O · 1 · l · I 제외) */
function randomInviteCode(length = 7): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

/** 목 데이터: 팀 id와 초대 링크를 새로 만들어요 */
export const createMockTeam: CreateTeam = async (values) => ({
  ...values,
  id: crypto.randomUUID(),
  inviteLink: `${INVITE_LINK_PREFIX}${randomInviteCode()}`,
});

/** 목 데이터: 고칠 곳이 없어서 아무것도 안 해요 */
export const updateMockTeam: UpdateTeam = async () => {};

/** 팀 프로필 글자: 이름 첫 글자 (앞뒤 공백 무시, 영문은 대문자). 예: "MIDU" → "M", "캡스톤" → "캡" */
export function getTeamInitial(name: string): string {
  const first = Array.from(name.trim())[0] ?? '';
  return first.toUpperCase();
}
