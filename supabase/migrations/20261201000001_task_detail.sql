-- 태스크 상세 화면(Figma 893:23066)과 결과물 제출 팝업(Figma 454:20384)에 필요한 변경.
-- 20261201000000_task_detail_enum.sql을 먼저 실행한 뒤 이 파일을 실행한다.
--   1. 댓글 `task_comments` (일반 댓글 · 수정 요청). 달리면 담당자에게 알림
--   2. 첨부 링크 `task_attachments` (진행 보고 · 결과물 제출 · 요청자가 붙인 링크). 파일 업로드는 없다
--   3. 진행 상황 보고 `task_reports` + 보고하기 함수 `submit_task_report`
--   4. 결과물 제출 `task_submissions` + 제출하기 함수 `submit_task_result`
--   5. 진행률은 세부 태스크 완료 비율로 자동 계산 (세부 태스크가 바뀌면 트리거가 다시 셈)
--   6. 활동 기록에 진행률 `progress` 칸 (태스크 상세 '진행 기록'의 40% 같은 숫자)
--   7. 핵심 태스크 지정·해제, 태스크 삭제도 히스토리에 남긴다
-- 댓글 수·첨부 수(tasks.comment_count · file_count)는 이제 실제 줄 수로 센다.

-- ── 1. 댓글 ───────────────────────────────────────────
create type comment_kind as enum (
  'comment',          -- 일반 댓글
  'revision_request'  -- 수정 요청 (담당자에게 수정 요청 알림이 가요)
);

create table task_comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references tasks (id) on delete cascade,
  author_id  uuid references profiles (id) on delete set null, -- 탈퇴하면 null ('팀원'으로 표시)
  kind       comment_kind not null default 'comment',
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index task_comments_task_id_created_at_idx on task_comments (task_id, created_at);

-- ── 2. 첨부 링크 ───────────────────────────────────────
create type attachment_source as enum (
  'report',     -- 진행 상황 보고의 중간 결과물 링크
  'submission', -- 결과물 제출
  'request'     -- 요청자가 붙인 자료
);

create table task_attachments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references tasks (id) on delete cascade,
  added_by   uuid references profiles (id) on delete set null,
  source     attachment_source not null,
  url        text not null check (url ~* '^https?://\S+$' and char_length(url) <= 2000),
  label      text check (label is null or char_length(label) <= 100), -- 보여줄 이름. 없으면 주소를 보여줘요
  created_at timestamptz not null default now()
);
create index task_attachments_task_id_idx on task_attachments (task_id, created_at);

-- ── 3. 진행 상황 보고 ──────────────────────────────────
create table task_reports (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks (id) on delete cascade,
  author_id   uuid references profiles (id) on delete set null,
  subtask_ids uuid[] not null default '{}', -- 이번 보고로 완료한 세부 태스크
  link        text check (link is null or link ~* '^https?://\S+$'),
  memo        text check (memo is null or char_length(memo) <= 100),
  progress    smallint not null check (progress between 0 and 100), -- 보고 직후 진행률
  created_at  timestamptz not null default now()
);
create index task_reports_task_id_idx on task_reports (task_id, created_at desc);

-- ── 4. 결과물 제출 ─────────────────────────────────────
create type ai_use_level as enum (
  'none',   -- 사용 안 함
  'idea',   -- 아이디어 참고
  'draft',  -- 초안 생성 후 수정
  'mostly'  -- 대부분 AI 생성
);

create table task_submissions (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references tasks (id) on delete cascade,
  author_id  uuid references profiles (id) on delete set null,
  result_url text not null check (result_url ~* '^https?://\S+$'),
  summary    text not null check (char_length(btrim(summary)) between 1 and 300),
  ai_use     ai_use_level not null,
  ai_tools   text check (ai_tools is null or char_length(ai_tools) <= 100),
  -- 출처 링크와 확인 결과. [{ "url": "https://…", "ok": true }]
  sources    jsonb not null default '[]' check (jsonb_typeof(sources) = 'array'),
  created_at timestamptz not null default now()
);
create index task_submissions_task_id_idx on task_submissions (task_id, created_at desc);

-- ── 6. 활동 기록의 진행률 ──────────────────────────────
-- 태스크 추가(0%) · 진행 보고 · 결과물 제출(100%)에만 넣어요. 나머지는 null ('—'로 표시)
alter table activities add column progress smallint check (progress is null or progress between 0 and 100);
update activities set progress = 0 where kind = 'task_created';

