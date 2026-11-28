-- 새 태스크 팝업(Figma 454:18958 '개인 -> 새 태스크')을 저장하는 데 필요한 변경.
--   1. 마일스톤은 같은 팀 것만 연결하고, 태스크마다 꼭 있어야 한다
--   2. 마감일은 꼭 있어야 한다
--   3. 태스크 설명 칸
--   4. 세부 태스크를 개수가 아니라 항목별로 저장한다 (subtasks 테이블)
--   5. 담당자는 그 팀 팀원만
-- 시드가 이미 들어간 DB면 마일스톤 없던 시드 태스크 6개와 세부 태스크 개수를 이 파일이 옮겨 준다.
-- 시드가 아닌 태스크 중 마일스톤·마감일이 없는 것이 있으면 1-3·2에서 멈추니, 먼저 채운 뒤 실행한다.

-- ── 1. 마일스톤 ───────────────────────────────────────

-- 1-1. 예전 시드에서 마일스톤이 없던 태스크 6개를 마일스톤에 붙인다.
--      새 마일스톤 2개(캡스톤 '중간 점검', 졸준위 '전시 준비')를 먼저 만든다.
--      시드 팀이 없는 빈 DB(시드 전)면 아무것도 안 하고, 이미 있으면 건너뛴다.
insert into milestones (id, team_id, type, name, start_at, end_at, progress)
select v.* from (values
  ('00000000-0000-0000-0004-000000000005'::uuid, '00000000-0000-0000-0002-000000000002'::uuid, 'presentation'::milestone_type, '중간 점검', '2026-11-18T00:00:00+09:00'::timestamptz, '2026-11-18T23:59:00+09:00'::timestamptz, 0::smallint),
  ('00000000-0000-0000-0004-000000000006'::uuid, '00000000-0000-0000-0002-000000000003'::uuid, 'research'::milestone_type, '전시 준비', '2026-11-02T00:00:00+09:00'::timestamptz, '2026-11-20T23:59:00+09:00'::timestamptz, 40::smallint)
) as v (id, team_id, type, name, start_at, end_at, progress)
where exists (select 1 from teams where teams.id = v.team_id)
on conflict (id) do nothing;

update tasks set milestone_id = '00000000-0000-0000-0004-000000000004' where id = '00000000-0000-0000-0005-000000000003' and milestone_id is null; -- 프로토타입 플로우 수정 → 중간 발표
update tasks set milestone_id = '00000000-0000-0000-0004-000000000003' where id = '00000000-0000-0000-0005-000000000005' and milestone_id is null; -- 디자인 토큰 스토리북 정리 → 프로토타입
update tasks set milestone_id = '00000000-0000-0000-0004-000000000003' where id = '00000000-0000-0000-0005-000000000007' and milestone_id is null; -- 일정 API 설계 → 프로토타입
update tasks set milestone_id = '00000000-0000-0000-0004-000000000005' where id = '00000000-0000-0000-0005-000000000009' and milestone_id is null; -- 중간 점검 보고서 초안 → 중간 점검
update tasks set milestone_id = '00000000-0000-0000-0004-000000000006' where id = '00000000-0000-0000-0005-000000000011' and milestone_id is null; -- 전시장 대관 견적 받기 → 전시 준비
update tasks set milestone_id = '00000000-0000-0000-0004-000000000006' where id = '00000000-0000-0000-0005-000000000012' and milestone_id is null; -- 참여 학생 명단 확정 → 전시 준비

-- 1-2. 태스크의 마일스톤은 같은 팀 것만. (milestone_id, team_id)를 함께 참조한다.
--      태스크가 남아 있는 마일스톤은 지울 수 없다 (태스크를 다른 마일스톤으로 옮긴 뒤 지운다).
alter table milestones add constraint milestones_id_team_id_key unique (id, team_id);
alter table tasks drop constraint tasks_milestone_id_fkey;
alter table tasks add constraint tasks_milestone_same_team_fkey
  foreign key (milestone_id, team_id) references milestones (id, team_id) on delete restrict;

-- 1-3. 마일스톤은 꼭 있어야 한다. 예전 check (milestone_id is null or team_id is not null)는 의미가 없어져 지운다
alter table tasks alter column milestone_id set not null;
alter table tasks drop constraint if exists tasks_check;

-- ── 2. 마감일 필수 ───────────────────────────────────
alter table tasks alter column due_at set not null;

-- ── 3. 태스크 설명 ───────────────────────────────────
alter table tasks add column description text not null default '';

-- ── 4. 세부 태스크 ───────────────────────────────────
create table subtasks (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references tasks (id) on delete cascade,
  title      text not null,                -- 예) 인터랙션 시나리오 정리
  detail     text,                         -- 두 번째 줄 (예: 상태 변경·모달 전환 흐름 5개). 없으면 한 줄만 보임
  position   smallint not null default 0,  -- 목록 순서 (⋮⋮로 끌어서 바꿈). 작을수록 위
  done       boolean not null default false,
  created_at timestamptz not null default now()
);
create index subtasks_task_id_position_idx on subtasks (task_id, position);

