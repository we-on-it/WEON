-- AI 생성(새 태스크 팝업의 설명·세부 태스크) 하루 호출 횟수.
-- 로그인 없이 Edge Function을 열어 두는 동안 요금이 새지 않게 전체 하루 횟수를 셉니다.
-- 브라우저(anon·authenticated)는 읽지도 쓰지도 못하고, Edge Function이 service_role로만 부릅니다.

create table public.ai_usage (
  day date primary key,
  count integer not null default 0
);

alter table public.ai_usage enable row level security;
-- 정책을 만들지 않아서 anon·authenticated는 아무것도 못 해요

-- 오늘(한국 시간) 횟수를 1 늘리고, 한도 안이면 true
create function public.ai_usage_take(max_per_day integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
begin
  insert into ai_usage (day, count)
  values ((now() at time zone 'Asia/Seoul')::date, 1)
  on conflict (day) do update set count = ai_usage.count + 1
  returning count into used;
  return used <= max_per_day;
end;
$$;

revoke execute on function public.ai_usage_take(integer) from public, anon, authenticated;
grant execute on function public.ai_usage_take(integer) to service_role;