create or replace function log_task_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  insert into activities (team_id, actor_id, task_id, kind, title, progress, created_at)
  values (new.team_id, new.created_by, new.id, 'task_created', new.title, 0, new.created_at);
  return new;
end;
$$;

-- ── 시연용 데이터 (하이파이 목업 제작하기) ─────────────
-- 시드 알림(n6 · n10)과 같은 댓글, 중간 결과물 링크, 진행 보고 1건.
-- 시드 전 빈 DB면 아무것도 안 하고, 이미 있으면 건너뛴다. 트리거보다 먼저 넣어서 알림이 다시 가지 않는다
insert into task_comments (id, task_id, author_id, kind, body, created_at)
select v.* from (values
  ('00000000-0000-0000-0009-000000000001'::uuid, '00000000-0000-0000-0005-000000000015'::uuid, '00000000-0000-0000-0001-000000000006'::uuid, 'comment'::comment_kind, '필터 영역 좋습니다!', '2026-11-30T14:05:00+09:00'::timestamptz),
  ('00000000-0000-0000-0009-000000000002', '00000000-0000-0000-0005-000000000015', '00000000-0000-0000-0001-000000000005', 'revision_request', '버튼 위치가 IA랑 달라요. 상단 고정으로 맞춰 주세요.', '2026-11-30T22:14:00+09:00')
) as v (id, task_id, author_id, kind, body, created_at)
where exists (select 1 from tasks where tasks.id = v.task_id)
on conflict (id) do nothing;

insert into task_attachments (id, task_id, added_by, source, url, label, created_at)
select v.* from (values
  ('00000000-0000-0000-000a-000000000001'::uuid, '00000000-0000-0000-0005-000000000015'::uuid, '00000000-0000-0000-0001-000000000001'::uuid, 'report'::attachment_source, 'https://www.figma.com/file/hifi-mockup', null::text, '2026-11-30T14:20:00+09:00'::timestamptz),
  ('00000000-0000-0000-000a-000000000002', '00000000-0000-0000-0005-000000000015', '00000000-0000-0000-0001-000000000005', 'request', 'https://www.notion.so/weon/IA-v2', 'IA_v2', '2026-11-29T11:00:00+09:00')
) as v (id, task_id, added_by, source, url, label, created_at)
where exists (select 1 from tasks where tasks.id = v.task_id)
on conflict (id) do nothing;

insert into task_reports (id, task_id, author_id, subtask_ids, link, memo, progress, created_at)
select v.* from (values
  ('00000000-0000-0000-000b-000000000001'::uuid, '00000000-0000-0000-0005-000000000015'::uuid, '00000000-0000-0000-0001-000000000001'::uuid,
   array['00000000-0000-0000-0007-000000000010'::uuid], 'https://www.figma.com/file/hifi-mockup', null::text, 40::smallint, '2026-11-30T14:20:00+09:00'::timestamptz)
) as v (id, task_id, author_id, subtask_ids, link, memo, progress, created_at)
where exists (select 1 from tasks where tasks.id = v.task_id)
on conflict (id) do nothing;

insert into activities (id, team_id, actor_id, task_id, kind, title, detail, progress, created_at)
select v.* from (values
  ('00000000-0000-0000-0008-000000000011'::uuid, '00000000-0000-0000-0002-000000000002'::uuid, '00000000-0000-0000-0001-000000000001'::uuid, '00000000-0000-0000-0005-000000000015'::uuid,
   'task_reported'::activity_kind, '하이파이 목업 제작하기', '‘태스크 관리 화면 목업’ 완료 · 중간 결과물 링크 추가 figma.com/file/hifi-mockup', 40::smallint, '2026-11-30T14:20:00+09:00'::timestamptz)
) as v (id, team_id, actor_id, task_id, kind, title, detail, progress, created_at)
where exists (select 1 from tasks where tasks.id = v.task_id)
on conflict (id) do nothing;

-- ── 댓글 수 · 첨부 수 ──────────────────────────────────
-- 지금까지는 숫자만 따로 적어 뒀는데, 이제 실제 줄 수로 맞춘다
update tasks t set
  comment_count = (select count(*) from task_comments c where c.task_id = t.id),
  file_count    = (select count(*) from task_attachments a where a.task_id = t.id);

