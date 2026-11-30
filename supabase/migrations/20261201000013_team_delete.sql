-- 프로젝트 설정 > 팀 관리 > [팀 삭제]: 팀장이 팀을 통째로 지운다.
-- 팀을 바로 지우면 마일스톤 · 태스크가 함께 지워지는데, 태스크 → 마일스톤 참조가 `on delete restrict`라
-- 마일스톤이 먼저 지워지는 순서면 실패한다. 그래서 태스크를 먼저 지우고 팀을 지우는 함수로 묶는다.
-- 나머지(팀원 · 일정 · 마일스톤 · 알림 · 히스토리 · 문서 · 양식, 태스크의 세부 태스크 · 댓글 · 첨부)는 cascade로 같이 지워진다.
-- 로그인한 사람(팀장 비밀번호 인증)이 그 팀 팀장이어야 한다. 시연용 로그인 없이 부르기는 열지 않는다.
-- 다시 실행해도 오류가 없게 만들었다.

-- 처음 버전(p_actor로 로그인 없이 부르기)이 들어간 DB면 지운다
drop function if exists delete_team(uuid, uuid);

create or replace function delete_team(p_team_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  actor uuid := current_profile_id();
begin
  if not exists (select 1 from teams where id = p_team_id) then raise exception '팀을 찾지 못했어요'; end if;
  if actor is null or not exists (
    select 1 from team_members where team_id = p_team_id and user_id = actor and role = 'leader'
  ) then
    raise exception '팀장만 팀을 삭제할 수 있어요';
  end if;

  delete from tasks where team_id = p_team_id;
  delete from teams where id = p_team_id;
end;
$$;

revoke execute on function delete_team(uuid) from public, anon;
grant execute on function delete_team(uuid) to authenticated;
