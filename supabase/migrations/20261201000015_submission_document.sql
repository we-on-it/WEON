-- 결과물 제출에 WEON에서 쓴 문서 연결하기
-- 결과물은 외부 링크 또는 자료실 문서(documents, in_library = true) 중 하나로 낸다.
--   · task_attachments · task_submissions에 document_id 칸을 추가하고, url과 document_id 중 정확히 하나만 있게 한다
--   · submit_task_result에 p_document_id를 추가한다. 같은 팀 자료실 문서만 고를 수 있다
--   · 문서를 지우면 그 문서를 가리키던 첨부도 함께 지워진다 (제출 기록은 남고 문서 칸만 비운다)

-- ── 첨부 링크 ─────────────────────────────────────────
alter table task_attachments
  add column document_id uuid references documents (id) on delete cascade,
  alter column url drop not null,
  add constraint task_attachments_url_or_document check ((url is null) <> (document_id is null));

-- ── 결과물 제출 ───────────────────────────────────────
alter table task_submissions
  add column document_id uuid references documents (id) on delete set null,
  alter column result_url drop not null;
-- 문서가 지워져 둘 다 비는 건 괜찮지만, 둘 다 채워지면 안 된다
alter table task_submissions
  add constraint task_submissions_url_or_document check (result_url is null or document_id is null);

-- ── 제출하기 함수 ─────────────────────────────────────
drop function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid);

create function submit_task_result(
  p_task_id     uuid,
  p_result_url  text,
  p_summary     text,
  p_ai_use      ai_use_level,
  p_ai_tools    text default null,
  p_sources     jsonb default '[]',
  p_actor       uuid default null,
  p_document_id uuid default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  actor   uuid := task_actor(p_task_id, p_actor);
  k       tasks%rowtype;
  mtype   milestone_type;
  sources jsonb := coalesce(p_sources, '[]');
  url     text := nullif(btrim(coalesce(p_result_url, '')), '');
  doc     documents%rowtype;
begin
  if (url is null) = (p_document_id is null) then raise exception '결과물 링크나 자료실 문서 중 하나를 골라 주세요'; end if;
  if url is not null and url !~* '^https?://\S+$' then raise exception '결과물 링크를 확인해 주세요'; end if;
  if p_document_id is not null then
    select d.* into doc from documents d join tasks t on t.team_id = d.team_id
    where d.id = p_document_id and t.id = p_task_id and d.in_library;
    if not found then raise exception '이 팀 자료실의 문서만 연결할 수 있어요'; end if;
  end if;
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

  insert into task_attachments (task_id, added_by, source, url, document_id, label)
  values (p_task_id, actor, 'submission', url, p_document_id, left(doc.title, 100));
  insert into task_submissions (task_id, author_id, result_url, document_id, summary, ai_use, ai_tools, sources)
  values (p_task_id, actor, url, p_document_id, btrim(p_summary), p_ai_use, nullif(btrim(coalesce(p_ai_tools, '')), ''), sources);

  insert into activities (team_id, actor_id, task_id, kind, title, detail, progress)
  values (k.team_id, actor, k.id, 'task_submitted', k.title,
          'AI 활용도 ' || case p_ai_use when 'none' then '사용 안 함' when 'idea' then '아이디어 참고'
                                     when 'draft' then '초안 생성 후 수정' else '대부분 AI 생성' end,
          100);
end;
$$;

revoke execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid, uuid) from public;
grant execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid, uuid) to authenticated;
-- 시연용 (20261201000002와 같음)
grant execute on function submit_task_result(uuid, text, text, ai_use_level, text, jsonb, uuid, uuid) to anon;

-- ── 되돌리기 ──────────────────────────────────────────
-- 문서로 낸 첨부·제출을 먼저 지운 뒤 20261201000001의 submit_task_result를 다시 만든다
-- delete from task_attachments where document_id is not null;
-- alter table task_attachments drop constraint task_attachments_url_or_document, drop column document_id, alter column url set not null;
-- alter table task_submissions drop constraint task_submissions_url_or_document, drop column document_id;
