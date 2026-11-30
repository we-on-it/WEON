// 새 팀 프로젝트 모달이 팀을 DB(teams, migrations/20261129000012)에 만들고 고치는 함수.
// Supabase 데이터로 보고 있을 때만 DB에 쓰고, 로컬 더미 데이터(Storybook 등)면 목 데이터로 대신해요.
import { createClient } from '@supabase/supabase-js';
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../../lib/supabase';
import { CURRENT_USER_ID, teamMembers, teams, users } from '../../mocks/db';
import { isLoadedFromSupabase } from '../../mocks/loadFromSupabase';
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

/** 팀을 DB에 만들어요. 만든 사람(지금 유저)은 DB 트리거가 팀장으로 넣어요 */
export const createTeamInDb: CreateTeam = async (values) => {
  if (!isLoadedFromSupabase()) return createMockTeam(values);

  const { data, error } = await supabase
    .from('teams')
    .insert({ ...toRow(values), created_by: CURRENT_USER_ID })
    .select('id, slug, color, accent, invite_code, created_at')
    .single();
  if (error) throw new Error(`팀을 만들지 못했어요: ${error.message}`);

  // 지금 화면의 로컬 데이터에도 넣어, 다시 그릴 때 사이드바 등에 보이게
  teams.push({
    id: data.id,
    slug: data.slug,
    name: values.name,
    // 팀 홈 제목 아래 한 줄 소개 = 수업/소속 (비어 있으면 한 줄 소개가 안 보여요)
    description: values.course,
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
    name: row.name, description: row.course, color: row.color, accent: row.accent, startDate: row.start_date, endDate: row.end_date,
  });
};

/** 삭제는 DB의 delete_team()이 해요 (migrations/20261201000013). 로그인 세션이 그 팀 팀장인지 함수가 검사하고, 태스크를 먼저 지운 뒤 팀을 지워요 */
export async function deleteTeamInDb(id: string, password?: string): Promise<void> {
  if (!isLoadedFromSupabase()) throw new Error('서버에 연결한 뒤 팀을 삭제해 주세요.');
  let client = supabase;
  if (password) {
    const email = users.find(user => user.id === CURRENT_USER_ID)?.email;
    if (!email) throw new Error('선택한 프로필의 이메일을 확인할 수 없어요.');
    // 시연 프로필의 일반 조회 세션과 삭제용 인증을 분리해요.
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storageKey: 'weon-team-delete', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw new Error('팀장 계정 인증에 실패했어요. 등록된 계정과 비밀번호를 확인해 주세요.');
  }
  const { data: actor, error: identityError } = await client.rpc('current_profile_id');
  if (identityError || actor !== CURRENT_USER_ID) throw new Error('선택한 팀장 프로필에 연결된 계정으로 인증해 주세요.');

  const { error } = await client.rpc('delete_team', { p_team_id: id });
  if (error?.message === '팀을 찾지 못했어요') throw new Error('팀이 이미 삭제되었어요. 새로고침해 확인해 주세요.');
  if (error?.message === '팀장만 팀을 삭제할 수 있어요') throw new Error('팀장만 팀을 삭제할 수 있어요.');
  if (error) throw new Error('팀을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
}
