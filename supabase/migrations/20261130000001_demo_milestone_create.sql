-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 마일스톤을 DB에 추가할 수 있게 연다.
-- 쓰는 곳: 팀 홈 '시작하기' [완료]의 마일스톤 · 전체 일정 '새로 만들기'에서 종류를 마일스톤으로 고른 것.
-- 추가만 연다. 고치기 · 지우기는 계속 막혀 있다. 추가하면 activities 트리거가 '마일스톤 추가'를 남긴다 (작성자는 '팀원').
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

grant insert on milestones to anon;
create policy "demo_anon_insert" on milestones for insert to anon
  with check (exists (select 1 from teams where teams.id = team_id));

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_insert" on milestones; revoke insert on milestones from anon;