-- 이미 시드가 들어간 DB면, 지우기 전 개수 칸에 있던 시드 세부 태스크를 항목으로 옮긴다 (seed.sql과 같은 줄).
-- 시드 전 빈 DB면 아무것도 안 한다.
insert into subtasks (id, task_id, title, detail, position, done)
select v.* from (values
  ('00000000-0000-0000-0007-000000000001'::uuid, '00000000-0000-0000-0005-000000000001'::uuid, '인터뷰 녹취 정리', '5명 · 회당 40분', 0, true),
  ('00000000-0000-0000-0007-000000000002', '00000000-0000-0000-0005-000000000001', '핵심 발언 뽑기', null, 1, true),
  ('00000000-0000-0000-0007-000000000003', '00000000-0000-0000-0005-000000000001', '페인포인트 분류', '어피니티 다이어그램', 2, true),
  ('00000000-0000-0000-0007-000000000004', '00000000-0000-0000-0005-000000000001', '결과 문서 공유', null, 3, true),
  ('00000000-0000-0000-0007-000000000005', '00000000-0000-0000-0005-000000000016', '도입부 작성', null, 0, false),
  ('00000000-0000-0000-0007-000000000006', '00000000-0000-0000-0005-000000000016', '문제 정의 파트', '인터뷰 결과 인용', 1, false),
  ('00000000-0000-0000-0007-000000000007', '00000000-0000-0000-0005-000000000016', '해결안 파트', null, 2, false),
  ('00000000-0000-0000-0007-000000000008', '00000000-0000-0000-0005-000000000016', '예상 질문 정리', 'Q&A 5개', 3, false),
  ('00000000-0000-0000-0007-000000000009', '00000000-0000-0000-0005-000000000015', '메인 화면 목업', null, 0, true),
  ('00000000-0000-0000-0007-000000000010', '00000000-0000-0000-0005-000000000015', '태스크 관리 화면 목업', null, 1, true),
  ('00000000-0000-0000-0007-000000000011', '00000000-0000-0000-0005-000000000015', '새 태스크 팝업 목업', '필수 항목 · AI 추천 표시', 2, false),
  ('00000000-0000-0000-0007-000000000012', '00000000-0000-0000-0005-000000000015', '다크 모드 확인', null, 3, false),
  ('00000000-0000-0000-0007-000000000013', '00000000-0000-0000-0005-000000000015', '팀 리뷰 반영', null, 4, false),
  ('00000000-0000-0000-0007-000000000014', '00000000-0000-0000-0005-000000000010', '시안 3종 정리', null, 0, false),
  ('00000000-0000-0000-0007-000000000015', '00000000-0000-0000-0005-000000000010', '팀 공유용 링크 만들기', null, 1, false),
  ('00000000-0000-0000-0007-000000000016', '00000000-0000-0000-0005-000000000010', '피드백 받기', '단톡방 투표', 2, false)
) as v (id, task_id, title, detail, position, done)
where exists (select 1 from tasks where tasks.id = v.task_id)
on conflict (id) do nothing;

-- 개수는 이제 subtasks에서 센다. 개수 칸은 지운다 (seed.sql의 개수는 subtasks 줄로 옮김)
alter table tasks
  drop column subtask_done,
  drop column subtask_total;

-- 그 태스크의 팀원인지 (RLS 안에서 tasks를 다시 조회하므로 security definer로 뺀다)
create function is_task_member(k uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tasks where id = k and is_team_member(team_id))
$$;

grant select, insert, update, delete on subtasks to authenticated;
alter table subtasks enable row level security;

-- 세부 태스크: 그 태스크를 볼 수 있는 팀원이면 누구나 보고 고친다 (태스크와 같은 규칙)
create policy "subtasks_select" on subtasks for select to authenticated using (is_task_member(task_id));
create policy "subtasks_insert" on subtasks for insert to authenticated with check (is_task_member(task_id));
create policy "subtasks_update" on subtasks for update to authenticated using (is_task_member(task_id));
create policy "subtasks_delete" on subtasks for delete to authenticated using (is_task_member(task_id));

-- ⚠️ 시연용: 로그인 없이 읽기 (migrations/20261129000001과 같이, 로그인 생기면 되돌리기)
grant select on subtasks to anon;
create policy "demo_anon_read" on subtasks for select to anon using (true);
-- 되돌리기: drop policy "demo_anon_read" on subtasks; revoke select on subtasks from anon;

-- ── 5. 담당자는 그 팀 팀원만 ──────────────────────────
create function is_member_of(t uuid, p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = t and user_id = p)
$$;

drop policy "tasks_insert" on tasks;
create policy "tasks_insert" on tasks for insert to authenticated
  with check (
    created_by = current_profile_id()
    and is_team_member(team_id)
    and is_member_of(team_id, assignee_id)
  );

drop policy "tasks_update" on tasks;
create policy "tasks_update" on tasks for update to authenticated
  using (is_team_member(team_id))
  with check (is_team_member(team_id) and is_member_of(team_id, assignee_id));
