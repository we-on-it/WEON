-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 팀장 프로필이면 어느 기기에서든 팀을 지울 수 있게 연다.
-- 쓰는 곳: 프로젝트 설정 > 팀 관리 > [팀 삭제]
-- 왜: 사이트에 실제 로그인이 없어서 delete_team()(로그인한 팀장만)은 늘 막히고,
--     delete_team_as_creator()(000014)는 팀을 만든 브라우저에 남긴 증명이 있어야 해서 다른 기기에서는 못 지웠다.
-- 확인하는 것: 넘겨받은 프로필이 그 팀의 팀장인지만 본다. 프로필 선택은 누구나 할 수 있으니 시연 링크를 아는 사람은 팀을 지울 수 있다.
-- 태스크를 먼저 지우고 팀을 지운다 (이유는 000013). 나머지는 cascade로 같이 지워진다.
-- 다시 실행해도 오류가 없게 만들었다. 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

create or replace function public.delete_team_as_leader(p_team uuid, p_profile uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.team_members m
    where m.team_id = p_team and m.user_id = p_profile and m.role = 'leader'
    for update;
  if not found then return null; end if;

  delete from public.tasks where team_id = p_team;
  delete from public.teams where id = p_team;
  return p_team;
end;
$$;
revoke all on function public.delete_team_as_leader(uuid, uuid) from public;
grant execute on function public.delete_team_as_leader(uuid, uuid) to anon, authenticated;

-- ── 되돌리기 ─────────────────────
-- drop function public.delete_team_as_leader(uuid, uuid);
