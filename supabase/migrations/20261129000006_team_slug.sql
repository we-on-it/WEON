-- 팀 주소용 짧은 이름 (예: weonit.kr/team-project-home/?team=capstone).
-- uuid를 주소에 그대로 쓰면 너무 길어서, 주소에는 slug를 쓴다.
-- 새로 만드는 팀은 일단 8자리 임의 문자열을 받는다 (팀 만들기 화면이 생기면 팀 이름으로 정하게 바꾸기).

alter table teams
  add column slug text not null unique default substr(md5(gen_random_uuid()::text), 1, 8)
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- 시드 팀은 읽기 좋은 이름으로
update teams set slug = 'midu'      where id = '00000000-0000-0000-0002-000000000001';
update teams set slug = 'capstone'  where id = '00000000-0000-0000-0002-000000000002';
update teams set slug = 'grad-show' where id = '00000000-0000-0000-0002-000000000003';