-- 댓글이 달리면 댓글 수를 늘리고, 담당자에게 알림을 보낸다 (내가 담당자면 안 보냄)
create function on_task_comment_added() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k      tasks%rowtype;
  author text;
begin
  update tasks set comment_count = comment_count + 1, updated_at = now() where id = new.task_id
  returning * into k;
  if activity_skipped() or k.id is null or new.author_id is null or new.author_id = k.assignee_id then
    return new;
  end if;
  select name into author from profiles where id = new.author_id;
  insert into notifications (user_id, team_id, task_id, actor_id, type, message, detail)
  values (
    k.assignee_id, k.team_id, k.id, new.author_id,
    (case new.kind when 'revision_request' then 'revision_request' else 'comment' end)::notification_type,
    coalesce(author, '팀원') || '님이 ‘' || k.title || '’에 '
      || case new.kind when 'revision_request' then '수정을 요청했어요' else '댓글을 남겼어요' end,
    new.body
  );
  return new;
end;
$$;

create trigger on_task_comment_added
  after insert on task_comments
  for each row execute function on_task_comment_added();

create function on_task_comment_removed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update tasks set comment_count = greatest(comment_count - 1, 0) where id = old.task_id;
  return old;
end;
$$;

create trigger on_task_comment_removed
  after delete on task_comments
  for each row execute function on_task_comment_removed();

create function on_task_attachment_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update tasks set file_count = file_count + 1 where id = new.task_id;
    return new;
  end if;
  update tasks set file_count = greatest(file_count - 1, 0) where id = old.task_id;
  return old;
end;
$$;

create trigger on_task_attachment_changed
  after insert or delete on task_attachments
  for each row execute function on_task_attachment_changed();

-- ── 5. 진행률 자동 계산 ────────────────────────────────
-- 세부 태스크가 있으면 완료 비율, 없으면 그대로 둔다. 완료(done) 태스크는 항상 100
-- 시드처럼 한꺼번에 넣을 때(weon.skip_activity = 'on')는 건너뛴다
create function refresh_task_progress() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k uuid := case when tg_op = 'DELETE' then old.task_id else new.task_id end;
begin
  if activity_skipped() then return null; end if;
  update tasks t set
    progress = case
      when t.status = 'done' then 100
      else coalesce(
        (select round(100.0 * count(*) filter (where s.done) / nullif(count(*), 0))::smallint from subtasks s where s.task_id = k),
        t.progress)
    end,
    updated_at = now()
  where t.id = k;
  return null;
end;
$$;

create trigger on_subtask_changed
  after insert or update or delete on subtasks
  for each row execute function refresh_task_progress();

-- ── 7. 핵심 지정 · 삭제 기록 ───────────────────────────
-- 20261129000010의 log_task_updated에 핵심(is_core) 바뀜을 더한다
create or replace function log_task_updated() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  changed text[] := '{}';
  detail  text;
begin
  if activity_skipped() then return new; end if;

  if new.status is distinct from old.status then
    insert into activities (team_id, actor_id, task_id, kind, title, detail)
    values (new.team_id, current_profile_id(), new.id, 'task_status_changed', new.title,
            task_status_label(old.status) || ' → ' || task_status_label(new.status));
  end if;

  if new.title is distinct from old.title then changed := changed || '제목'::text; end if;
  if new.due_at is distinct from old.due_at then changed := changed || '마감일'::text; end if;
  if new.assignee_id is distinct from old.assignee_id then changed := changed || '담당자'::text; end if;
  if new.milestone_id is distinct from old.milestone_id then changed := changed || '마일스톤'::text; end if;
  if new.description is distinct from old.description then changed := changed || '설명'::text; end if;
  if new.is_core is distinct from old.is_core then changed := changed || '핵심'::text; end if;
  if cardinality(changed) = 0 then return new; end if;

  -- 마감일만 바뀌었으면 '마감일을 11월 20일로 수정', 핵심만 바뀌었으면 '핵심 태스크로 지정', 아니면 '제목 · 담당자 수정'
  if changed = array['마감일'] and new.due_at is not null then
    detail := '마감일을 ' || to_char(new.due_at at time zone 'Asia/Seoul', 'FMMM"월" FMDD"일"') || '로 수정';
  elsif changed = array['핵심'] then
    detail := case when new.is_core then '핵심 태스크로 지정' else '핵심 태스크에서 해제' end;
  else
    detail := array_to_string(changed, ' · ') || ' 수정';
  end if;

  insert into activities (team_id, actor_id, task_id, kind, title, detail)
  values (new.team_id, current_profile_id(), new.id, 'task_updated', new.title, detail);
  return new;
