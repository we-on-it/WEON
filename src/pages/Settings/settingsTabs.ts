// 스켈레톤이 데이터를 받기 전에 읽어도 되도록 src/mocks를 import하지 않아요.

/** Figma 순서: 내 정보 · 참여 프로젝트 · 알림 설정 · 계정 */
export const SETTINGS_TABS = ['profile', 'projects', 'notifications', 'account'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
export const SETTINGS_TAB_LABEL: Record<SettingsTab, string> = {
  profile: '내 정보',
  projects: '참여 프로젝트',
  notifications: '알림 설정',
  account: '계정',
};
