-- 태스크 관리 화면(나의 태스크 > 태스크 관리)에서 쓰는 태스크 활동 정보.
-- src/mocks/types.ts의 Task.subtasks · commentCount · fileCount · updatedAt · submittedAt와 같다.
alter table tasks
  add column subtask_done  smallint check (subtask_done >= 0),
  add column subtask_total smallint check (subtask_total >= 0),
  add column comment_count integer not null default 0 check (comment_count >= 0),
  add column file_count    integer not null default 0 check (file_count >= 0),
  add column updated_at    timestamptz,   -- 마지막으로 내용이 바뀐 시각. null이면 '업데이트 없음'
  add column submitted_at  timestamptz,   -- 결과물을 제출한 시각 (완료 태스크)
  add check ((subtask_done is null) = (subtask_total is null)),
  add check (subtask_done is null or subtask_done <= subtask_total);
