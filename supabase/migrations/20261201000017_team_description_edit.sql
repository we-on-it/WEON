-- 팀 설정 > 팀 관리에서 '설명'(teams.description)도 고칠 수 있게 한다.
-- ⚠️ 시연용: 로그인 없이 팀 정보 수정 (20261129000012_team_create.sql의 demo_anon_update 정책을 그대로 쓴다).
--   이름 · 수업/소속(name, course)은 이미 고칠 수 있고, 여기서는 description 칸만 연다.
-- 이 SQL을 실행하기 전에는 화면이 이름 · 수업/소속만 저장하고 "설명은 서버 준비 후 저장" 안내를 띄운다.

grant update (description) on teams to anon;

-- ── 되돌리기 ──────────────────────────────────────────
-- revoke update (description) on teams from anon;