end;
$$;

-- 태스크를 지우면 히스토리에 '태스크 삭제'를 남긴다. 팀째로 지워질 때는 남기지 않는다
create function log_task_deleted() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() or not exists (select 1 from teams where id = old.team_id) then return old; end if;
  insert into activities (team_id, actor_id, task_id, kind, title)
  values (old.team_id, current_profile_id(), null, 'task_deleted', old.title);
  return old;
end;
$$;

create trigger on_task_deleted
  before delete on tasks
  for each row execute function log_task_deleted();

-- ── 보고하기 · 제출하기 함수 ───────────────────────────
-- 로그인했으면 그 사람, 아니면(시연용 로그인 없음) p_actor를 쓴다. 어느 쪽이든 그 팀 팀원이어야 한다
create function task_actor(p_task_id uuid, p_actor uuid) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare
  actor uuid := coalesce(current_profile_id(), p_actor);
  team  uuid;
begin
  select team_id into team from tasks where id = p_task_id;
  if team is null then raise exception '태스크를 찾지 못했어요'; end if;
  if actor is null or not is_member_of(team, actor) then raise exception '이 태스크의 팀원만 할 수 있어요'; end if;
  return actor;
end;
$$;

/** 'https://www.figma.com/file/abc' → 'figma.com/file/abc' (길면 28자에서 자르고 …) */
create function short_link(url text) returns text
language sql immutable as $$
  select case when char_length(s) > 28 then left(s, 28) || '…' else s end
  from (select regexp_replace(url, '^https?://(www\.)?', '') as s) x
$$;

/**
 * 진행 상황 보고. 체크한 세부 태스크를 완료로 바꾸고, 링크를 첨부에 넣고, 진행 기록과 히스토리에 한 줄 남긴다.
 * 시작 전 태스크면 진행 중으로 바꾼다. 보고 직후 진행률을 돌려준다.
 */
create function submit_task_report(
  p_task_id     uuid,
  p_subtask_ids uuid[] default '{}',
  p_link        text default null,
  p_memo        text default null,
  p_actor       uuid default null
) returns smallint
language plpgsql security definer set search_path = public as $$
declare
  actor  uuid := task_actor(p_task_id, p_actor);
  k      tasks%rowtype;
  link   text := nullif(btrim(coalesce(p_link, '')), '');
  memo   text := nullif(btrim(coalesce(p_memo, '')), '');
  done   text;
  parts  text[] := '{}';
  result smallint;
begin
  if coalesce(cardinality(p_subtask_ids), 0) = 0 and link is null and memo is null then
    raise exception '완료한 세부 태스크, 링크, 메모 중 하나는 적어 주세요';
  end if;
  if link is not null and link !~* '^https?://\S+$' then
    raise exception '링크는 http:// 또는 https://로 시작해야 해요';
  end if;

  select string_agg('‘' || title || '’', ' · ' order by position) into done
  from subtasks where task_id = p_task_id and id = any(p_subtask_ids) and not subtasks.done;
  update subtasks set done = true where task_id = p_task_id and id = any(p_subtask_ids) and not subtasks.done;

  -- 상태 바뀜은 아래 '진행 보고' 한 줄로 충분해서 따로 남기지 않는다
  perform set_config('weon.skip_activity', 'on', true);
  update tasks set
    status = case when status = 'todo' then 'in_progress'::task_status else status end,
    updated_at = now()
  where id = p_task_id
  returning * into k;
  perform set_config('weon.skip_activity', '', true);
  result := k.progress;

  if link is not null then
    insert into task_attachments (task_id, added_by, source, url) values (p_task_id, actor, 'report', link);
  end if;
  insert into task_reports (task_id, author_id, subtask_ids, link, memo, progress)
  values (p_task_id, actor, coalesce(p_subtask_ids, '{}'), link, memo, result);

  if done is not null then parts := parts || (done || ' 완료'); end if;
  if link is not null then parts := parts || ('중간 결과물 링크 추가 ' || short_link(link)); end if;
  if memo is not null then parts := parts || memo; end if;
  insert into activities (team_id, actor_id, task_id, kind, title, detail, progress)
  values (k.team_id, actor, k.id, 'task_reported', k.title, array_to_string(parts, ' · '), result);
  return result;
