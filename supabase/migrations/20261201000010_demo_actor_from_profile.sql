-- ⚠️ 시연용: 히스토리에 '프로필 선택 화면에서 고른 사람'을 남긴다.
-- 20261201000007_demo_activity_actor는 로그인이 없어 비어 있는 등록자를 '그럴 법한 사람'(담당자 · 팀장)으로 채웠어요.
-- 이제 시연에서 누구로 들어갈지 고르니, 사이트가 그 사람을 함께 보내고 트리거가 그걸 먼저 써요.
--   · 태스크 고치기 · 상태 바꾸기 → tasks.updated_by (사이트가 저장할 때마다 고른 사람으로 보냄)
--   · 마일스톤 추가 → milestones.created_by
-- 보낸 사람이 없으면 예전처럼 담당자 → 팀장 순서로 채워요. 20261201000007 다음에 실행해요.
-- 로그인 기능이 생기면 current_profile_id()가 실제 사람을 넣으니 아래 '되돌리기'를 실행해도 돼요.
-- 다시 실행해도 오류가 없어요.

-- 1. 누가 마지막으로 고쳤는지 / 누가 만들었는지 칸
alter table tasks add column if not exists updated_by uuid references profiles (id) on delete set null;
alter table milestones add column if not exists created_by uuid references profiles (id) on delete set null;

-- 로그인 없이(anon) 태스크 고치기는 칸마다 열어 뒀으니(20261201000002) 이 칸도 연다.
-- 마일스톤 추가는 표 전체로 열려 있어(20261130000001) 따로 열 필요가 없어요.
grant update (updated_by) on tasks to anon;

-- 2. 태스크 기록: 고친 사람 → 담당자 → 팀장
create or replace function fill_activity_actor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.actor_id is null and new.task_id is not null then
    select coalesce(updated_by, assignee_id) into new.actor_id from tasks where id = new.task_id;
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

-- 3. 마일스톤 추가 기록: 로그인한 사람 → 만든 사람
create or replace function log_milestone_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  insert into activities (team_id, actor_id, kind, title)
  values (new.team_id, coalesce(current_profile_id(), new.created_by), 'milestone_created', new.name);
  return new;
end;
$$;

-- ── 되돌리기 (칸과 이미 남은 이름은 그대로 둬요) ──────────
-- revoke update (updated_by) on tasks from anon;
-- 그리고 20261201000007_demo_activity_actor.sql의 2번(fill_activity_actor)을 다시 실행
