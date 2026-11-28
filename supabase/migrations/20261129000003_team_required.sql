-- 일정·태스크는 모두 팀 소속 (src/mocks/types.ts의 ScheduleEvent.teamId · Task.teamId가 필수).
-- 개인 일정·개인 태스크를 없애고 events · tasks의 team_id를 not null로 바꾼다.
--
-- 기존 RLS 정책의 `team_id is null` 분기는 이제 타지 않을 뿐 결과는 같아서 그대로 둔다.
-- tasks의 check (milestone_id is null or team_id is not null)도 항상 참이 되어 그대로 둔다.

-- 팀이 없는 줄(예전 시드의 토익 시험 · 토익 모의고사)을 지운다
delete from events where team_id is null;
delete from tasks  where team_id is null;

alter table events alter column team_id set not null;
alter table tasks  alter column team_id set not null;
