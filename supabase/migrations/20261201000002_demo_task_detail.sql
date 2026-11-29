-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 태스크 상세 화면이 DB에 저장되게 연다.
--   · 태스크: 상태 · 핵심 · 수정 팝업 칸 고치기, 지우기
--   · 세부 태스크: 체크 · 추가 · 수정 팝업에서 고치기 · 지우기
--   · 댓글: 보기 · 달기 (쓴 사람이 그 팀 팀원이어야 함)
--   · 첨부 · 보고 · 제출: 보기, 보고하기 · 제출하기 함수 부르기 (함수가 팀원인지 확인함)
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant update (title, status, progress, is_core, assignee_id, milestone_id, due_at, description, updated_at), delete on tasks to anon;
create policy "demo_anon_update" on tasks for update to anon
  using (true)
  with check (is_member_of(team_id, assignee_id));
create policy "demo_anon_delete" on tasks for delete to anon using (true);

grant update (title, detail, position, done), delete on subtasks to anon;
create policy "demo_anon_update" on subtasks for update to anon using (true) with check (true);
create policy "demo_anon_delete" on subtasks for delete to anon using (true);

grant select, insert on task_comments to anon;
create policy "demo_anon_read" on task_comments for select to anon using (true);
create policy "demo_anon_insert" on task_comments for insert to anon
  with check (exists (select 1 from tasks t where t.id = task_id and is_member_of(t.team_id, author_id)));

grant select on task_attachments, task_reports, task_submissions to anon;
create policy "demo_anon_read" on task_attachments for select to anon using (true);
create policy "demo_anon_read" on task_reports for select to anon using (true);
create policy "demo_anon_read" on task_submissions for select to anon using (true);

grant execute on function submit_task_report(uuid, uuid[], text, text, uuid) to anon;
grant execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid) to anon;

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_update" on tasks; drop policy "demo_anon_delete" on tasks;
-- revoke update (title, status, progress, is_core, assignee_id, milestone_id, due_at, description, updated_at), delete on tasks from anon;
-- drop policy "demo_anon_update" on subtasks; drop policy "demo_anon_delete" on subtasks;
-- revoke update (title, detail, position, done), delete on subtasks from anon;
-- drop policy "demo_anon_read" on task_comments; drop policy "demo_anon_insert" on task_comments;
-- revoke select, insert on task_comments from anon;
-- drop policy "demo_anon_read" on task_attachments; drop policy "demo_anon_read" on task_reports; drop policy "demo_anon_read" on task_submissions;
-- revoke select on task_attachments, task_reports, task_submissions from anon;
-- revoke execute on function submit_task_report(uuid, uuid[], text, text, uuid) from anon;
-- revoke execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid) from anon;
