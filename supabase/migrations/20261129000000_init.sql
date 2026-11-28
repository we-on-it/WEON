-- WEON 초기 스키마
-- src/mocks/types.ts의 테이블을 그대로 옮김. 컬럼은 snake_case, 날짜는 timestamptz.
-- Supabase 대시보드 > SQL Editor에 붙여넣어 실행하거나 `supabase db push`로 적용한다.

-- ── enum ──────────────────────────────────────────────
create type team_accent as enum ('teal', 'orange', 'purple', 'pink');
create type team_role as enum ('leader', 'member');
create type milestone_type as enum ('research', 'production', 'presentation');
create type task_status as enum ('todo', 'in_progress', 'done');
create type notification_type as enum (
  'report_request',    -- 자료 보고 요청
  'revision_request',  -- 수정 요청
  'nudge',             -- 찌르기
  'deadline_reminder', -- 마감 리마인드
  'task_assigned',     -- 태스크 배정
  'event_created',     -- 일정 추가
  'team_invite'        -- 팀 초대
);

-- ── 유저 (User) ────────────────────────────────────────
-- 로그인 계정(auth.users)과 따로 둔다. 시드 데이터는 로그인 계정 없이도 들어가고,
-- 가입하면 auth_user_id로 연결된다.
create table profiles (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  name         text not null,
  email        text not null unique,
  avatar_url   text, -- null이면 이름 첫 글자로 아바타 표시
  created_at   timestamptz not null default now()
);

-- ── 팀 (Team) ──────────────────────────────────────────
create table teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text not null default '',
  color       text not null default 'var(--fill-brand)', -- 캘린더·태그 구분용 semantic 변수명
  accent      team_accent not null default 'teal',        -- 팀 배지·사이드바 프로젝트 색
  created_by  uuid references profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ── 팀 멤버 (TeamMember) ───────────────────────────────
create table team_members (
  team_id   uuid not null references teams (id) on delete cascade,
  user_id   uuid not null references profiles (id) on delete cascade,
  role      team_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index team_members_user_id_idx on team_members (user_id);

-- ── 일정 (ScheduleEvent) ───────────────────────────────
-- team_id가 null이면 개인 일정
create table events (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid references teams (id) on delete cascade,
  title      text not null,
  start_at   timestamptz not null,
  end_at     timestamptz, -- null이면 시각만 있는 일정(마감 등)
  all_day    boolean not null default false,
  created_by uuid not null references profiles (id) on delete cascade,
  check (end_at is null or end_at >= start_at)
);
create index events_team_id_start_at_idx on events (team_id, start_at);

-- ── 마일스톤 (Milestone) ───────────────────────────────
create table milestones (
  id       uuid primary key default gen_random_uuid(),
  team_id  uuid not null references teams (id) on delete cascade,
  type     milestone_type not null,
  name     text not null,
  start_at timestamptz not null,
  end_at   timestamptz not null,
  progress smallint not null default 0 check (progress between 0 and 100),
  check (end_at >= start_at)
);
create index milestones_team_id_idx on milestones (team_id);

-- ── 태스크 (Task) ──────────────────────────────────────
-- team_id가 null이면 개인 태스크
create table tasks (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid references teams (id) on delete cascade,
  milestone_id uuid references milestones (id) on delete set null,
  title        text not null,
  status       task_status not null default 'todo',
  progress     smallint not null default 0 check (progress between 0 and 100),
  siren        boolean not null default false, -- 중요한 태스크 맨 위로
  assignee_id  uuid not null references profiles (id) on delete cascade,
  due_at       timestamptz,
  created_by   uuid not null references profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  check (milestone_id is null or team_id is not null)
);
create index tasks_team_id_idx on tasks (team_id);
create index tasks_assignee_id_idx on tasks (assignee_id);

-- ── 알림 (Notification) ────────────────────────────────
create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles (id) on delete cascade, -- 받는 사람
  team_id    uuid references teams (id) on delete cascade,
  task_id    uuid references tasks (id) on delete cascade,
  type       notification_type not null,
  message    text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_id_created_at_idx on notifications (user_id, created_at desc);

-- ── 헬퍼 함수 ──────────────────────────────────────────
-- RLS 정책 안에서 team_members를 다시 조회하면 무한 재귀가 나서 security definer로 뺀다.

/** 지금 로그인한 계정의 profiles.id */
create function current_profile_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from profiles where auth_user_id = auth.uid()
$$;

create function is_team_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from team_members where team_id = t and user_id = current_profile_id()
  )
$$;

create function is_team_leader(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from team_members
    where team_id = t and user_id = current_profile_id() and role = 'leader'
  )
$$;

/** 나와 같은 팀에 있는 사람인지 */
create function shares_team_with(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from team_members a
    join team_members b on a.team_id = b.team_id
    where a.user_id = current_profile_id() and b.user_id = p
  )
$$;

-- ── 트리거 ────────────────────────────────────────────

-- 가입하면 profiles를 만든다. 같은 이메일의 시드 프로필이 있으면 그 프로필에 연결한다.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update profiles set auth_user_id = new.id where email = new.email and auth_user_id is null;
  if not found then
    insert into profiles (auth_user_id, name, email)
    values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)), new.email);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 팀을 만든 사람을 팀장으로 넣는다.
