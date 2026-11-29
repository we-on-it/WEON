-- ⚠️ 시연용: 이미 시드가 들어간 DB의 날짜를 시연 기준일 2026-12-01 09:00(KST)에 맞춰 20일 뒤로 옮긴다.
-- 예전 시드는 2026-11-11 09:00을 '오늘'로 보고 짜여 있었다. 지금 seed.sql은 이미 옮긴 날짜라서,
-- 빈 DB(시드 전)에서는 아무것도 안 하고, 이미 옮긴 DB에서 다시 실행해도 아무것도 안 한다.
-- 시드 데이터(id가 00000000-0000-0000-으로 시작)와 시드 팀의 활동 기록만 옮긴다.

begin;

-- 태스크를 고쳐도 히스토리에 '태스크 수정'이 남지 않게 (migrations/20261129000010)
set local weon.skip_activity = 'on';

do $$
declare
  shift constant interval := interval '20 days';
  seed constant text := '00000000-0000-0000-%';
begin
  -- 예전 날짜 그대로인지 시드 태스크 하나로 확인 (사용자 인터뷰 결과 정리 · 마감 11/9 23:59)
  if not exists (
    select 1 from tasks
    where id = '00000000-0000-0000-0005-000000000001' and due_at = '2026-11-09T23:59:00+09:00'
  ) then
    raise notice '이미 옮겼거나 시드가 없어서 건너뛰어요';
    return;
  end if;

  update profiles set created_at = created_at + shift where id::text like seed;
  update teams set created_at = created_at + shift where id::text like seed;
  update team_members set joined_at = joined_at + shift where team_id::text like seed;
  update events set start_at = start_at + shift, end_at = end_at + shift where id::text like seed;
  update milestones set start_at = start_at + shift, end_at = end_at + shift where id::text like seed;
  update tasks set
    due_at = due_at + shift,
    created_at = created_at + shift,
    updated_at = updated_at + shift,
    submitted_at = submitted_at + shift
  where id::text like seed;
  update notifications set created_at = created_at + shift where id::text like seed;
  update activities set created_at = created_at + shift where team_id::text like seed;

  -- 문구 속 날짜
  update notifications set detail = '마감이 12/5 → 12/7로 바뀌었어요.'
  where id = '00000000-0000-0000-0006-000000000009';
  update activities set detail = '마감일을 12월 7일로 수정'
  where id = '00000000-0000-0000-0008-000000000005';
end $$;

commit;
