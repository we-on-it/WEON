-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 일정을 DB에 추가할 수 있게 연다.
-- 쓰는 곳: 팀 프로젝트 > 전체 일정 · 나의 태스크 > 나의 일정의 '새로 만들기'(종류: 일정) · 캘린더 칸의 '+'.
-- 추가만 연다. 고치기 · 지우기는 계속 막혀 있다. 팀 일정만 되고, 만든 사람이 그 팀 팀원이어야 한다.
-- 추가하면 activities 트리거(on_event_created)가 히스토리에 '일정 추가'를 남긴다.
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant insert on events to anon;
drop policy if exists "demo_anon_insert" on events;
create policy "demo_anon_insert" on events for insert to anon
  with check (team_id is not null and is_member_of(team_id, created_by));

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_insert" on events; revoke insert on events from anon;