create function handle_new_team() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into team_members (team_id, user_id, role)
    values (new.id, new.created_by, 'leader')
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_team_created
  after insert on teams
  for each row execute function handle_new_team();

-- ── API 접근 권한 ─────────────────────────────────────
-- 프로젝트 설정의 'Grant API access to new tables automatically'와 상관없이 앱에서 읽고 쓸 수 있게 직접 준다.
-- 로그인한 사람(authenticated)만. 실제로 어떤 행을 볼 수 있는지는 아래 RLS가 정한다.
grant usage on schema public to authenticated;
grant select, insert, update, delete
  on profiles, teams, team_members, events, milestones, tasks, notifications
  to authenticated;

-- ── RLS (접근 권한) ────────────────────────────────────
-- 기본은 전부 막고, 내 팀 데이터와 내 개인 데이터만 열어 준다.
alter table profiles      enable row level security;
alter table teams         enable row level security;
alter table team_members  enable row level security;
alter table events        enable row level security;
alter table milestones    enable row level security;
alter table tasks         enable row level security;
alter table notifications enable row level security;

-- 유저: 나 자신과 같은 팀 사람만 보이고, 내 프로필만 고친다
create policy "profiles_select" on profiles for select to authenticated
  using (id = current_profile_id() or shares_team_with(id));
create policy "profiles_update" on profiles for update to authenticated
  using (id = current_profile_id()) with check (id = current_profile_id());

-- 팀: 멤버만 보고, 누구나 만들 수 있고, 팀장만 고치고 지운다
-- (만든 사람 조건은 insert 직후 returning으로 새 팀을 바로 돌려받기 위해 필요)
create policy "teams_select" on teams for select to authenticated
  using (is_team_member(id) or created_by = current_profile_id());
create policy "teams_insert" on teams for insert to authenticated
  with check (created_by = current_profile_id());
create policy "teams_update" on teams for update to authenticated
  using (is_team_leader(id));
create policy "teams_delete" on teams for delete to authenticated
  using (is_team_leader(id));

-- 팀 멤버: 같은 팀이면 보고, 팀장만 넣고 빼고 역할을 바꾼다. 본인은 스스로 나갈 수 있다
create policy "team_members_select" on team_members for select to authenticated
  using (is_team_member(team_id));
create policy "team_members_insert" on team_members for insert to authenticated
  with check (is_team_leader(team_id));
create policy "team_members_update" on team_members for update to authenticated
  using (is_team_leader(team_id));
create policy "team_members_delete" on team_members for delete to authenticated
  using (is_team_leader(team_id) or user_id = current_profile_id());

-- 일정: 팀 일정은 팀원이, 개인 일정은 본인만
create policy "events_select" on events for select to authenticated
  using (case when team_id is null then created_by = current_profile_id() else is_team_member(team_id) end);
create policy "events_insert" on events for insert to authenticated
  with check (
    created_by = current_profile_id()
    and (team_id is null or is_team_member(team_id))
  );
create policy "events_update" on events for update to authenticated
  using (created_by = current_profile_id() or (team_id is not null and is_team_leader(team_id)));
create policy "events_delete" on events for delete to authenticated
  using (created_by = current_profile_id() or (team_id is not null and is_team_leader(team_id)));

-- 마일스톤: 팀원이 보고, 팀장이 관리
create policy "milestones_select" on milestones for select to authenticated
  using (is_team_member(team_id));
create policy "milestones_insert" on milestones for insert to authenticated
  with check (is_team_leader(team_id));
create policy "milestones_update" on milestones for update to authenticated
  using (is_team_leader(team_id));
create policy "milestones_delete" on milestones for delete to authenticated
  using (is_team_leader(team_id));

-- 태스크: 팀 태스크는 팀원 누구나 보고 고친다(진행률 갱신 등). 개인 태스크는 본인만
create policy "tasks_select" on tasks for select to authenticated
  using (case when team_id is null then assignee_id = current_profile_id() else is_team_member(team_id) end);
create policy "tasks_insert" on tasks for insert to authenticated
  with check (
    created_by = current_profile_id()
    and case when team_id is null then assignee_id = current_profile_id() else is_team_member(team_id) end
  );
create policy "tasks_update" on tasks for update to authenticated
  using (case when team_id is null then assignee_id = current_profile_id() else is_team_member(team_id) end);
create policy "tasks_delete" on tasks for delete to authenticated
  using (created_by = current_profile_id() or (team_id is not null and is_team_leader(team_id)));

-- 알림: 받은 사람만 보고 읽음 처리한다. 같은 팀 사람에게만 보낼 수 있다(찌르기·요청)
create policy "notifications_select" on notifications for select to authenticated
  using (user_id = current_profile_id());
create policy "notifications_update" on notifications for update to authenticated
  using (user_id = current_profile_id());
create policy "notifications_delete" on notifications for delete to authenticated
  using (user_id = current_profile_id());
create policy "notifications_insert" on notifications for insert to authenticated
  with check (team_id is not null and is_team_member(team_id) and shares_team_with(user_id));
