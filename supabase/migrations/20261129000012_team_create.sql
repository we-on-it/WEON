-- 새 팀 프로젝트 모달(src/pages/TeamCreate)이 팀을 DB에 만들 수 있게 한다.
--   1. 모달 1단계에서 받는 값 칸: 수업/소속 · 시작일 · 최종 마감일 · 인원 수
--   2. 초대 코드 invite_code (초대 링크 weon.kr/invite/<코드>). 한 번 만들면 바뀌지 않는다
--   3. ⚠️ 시연용: 로그인 없이 팀 추가 · 정보 수정
-- 팀을 만든 사람은 init의 on_team_created 트리거가 팀장으로 넣는다.

-- ── 1. 팀 정보 칸 ────────────────────────────────────
-- 시드 팀은 기간 · 인원 수가 없어서 비워 둔다 (모달로 만드는 팀은 항상 채운다)
alter table teams
  add column course       text not null default '',
  add column start_date   date,
  add column end_date     date,
  add column member_count smallint check (member_count between 1 and 10),
  add constraint teams_period_check check (end_date >= start_date);

-- ── 2. 초대 코드 ─────────────────────────────────────
-- 7자리, 헷갈리는 0 · O · 1 · l · I는 뺀다 (src/pages/TeamCreate/team.ts의 목 데이터와 같은 규칙)
create function gen_invite_code() returns text
language sql volatile as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', 1 + floor(random() * 57)::int, 1),
    ''
  )
  from generate_series(1, 7)
$$;

-- 이미 있는 팀(시드)도 코드를 하나씩 받는다
alter table teams
  add column invite_code text not null unique default gen_invite_code()
  check (invite_code ~ '^[A-Za-z0-9]{7}$');

-- ── 3. ⚠️ 시연용: 로그인 없이 팀 추가 · 수정 ────────
-- 로그인 기능이 생기기 전까지 모달의 [다음]이 DB에 들어가게 연다. 삭제는 열지 않는다.
-- 고칠 수 있는 칸은 모달이 쓰는 칸만. slug · invite_code · created_by는 고칠 수 없다.
-- 추가 직후 새 팀을 돌려받는 건 demo_public_read의 demo_anon_read(select)가 맡는다.
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.
grant insert (name, course, start_date, end_date, member_count, color, accent, created_by) on teams to anon;
grant update (name, course, start_date, end_date, member_count, color, accent) on teams to anon;

create policy "demo_anon_insert" on teams for insert to anon
  with check (created_by is not null);
create policy "demo_anon_update" on teams for update to anon
  using (true) with check (true);

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_insert" on teams;
-- drop policy "demo_anon_update" on teams;
-- revoke insert (name, course, start_date, end_date, member_count, color, accent, created_by) on teams from anon;
-- revoke update (name, course, start_date, end_date, member_count, color, accent) on teams from anon;
