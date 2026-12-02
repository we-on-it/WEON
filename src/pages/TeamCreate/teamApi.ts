// 새 팀 프로젝트 모달이 팀을 DB(teams, migrations/20261129000012)에 만들고 고치는 함수.
// Supabase 데이터로 보고 있을 때만 DB에 쓰고, 로컬 더미 데이터(Storybook 등)면 목 데이터로 대신해요.
import { supabase } from '../../lib/supabase';
import { CURRENT_USER_ID, teamMembers, teams } from '../../mocks/db';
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
    course: values.course,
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
    name: row.name, course: row.course, description: row.course || local.description, color: row.color, accent: row.accent, startDate: row.start_date, endDate: row.end_date,
  });
};

export type TeamInfo = { name: string; course: string };

/** 팀 설정 > 팀 관리에서 팀 이름 · 수업/소속 저장. 수업/소속은 팀 홈 제목 아래 한 줄 소개로 보여요 */
export async function saveTeamInfoInDb(id: string, info: TeamInfo): Promise<void> {
  if (isLoadedFromSupabase()) {
    const { error } = await supabase.from('teams').update({ name: info.name, course: info.course }).eq('id', id);
    if (error) throw new Error('팀 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  const local = teams.find((t) => t.id === id);
  if (local) Object.assign(local, { name: info.name, course: info.course, description: info.course || local.description });
}

/**
 * ⚠️ 시연용: 지금 프로필이 그 팀의 팀장이면 어느 기기에서든 지워요 (migrations/20261201000017).
 * 서버가 팀장인지 다시 확인하고, 아니면 null을 돌려줘요. 로그인 기능이 생기면 delete_team()으로 되돌려요.
 */
export async function deleteTeamInDb(id: string): Promise<void> {
  if (!isLoadedFromSupabase()) throw new Error('서버에 연결한 뒤 팀을 삭제해 주세요.');
  const { data, error } = await supabase.rpc('delete_team_as_leader', { p_team: id, p_profile: CURRENT_USER_ID });
  if (error) throw new Error('팀을 삭제하지 못했어요. 잠시 후 다시 시도해 주세요.');
  if (data !== id) throw new Error('팀장만 팀을 삭제할 수 있어요. 이미 삭제된 팀이면 새로고침해 확인해 주세요.');
}
