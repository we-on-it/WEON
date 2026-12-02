// 새 팀 프로젝트 모달이 팀을 DB(teams, migrations/20261129000012)에 만들고 고치는 함수.
// Supabase 데이터로 보고 있을 때만 DB에 쓰고, 로컬 더미 데이터(Storybook 등)면 목 데이터로 대신해요.
import { supabase } from '../../lib/supabase';
import { CURRENT_USER_ID, teamMembers, teams } from '../../mocks/db';
import { isLoadedFromSupabase, teamIntro } from '../../mocks/loadFromSupabase';
import {
  createMockTeam,
  INVITE_LINK_PREFIX,
  updateMockTeam,
  type CreatedTeam,
  type CreateTeam,
  type TeamCreateValues,
  type UpdateTeam,
} from './team';

/** 날짜칸(로컬 날짜)을 DB date 문자열로. toISOString은 UTC라 하루 밀릴 수 있어서 직접 만들어요 */
function toDateString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 모달 값 → teams 칸 (insert · update 공통) */
function toRow(v: TeamCreateValues) {
  return {
    name: v.name,
    course: v.course,
    start_date: toDateString(v.startDate),
    end_date: toDateString(v.endDate),
    member_count: v.memberCount,
    accent: v.color,
    // 캘린더·태그 구분 색도 고른 팀 색으로
    color: `var(--accent-foreground-${v.color})`,
  };
}

const creatorKey = (teamId: string) => `weon:team-creator:${CURRENT_USER_ID}:${teamId}`;

/** 팀을 DB에 만들어요. 만든 사람(지금 유저)은 DB 트리거가 팀장으로 넣어요 */
export const createTeamInDb: CreateTeam = async (values) => {
  if (!isLoadedFromSupabase()) return createMockTeam(values);

  const proof = crypto.randomUUID();
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  const row = { ...toRow(values), created_by: CURRENT_USER_ID };
  const insertTeam = (fields: typeof row & { creator_proof_hash?: string }) => supabase
    .from('teams')
    .insert(fields)
    .select('id, slug, color, accent, invite_code, created_at')
    .single();
  const first = await insertTeam({ ...row, creator_proof_hash: hash });
  // 마이그레이션 전에는 새 칸을 모르는 요청이 저장되기 전에 거절돼요.
  const missingProofColumn = (first.error?.code === 'PGRST204' || first.error?.code === '42703')
    && first.error.message.includes('creator_proof_hash');
  const { data, error } = missingProofColumn ? await insertTeam(row) : first;
  if (error) throw new Error(`팀을 만들지 못했어요: ${error.message}`);

  if (!missingProofColumn) {
    try { localStorage.setItem(creatorKey(data.id), proof); } catch { /* 저장소가 차단되면 인증된 팀장 세션으로 삭제해요. */ }
  }

  // 지금 화면의 로컬 데이터에도 넣어, 다시 그릴 때 사이드바 등에 보이게
  teams.push({
    id: data.id,
    slug: data.slug,
    name: values.name,
    // 팀 홈 제목 아래 한 줄 소개 = 수업/소속 (비어 있으면 한 줄 소개가 안 보여요)
    description: values.course,
    course: values.course,
    about: '',
    color: data.color,
    accent: data.accent,
    startDate: toDateString(values.startDate),
    endDate: toDateString(values.endDate),
    createdAt: data.created_at,
  });
  teamMembers.push({ teamId: data.id, userId: CURRENT_USER_ID, role: 'leader', joinedAt: data.created_at });

  return { ...values, id: data.id, inviteLink: `${INVITE_LINK_PREFIX}${data.invite_code}` };
};

/** 이미 만든 팀의 정보를 DB에서 고쳐요 (id · 초대 코드는 그대로) */
export const updateTeamInDb: UpdateTeam = async (team: CreatedTeam) => {
  if (!isLoadedFromSupabase()) return updateMockTeam(team);

  const row = toRow(team);
  const { error } = await supabase.from('teams').update(row).eq('id', team.id);
  if (error) throw new Error(`팀 정보를 고치지 못했어요: ${error.message}`);

  const local = teams.find((t) => t.id === team.id);
  // 2단계에서 [이전]으로 돌아가 수업/소속을 고쳐도 한 줄 소개에 바로 반영되게 description도 같이
  if (local) Object.assign(local, {
    name: row.name, course: row.course, description: teamIntro(row.course, local.about), color: row.color, accent: row.accent, startDate: row.start_date, endDate: row.end_date,
  });
};

export type TeamInfo = { name: string; course: string; about: string };

/**
 * 팀 설정 > 팀 관리에서 팀 이름 · 수업/소속 · 설명 저장.
 * 설명(description) 칸은 migrations/20261201000017 실행 전이면 시연 프로필이 고칠 수 없어서,
 * 그때는 이름 · 수업/소속만 저장하고 { aboutSaved: false }를 돌려줘요.
 */
export async function saveTeamInfoInDb(id: string, info: TeamInfo): Promise<{ aboutSaved: boolean }> {
  let aboutSaved = true;
  if (isLoadedFromSupabase()) {
    const base = { name: info.name, course: info.course };
    let { error } = await supabase.from('teams').update({ ...base, description: info.about }).eq('id', id);
    if (error?.code === '42501') {
      aboutSaved = false;
      ({ error } = await supabase.from('teams').update(base).eq('id', id));
    }
    if (error) throw new Error('팀 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  const local = teams.find((t) => t.id === id);
  if (local) {
    const about = aboutSaved ? info.about : local.about ?? '';
    Object.assign(local, { name: info.name, course: info.course, about, description: teamIntro(info.course, about) });
  }
  return { aboutSaved };
}

/** 로그인한 팀장은 RLS, 시연 프로필은 팀 생성 브라우저의 증명과 서버 팀장 역할을 확인해요. */
export async function deleteTeamInDb(id: string): Promise<void> {
  if (!isLoadedFromSupabase()) throw new Error('서버에 연결한 뒤 팀을 삭제해 주세요.');
  let proof: string | null = null;
  try { proof = localStorage.getItem(creatorKey(id)); } catch { /* 로그인 세션 경로를 사용해요. */ }
  if (proof) {
    const { data, error } = await supabase.rpc('delete_team_as_creator', {
      p_team: id, p_profile: CURRENT_USER_ID, p_proof: proof,
    });
    if (error) throw new Error('팀을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
    if (data === id) {
      try { localStorage.removeItem(creatorKey(id)); } catch { /* 서버에서는 이미 삭제됐어요. */ }
      return;
    }
  }
  const { data: actor, error: identityError } = await supabase.rpc('current_profile_id');
  if (identityError || actor !== CURRENT_USER_ID) throw new Error('이 브라우저에서 팀 생성 기록을 확인할 수 없어요. 이 팀에 연결된 팀장 계정의 인증이 필요해요.');

  const { error } = await supabase.rpc('delete_team', { p_team_id: id });
  if (error?.message === '팀을 찾지 못했어요') throw new Error('팀이 이미 삭제되었어요. 새로고침해 확인해 주세요.');
  if (error?.message === '팀장만 팀을 삭제할 수 있어요') throw new Error('팀장만 팀을 삭제할 수 있어요.');
  if (error) throw new Error('팀을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
}
