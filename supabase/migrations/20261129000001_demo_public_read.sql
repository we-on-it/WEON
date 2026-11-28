-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 모든 테이블을 읽을 수 있게 연다.
-- 쓰기(추가·수정·삭제)는 열지 않는다. 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant usage on schema public to anon;
grant select
  on profiles, teams, team_members, events, milestones, tasks, notifications
  to anon;

create policy "demo_anon_read" on profiles      for select to anon using (true);
create policy "demo_anon_read" on teams         for select to anon using (true);
create policy "demo_anon_read" on team_members  for select to anon using (true);
create policy "demo_anon_read" on events        for select to anon using (true);
create policy "demo_anon_read" on milestones    for select to anon using (true);
create policy "demo_anon_read" on tasks         for select to anon using (true);
create policy "demo_anon_read" on notifications for select to anon using (true);

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_read" on profiles;
-- drop policy "demo_anon_read" on teams;
-- drop policy "demo_anon_read" on team_members;
-- drop policy "demo_anon_read" on events;
-- drop policy "demo_anon_read" on milestones;
-- drop policy "demo_anon_read" on tasks;
-- drop policy "demo_anon_read" on notifications;
-- revoke select on profiles, teams, team_members, events, milestones, tasks, notifications from anon;
