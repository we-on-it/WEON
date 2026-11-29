-- 태스크 상세 화면(Figma 893:23066)과 결과물 제출 팝업(Figma 454:20384)에 필요한 활동 종류.
-- enum 값 추가는 같은 트랜잭션 안에서 바로 쓸 수 없어서 이 파일에서는 추가만 한다.
-- 다음 파일(20261201000001_task_detail.sql)을 이 파일 다음에 따로 실행한다.

alter type activity_kind add value if not exists 'task_reported';  -- 진행 상황 보고
alter type activity_kind add value if not exists 'task_submitted'; -- 결과물 제출
alter type activity_kind add value if not exists 'task_deleted';   -- 태스크 삭제
