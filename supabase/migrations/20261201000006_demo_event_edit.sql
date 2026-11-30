-- 일정 메모 칸 + ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 일정을 고치고 지우고, 마일스톤을 지울 수 있게 연다.
-- 쓰는 곳 (Figma Calendar Popup 1179:44966):
--   · 일정 팝오버(막대를 눌렀을 때) > 수정 · 삭제, 일정 수정 팝업 > 저장하기 · 삭제하기
--   · 캘린더 · 타임라인에서 일정을 끌어 다른 날로 옮기기
--   · 마일스톤 삭제 (연결된 태스크가 없을 때만. 있으면 화면에서 '삭제할 수 없어요'로 막고, DB 정책도 막는다)
-- 다시 실행해도 오류가 없게 만들었다. 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

-- 1. 일정 메모 (일정 추가 · 수정 팝업의 '메모')
alter table events add column if not exists memo text;

-- 2. 일정 고치기: 이름 · 시각 · 하루 종일 · 메모만. 팀 · 만든 사람은 못 바꾼다
grant update (title, start_at, end_at, all_day, memo) on events to anon;
drop policy if exists "demo_anon_update" on events;
create policy "demo_anon_update" on events for update to anon
  using (team_id is not null)
  with check (team_id is not null);

-- 3. 일정 지우기 (팀 일정만)
grant delete on events to anon;
drop policy if exists "demo_anon_delete" on events;
create policy "demo_anon_delete" on events for delete to anon
  using (team_id is not null);

-- 4. 마일스톤 지우기: 연결된 태스크가 없을 때만 (태스크는 꼭 마일스톤 하나에 속해야 한다)
grant delete on milestones to anon;
drop policy if exists "demo_anon_delete" on milestones;
create policy "demo_anon_delete" on milestones for delete to anon
  using (not exists (select 1 from tasks where tasks.milestone_id = milestones.id));

-- ── 되돌리기 (메모 칸은 남겨 둔다) ─────────────────────
-- drop policy "demo_anon_update" on events; revoke update (title, start_at, end_at, all_day, memo) on events from anon;
-- drop policy "demo_anon_delete" on events; revoke delete on events from anon;
-- drop policy "demo_anon_delete" on milestones; revoke delete on milestones from anon;