end;
$$;

/**
 * 결과물 제출. 남은 세부 태스크를 함께 완료하고 태스크를 '완료'로 바꾼다.
 * 리서치 마일스톤의 태스크는 확인된 출처가 1개 이상 있어야 한다 (Figma MilestoneChip 설명).
 */
create function submit_task_result(
  p_task_id    uuid,
  p_result_url text,
  p_summary    text,
  p_ai_use     ai_use_level,
  p_ai_tools   text default null,
  p_sources    jsonb default '[]',
  p_actor      uuid default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  actor   uuid := task_actor(p_task_id, p_actor);
  k       tasks%rowtype;
  mtype   milestone_type;
  sources jsonb := coalesce(p_sources, '[]');
begin
  if coalesce(p_result_url, '') !~* '^https?://\S+$' then raise exception '결과물 링크를 확인해 주세요'; end if;
  if char_length(btrim(coalesce(p_summary, ''))) not between 1 and 300 then raise exception '핵심 요약은 1~300자로 써 주세요'; end if;
  if jsonb_typeof(sources) <> 'array'
    or exists (select 1 from jsonb_array_elements(sources) as s(value) where coalesce(s.value->>'url', '') !~* '^https?://\S+$') then
    raise exception '출처 링크를 확인해 주세요';
  end if;

  select m.type into mtype from tasks t join milestones m on m.id = t.milestone_id where t.id = p_task_id;
  if mtype = 'research'
    and not exists (select 1 from jsonb_array_elements(sources) as s(value) where (s.value->>'ok')::boolean) then
    raise exception '리서치 태스크는 확인된 출처가 1개 이상 필요해요';
  end if;

  update subtasks set done = true where task_id = p_task_id and not done;

  perform set_config('weon.skip_activity', 'on', true);
  update tasks set status = 'done', progress = 100, submitted_at = now(), updated_at = now()
  where id = p_task_id
  returning * into k;
  perform set_config('weon.skip_activity', '', true);

  insert into task_attachments (task_id, added_by, source, url) values (p_task_id, actor, 'submission', p_result_url);
  insert into task_submissions (task_id, author_id, result_url, summary, ai_use, ai_tools, sources)
  values (p_task_id, actor, p_result_url, btrim(p_summary), p_ai_use, nullif(btrim(coalesce(p_ai_tools, '')), ''), sources);

  insert into activities (team_id, actor_id, task_id, kind, title, detail, progress)
  values (k.team_id, actor, k.id, 'task_submitted', k.title,
          'AI 활용도 ' || case p_ai_use when 'none' then '사용 안 함' when 'idea' then '아이디어 참고'
                                     when 'draft' then '초안 생성 후 수정' else '대부분 AI 생성' end,
          100);
end;
$$;

-- Supabase는 새 함수를 anon에도 기본으로 열어 줘서 직접 닫는다 (시연용으로 여는 건 20261201000002)
revoke execute on function submit_task_report(uuid, uuid[], text, text, uuid) from public, anon;
revoke execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid) from public, anon;
revoke execute on function task_actor(uuid, uuid) from public, anon, authenticated;
grant execute on function submit_task_report(uuid, uuid[], text, text, uuid) to authenticated;
grant execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid) to authenticated;

-- ── 접근 권한 ─────────────────────────────────────────
-- 태스크를 볼 수 있는 팀원이면 본다. 댓글은 내 이름으로만 달고 내 것만 지운다.
-- 첨부 · 보고 · 제출은 위 함수로만 넣는다
grant select, insert, delete on task_comments to authenticated;
grant select on task_attachments, task_reports, task_submissions to authenticated;
alter table task_comments enable row level security;
alter table task_attachments enable row level security;
alter table task_reports enable row level security;
alter table task_submissions enable row level security;

create policy "task_comments_select" on task_comments for select to authenticated using (is_task_member(task_id));
create policy "task_comments_insert" on task_comments for insert to authenticated
  with check (author_id = current_profile_id() and is_task_member(task_id));
create policy "task_comments_delete" on task_comments for delete to authenticated using (author_id = current_profile_id());
create policy "task_attachments_select" on task_attachments for select to authenticated using (is_task_member(task_id));
create policy "task_reports_select" on task_reports for select to authenticated using (is_task_member(task_id));
create policy "task_submissions_select" on task_submissions for select to authenticated using (is_task_member(task_id));
