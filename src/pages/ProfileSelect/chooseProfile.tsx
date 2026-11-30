import type { Root } from 'react-dom/client';
import { currentEmail, DEMO_AVATARS, setCurrentUserId, teamMembers, teams, users } from '../../mocks/db';
import { ProfileSelect, type ProfileOption } from './ProfileSelect';

// 시연용 '누구로 들어갈지' 고르기. 로그인이 생기면 이 파일과 ProfileSelect 화면을 지워요.
// 기억은 이메일로 해요 (로컬 더미는 u1, Supabase는 uuid라 id가 달라서)
const STORAGE_KEY = 'weon:demo-profile';

/** 기억해 둔 이메일. 예전 이메일(seoyun@ 등)로 기억했으면 새 이메일로 읽어요 */
const read = () => {
  try {
    const email = localStorage.getItem(STORAGE_KEY);
    return email && currentEmail(email);
  } catch { return null; }
};

/** 고른 사람을 잊어요. 다음에 화면을 열면 다시 고르는 화면이 떠요 (설정 > 로그아웃) */
export function forgetProfile() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* 저장소를 못 쓰면 무시 */ }
}

/** 고를 수 있는 사람: 시연용 사진이 있는 MIDU 4명 (팀장 먼저, 나머지는 DEMO_AVATARS 순서) */
function options(): ProfileOption[] {
  const midu = teams.find((t) => t.slug === 'midu' || t.name === 'MIDU');
  return Object.keys(DEMO_AVATARS).flatMap((email) => {
    const user = users.find((u) => u.email === email);
    if (!user) return [];
    const role = teamMembers.find((m) => m.teamId === midu?.id && m.userId === user.id)?.role;
    return [{ email, name: user.name, role: `MIDU ${role === 'leader' ? '팀장' : '팀원'}`, avatarUrl: user.avatarUrl, leader: role === 'leader' }];
  })
    // 팀장 먼저
    .sort((a, b) => Number(b.leader) - Number(a.leader))
    .map(({ leader: _leader, ...option }) => option);
}

/**
 * 데이터를 받아온 뒤, 화면 모듈을 불러오기 전에 불러요 (각 진입점 main.tsx).
 * 기억해 둔 사람이 있으면 그 사람으로 바로 넘어가고, 없으면 고르는 화면을 그린 뒤 고를 때까지 기다려요.
 */
export function chooseProfile(root: Root): Promise<void> {
  const stored = users.find((u) => u.email === read());
  if (stored) {
    setCurrentUserId(stored.id);
    return Promise.resolve();
  }
  const list = options();
  // 고를 사람을 못 찾으면(데이터가 다를 때) 기본 유저로 그냥 들어가요
  if (list.length === 0) return Promise.resolve();

  return new Promise((resolve) => {
    root.render(
      <ProfileSelect
        profiles={list}
        onSelect={(email) => {
          try { localStorage.setItem(STORAGE_KEY, email); } catch { /* 저장소를 못 쓰면 이번만 이 사람으로 */ }
          setCurrentUserId(users.find((u) => u.email === email)!.id);
          resolve();
        }}
      />,
    );
  });
}
