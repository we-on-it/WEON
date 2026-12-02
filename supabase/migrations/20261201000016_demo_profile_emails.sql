-- (번호를 15 → 16으로: 20261201000015_submission_document와 겹쳐서. 내용은 같아요)
-- 시연 계정 이메일을 이름에 맞춰 바꾼다 (헷갈리지 않게).
--   구유경 jiyu@ → yugyeong@ · 이시은 seoyun@ → sieun@ · 이지은 harin@ → jieun@ · 김민지 sua@ → minji@
-- 사이트 코드는 예전 · 새 이메일을 둘 다 같은 사람으로 읽어서(db.ts RENAMED_EMAILS) 실행 순서와 상관없이 안전해요.
-- 로그인 계정(Authentication > Users)은 이걸 실행한 뒤 새 이메일로 만드세요. 같은 이메일이면 프로필에 자동 연결돼요.
-- 다시 실행해도 오류가 없어요 (이미 바뀌었으면 아무것도 안 바뀜).

update profiles set email = 'yugyeong@weon.test' where email = 'jiyu@weon.test';
update profiles set email = 'sieun@weon.test'    where email = 'seoyun@weon.test';
update profiles set email = 'jieun@weon.test'    where email = 'harin@weon.test';
update profiles set email = 'minji@weon.test'    where email = 'sua@weon.test';

-- 확인
-- select name, email from profiles where email like '%@weon.test' order by name;
