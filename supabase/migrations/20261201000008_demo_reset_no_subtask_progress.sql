-- ⚠️ 시연용: 이미 시드가 들어간 DB에서 세부 태스크가 없는 태스크의 진행률을 0으로 되돌린다.
-- 진행률은 세부 태스크 완료 비율로만 정해지는데 (refresh_task_progress), 세부 태스크가 없는 데모 태스크에는
-- 시드에서 손으로 넣은 숫자(30~70)가 남아 있었어요. 완료한 태스크(100)는 건드리지 않아요.
-- 여러 번 실행해도 결과가 같고, 빈 DB(시드 전)에서는 바뀌는 줄이 없어요 (seed.sql에도 0으로 들어 있음).

update tasks t
set progress = 0
where t.status <> 'done'
  and t.progress <> 0
  and not exists (select 1 from subtasks s where s.task_id = t.id);
