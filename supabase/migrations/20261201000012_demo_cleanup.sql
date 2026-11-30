-- ⚠️ 시연용: 시연 전에 테스트하다 남은 데이터를 정리한다. 여러 번 실행해도 같고, 빈 DB(시드 전)에서는 바뀌는 줄이 없어요.

-- 1. 일정 메모에 남은 테스트 글 지우기
update events set memo = null
where memo in ('아아아', '조형예술관 203호!!!');

-- 2. 끌어 옮기기 테스트로 11/11에 가 있는 '아이디어 발표'를 시드 날짜(11/26 하루 종일)로 되돌리기
update events
set start_at = '2026-11-26T00:00:00+09:00', end_at = null, all_day = true
where id = '00000000-0000-0000-0003-000000000002'
  and start_at <> '2026-11-26T00:00:00+09:00';

-- 3. 자동 저장으로 생긴 '최종 발표 자료' 임시 문서 2개 지우기 (자료실에 올린 문서는 건드리지 않아요)
delete from documents
where id in ('978e0360-8849-45b5-b704-0b3c415b2197', 'b8447bf4-25b1-4ed8-ada4-cebe381c254d')
  and in_library = false;

-- 4. 마일스톤 진행률을 그 마일스톤 태스크 진행률의 평균으로 (태스크가 없으면 0)
-- 시드에 손으로 넣은 숫자(사용자 인터뷰 70)가 남아 있었어요. 지금 화면은 이 칸을 쓰지 않아요.
update milestones m
set progress = coalesce((select round(avg(t.progress))::int from tasks t where t.milestone_id = m.id), 0)
where m.progress is distinct from coalesce((select round(avg(t.progress))::int from tasks t where t.milestone_id = m.id), 0);
