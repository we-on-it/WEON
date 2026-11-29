-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 마일스톤 기간(시작 · 끝)을 고칠 수 있게 연다.
-- 쓰는 곳: 팀 프로젝트 > 전체 일정 타임라인에서 마일스톤 막대를 끌어 옮기거나 양 끝을 끌어 기간을 바꿀 때.
-- 고칠 수 있는 칸은 start_at · end_at 두 개뿐이다. 이름 · 유형 · 팀은 계속 못 고치고, 지우기도 막혀 있다.
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant update (start_at, end_at) on milestones to anon;
create policy "demo_anon_update_dates" on milestones for update to anon
  using (true)
  with check (end_at >= start_at);

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_update_dates" on milestones; revoke update (start_at, end_at) on milestones from anon;
