-- 새 태스크 팝업의 '프로젝트 핵심 태스크예요' 체크박스.
-- 팀 공통 값이다: 한 사람이 켜면 그 팀원 모두에게 핵심 태스크로 보인다.
-- (본인만 보는 중요 표시는 사이렌 `siren`. 둘은 따로다)
-- 고치는 권한은 tasks_update 정책을 그대로 따른다 (그 팀 팀원 누구나).
alter table tasks add column is_core boolean not null default false;
