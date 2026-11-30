-- ⚠️ 시연용: 히스토리에서 '팀원'(누가 했는지 모름)으로 보이는 기록에 실제 팀원 이름을 채운다.
-- 왜 비어 있나: 사이트에 로그인이 없어서 활동 트리거의 current_profile_id()가 null이에요.
-- 규칙(실제로 누른 사람이 아니라 '그럴 법한 사람'이에요):
--   · 태스크 기록 → 그 태스크 담당자
--   · 태스크가 아닌 기록(일정 · 마일스톤 추가, 지운 태스크 등) → 그 팀 팀장
-- 로그인 기능이 생기면 current_profile_id()가 실제 사람을 넣으니 2번 트리거는 지워도 돼요 (아래 '되돌리기').
-- 다시 실행해도 오류가 없어요.

-- 0. 미리 보기 (바뀔 기록과 들어갈 이름. 실행 전에 확인용)
-- select a.created_at, a.kind, a.title, coalesce(assignee.name, leader.name) as actor
-- from activities a
-- left join tasks t on t.id = a.task_id
-- left join profiles assignee on assignee.id = t.assignee_id
-- left join team_members tm on tm.team_id = a.team_id and tm.role = 'leader'
-- left join profiles leader on leader.id = tm.user_id
-- where a.actor_id is null
-- order by a.created_at desc;

-- 1. 지금 비어 있는 기록 채우기
update activities a set actor_id = t.assignee_id
from tasks t
where a.actor_id is null and a.task_id = t.id;

update activities a set actor_id = tm.user_id
from team_members tm
where a.actor_id is null and tm.team_id = a.team_id and tm.role = 'leader';

-- 2. 앞으로 생길 기록도 같은 규칙으로 (로그인 없이 사이트에서 바꿔도 이름이 남게)
create or replace function fill_activity_actor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.actor_id is null and new.task_id is not null then
    select assignee_id into new.actor_id from tasks where id = new.task_id;
  end if;
  if new.actor_id is null then
    select user_id into new.actor_id from team_members
    where team_id = new.team_id and role = 'leader' limit 1;
  end if;
  return new;
end $$;

drop trigger if exists fill_activity_actor on activities;
create trigger fill_activity_actor before insert on activities
  for each row execute function fill_activity_actor();

-- ── 되돌리기 (채운 이름은 그대로 남아요) ──────────────────
-- drop trigger fill_activity_actor on activities; drop function fill_activity_actor();
