-- 팀 프로젝트 홈 > 히스토리 탭의 활동 기록 `activities`
-- 태스크·일정·마일스톤이 DB에 들어가거나 바뀌면 트리거가 알아서 한 줄씩 남긴다. 앱은 읽기만 한다.
-- 역할 변경 수락·문서 등록은 아직 그 기능의 테이블이 없어서, 생기면 그쪽에서 이 테이블에 넣는다.
-- 기록은 고치거나 지우지 않는다 (팀이 지워지면 같이 지워짐).

create type activity_kind as enum (
  'task_created',         -- 태스크 추가
  'task_updated',         -- 태스크 수정 (제목·마감일·담당자·마일스톤·설명)
  'task_status_changed',  -- 상태 변경
  'event_created',        -- 일정 추가
  'milestone_created',    -- 마일스톤 추가
  'role_change_accepted', -- 역할 변경 수락
  'document_uploaded'     -- 문서 등록
);

create table activities (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references teams (id) on delete cascade,
  actor_id   uuid references profiles (id) on delete set null, -- 한 사람. 모르면 null ('팀원'으로 표시)
  task_id    uuid references tasks (id) on delete set null,     -- 태스크 활동이면 그 태스크
  kind       activity_kind not null,
  title      text not null,  -- 대상 이름 (태스크 제목, 일정 이름, 파일 이름 …)
  detail     text,           -- 두 번째 줄 (예: '시작 전 → 진행 중'). 없으면 null
  created_at timestamptz not null default now()
);
create index activities_team_id_created_at_idx on activities (team_id, created_at desc);

-- ── 접근 권한 ─────────────────────────────────────────
-- 팀원만 본다. 직접 넣는 건 '내가 한 일'만 (역할 변경 수락·문서 등록용). 수정·삭제는 없음
grant select, insert on activities to authenticated;
alter table activities enable row level security;

create policy "activities_select" on activities for select to authenticated
  using (is_team_member(team_id));
create policy "activities_insert" on activities for insert to authenticated
  with check (actor_id = current_profile_id() and is_team_member(team_id));

-- ⚠️ 시연용: 로그인 없이 읽기 (20261129000001과 같은 방식). 로그인 기능이 생기면 되돌리기
grant select on activities to anon;
create policy "demo_anon_read" on activities for select to anon using (true);
-- 되돌리기: drop policy "demo_anon_read" on activities; revoke select on activities from anon;

-- ── 자동 기록 트리거 ──────────────────────────────────
-- security definer라 RLS와 상관없이 기록된다.
-- seed.sql처럼 한꺼번에 넣을 때는 `set local weon.skip_activity = 'on'`으로 끌 수 있다.

create function activity_skipped() returns boolean
language sql stable as $$
  select coalesce(current_setting('weon.skip_activity', true), '') = 'on'
$$;

create function task_status_label(s task_status) returns text
language sql immutable as $$
  select case s when 'todo' then '시작 전' when 'in_progress' then '진행 중' else '완료' end
$$;

create function log_task_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  insert into activities (team_id, actor_id, task_id, kind, title, created_at)
  values (new.team_id, new.created_by, new.id, 'task_created', new.title, new.created_at);
  return new;
end;
$$;

create trigger on_task_created
  after insert on tasks
  for each row execute function log_task_created();

create function log_task_updated() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  changed text[] := '{}';
  detail  text;
begin
  if activity_skipped() then return new; end if;

  if new.status is distinct from old.status then
    insert into activities (team_id, actor_id, task_id, kind, title, detail)
    values (new.team_id, current_profile_id(), new.id, 'task_status_changed', new.title,
            task_status_label(old.status) || ' → ' || task_status_label(new.status));
  end if;

  if new.title is distinct from old.title then changed := changed || '제목'::text; end if;
  if new.due_at is distinct from old.due_at then changed := changed || '마감일'::text; end if;
  if new.assignee_id is distinct from old.assignee_id then changed := changed || '담당자'::text; end if;
  if new.milestone_id is distinct from old.milestone_id then changed := changed || '마일스톤'::text; end if;
  if new.description is distinct from old.description then changed := changed || '설명'::text; end if;
  if cardinality(changed) = 0 then return new; end if;

  -- 마감일만 바뀌었으면 '마감일을 11월 20일로 수정', 아니면 '제목 · 담당자 수정'
  if changed = array['마감일'] and new.due_at is not null then
    detail := '마감일을 ' || to_char(new.due_at at time zone 'Asia/Seoul', 'FMMM"월" FMDD"일"') || '로 수정';
  else
    detail := array_to_string(changed, ' · ') || ' 수정';
  end if;
  insert into activities (team_id, actor_id, task_id, kind, title, detail)
  values (new.team_id, current_profile_id(), new.id, 'task_updated', new.title, detail);
  return new;
end;
$$;

create trigger on_task_updated
  after update on tasks
  for each row execute function log_task_updated();

create function log_event_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  insert into activities (team_id, actor_id, kind, title)
  values (new.team_id, new.created_by, 'event_created', new.title);
  return new;
end;
$$;

create trigger on_event_created
  after insert on events
  for each row execute function log_event_created();

create function log_milestone_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  insert into activities (team_id, actor_id, kind, title)
  values (new.team_id, current_profile_id(), 'milestone_created', new.name);
  return new;
end;
$$;

create trigger on_milestone_created
  after insert on milestones
  for each row execute function log_milestone_created();

-- ── 이미 있는 태스크 ──────────────────────────────────
-- 이 마이그레이션 전에 들어간 태스크도 '태스크 추가' 기록을 남겨 둔다 (빈 DB면 아무것도 안 함)
insert into activities (team_id, actor_id, task_id, kind, title, created_at)
select team_id, created_by, id, 'task_created', title, created_at from tasks;
