-- 담당자 없이 태스크를 만들 수 있게 한다 (새 태스크 팝업의 '담당자 없음').
--   · tasks.assignee_id를 비워 둘 수 있게
--   · 추가 · 고치기 규칙: 담당자가 있을 때만 그 팀 팀원인지 확인
--   · 댓글 알림: 담당자가 없으면 보내지 않음
-- 다시 실행해도 오류가 없어요.

-- 1. 칸
alter table tasks alter column assignee_id drop not null;

-- 2. 로그인 사용자 규칙 (20261129000007과 같고, 담당자 없음만 허용)
drop policy if exists "tasks_insert" on tasks;
create policy "tasks_insert" on tasks for insert to authenticated
  with check (
    created_by = current_profile_id()
    and is_team_member(team_id)
    and (assignee_id is null or is_member_of(team_id, assignee_id))
  );

drop policy if exists "tasks_update" on tasks;
create policy "tasks_update" on tasks for update to authenticated
  using (is_team_member(team_id))
  with check (is_team_member(team_id) and (assignee_id is null or is_member_of(team_id, assignee_id)));

-- 3. ⚠️ 시연용 로그인 없는 규칙 (20261129000009 · 20261201000002와 같고, 담당자 없음만 허용)
drop policy if exists "demo_anon_insert" on tasks;
create policy "demo_anon_insert" on tasks for insert to anon
  with check ((assignee_id is null or is_member_of(team_id, assignee_id)) and is_member_of(team_id, created_by));

drop policy if exists "demo_anon_update" on tasks;
create policy "demo_anon_update" on tasks for update to anon
  using (true)
  with check (assignee_id is null or is_member_of(team_id, assignee_id));

-- 4. 댓글 알림: 담당자가 없으면 알림 없이 댓글 수만 늘린다 (20261201000001과 같음)
create or replace function on_task_comment_added() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k      tasks%rowtype;
  author text;
begin
  update tasks set comment_count = comment_count + 1, updated_at = now() where id = new.task_id
  returning * into k;
  if activity_skipped() or k.id is null or k.assignee_id is null
     or new.author_id is null or new.author_id = k.assignee_id then
    return new;
  end if;
  select name into author from profiles where id = new.author_id;
  insert into notifications (user_id, team_id, task_id, actor_id, type, message, detail)
  values (
    k.assignee_id, k.team_id, k.id, new.author_id,
    (case new.kind when 'revision_request' then 'revision_request' else 'comment' end)::notification_type,
    coalesce(author, '팀원') || '님이 ‘' || k.title || '’에 '
      || case new.kind when 'revision_request' then '수정을 요청했어요' else '댓글을 남겼어요' end,
    new.body
  );
  return new;
end;
$$;

-- ── 되돌리기 ──────────────────────────────────────────
-- 담당자 없는 태스크를 먼저 정리한 뒤: alter table tasks alter column assignee_id set not null;
-- 규칙은 20261129000007 · 20261129000009 · 20261201000002의 정의로 다시 만들기
