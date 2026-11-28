-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 새 태스크 팝업의 '만들기'가 DB에 저장되게 연다.
-- 태스크·세부 태스크 추가만 연다. 고치기·지우기는 계속 막혀 있다.
-- 추가할 때도 담당자·만든 사람이 그 팀 팀원이어야 한다 (로그인 사용자의 tasks_insert와 같은 규칙).
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant insert on tasks to anon;
create policy "demo_anon_insert" on tasks for insert to anon
  with check (is_member_of(team_id, assignee_id) and is_member_of(team_id, created_by));

grant insert on subtasks to anon;
create policy "demo_anon_insert" on subtasks for insert to anon
  with check (exists (select 1 from tasks where tasks.id = task_id));

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_insert" on tasks; revoke insert on tasks from anon;
-- drop policy "demo_anon_insert" on subtasks; revoke insert on subtasks from anon;
