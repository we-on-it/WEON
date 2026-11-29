-- ⚠️ 시연용: 이미 시드가 들어간 DB의 데모 MIDU 팀을 새 팀 모달에서 수업/소속 "MIDU UI/UX 소학회"로 만든 팀처럼 맞춘다.
-- 팀 홈 한 줄 소개는 course가 있으면 course를 보여줘요 (src/mocks/loadFromSupabase.ts).
-- 같은 값으로 덮어쓰기만 해서 여러 번 실행해도 결과가 같고, 빈 DB(시드 전)에서는 바뀌는 줄이 없어요 (seed.sql에 이미 들어 있음).
-- 다른 팀은 건드리지 않아요.

update teams
set course = 'MIDU UI/UX 소학회'
where id = '00000000-0000-0000-0002-000000000001';
