-- 자료실 문서 `documents`와 팀 양식 `doc_templates`
-- 문서 편집기(src/pages/DocumentEditor)가 쓴다.
--   · 타자를 멈추면 자동 저장 → documents에 임시 저장(in_library = false). 만든 사람만 본다
--   · [자료실에 저장하기] → 같은 행을 in_library = true로 바꾼다. 팀원 모두 보고, 히스토리에 '문서 등록'이 남는다
--   · [양식으로 저장하기] → doc_templates에 한 줄 추가
-- 실제 Word·PDF 파일은 아직 만들지 않는다. 내용은 편집기 HTML(content_html) 그대로, 고른 형식은 format에 적어 둔다.

create type doc_format as enum ('docx', 'pdf', 'online');

-- ── 팀 양식 ───────────────────────────────────────────
create table doc_templates (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references teams (id) on delete cascade,
  name         text not null check (length(trim(name)) > 0),
  description  text not null default '',
  content_html text not null default '',
  created_by   uuid not null references profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index doc_templates_team_id_idx on doc_templates (team_id, created_at desc);

-- ── 문서 ──────────────────────────────────────────────
create table documents (
  id            uuid primary key default gen_random_uuid(), -- 편집기가 미리 만들어 보내서 자동 저장을 같은 행에 덮어쓴다
  team_id       uuid not null references teams (id) on delete cascade,
  title         text not null check (length(trim(title)) > 0), -- 파일 이름
  template_id   uuid references doc_templates (id) on delete set null,
  template_name text, -- 시작한 양식 이름 (기본 양식은 doc_templates에 없어서 이름만 둔다)
  content_html  text not null default '',
  format        doc_format not null default 'online',
  in_library    boolean not null default false, -- false면 자동 저장된 임시 문서
  created_by    uuid not null references profiles (id) on delete cascade,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index documents_team_id_idx on documents (team_id, updated_at desc) where in_library;
create index documents_created_by_idx on documents (created_by);

-- ── updated_at 자동 갱신 ──────────────────────────────
create function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger documents_touch before update on documents
  for each row execute function touch_updated_at();
create trigger doc_templates_touch before update on doc_templates
  for each row execute function touch_updated_at();

-- ── 히스토리 '문서 등록' 기록 ─────────────────────────
-- 자료실에 처음 올라갈 때 한 번만 남긴다 (activities는 20261129000010)
create function log_document_uploaded() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if activity_skipped() then return new; end if;
  if new.in_library and (tg_op = 'INSERT' or not old.in_library) then
    insert into activities (team_id, actor_id, kind, title, detail)
    values (
      new.team_id,
      new.created_by,
      'document_uploaded',
      new.title || case new.format when 'docx' then '.docx' when 'pdf' then '.pdf' else '' end,
      new.template_name
    );
  end if;
  return new;
end;
$$;

create trigger documents_log_uploaded after insert or update of in_library on documents
  for each row execute function log_document_uploaded();

-- ── 접근 권한 (로그인 사용자) ─────────────────────────
grant select, insert, update, delete on documents, doc_templates to authenticated;
alter table documents     enable row level security;
alter table doc_templates enable row level security;

-- 문서: 자료실 문서는 팀원 모두, 임시 문서는 만든 사람만 본다
create policy "documents_select" on documents for select to authenticated
  using (is_team_member(team_id) and (in_library or created_by = current_profile_id()));
create policy "documents_insert" on documents for insert to authenticated
  with check (created_by = current_profile_id() and is_team_member(team_id));
-- 자료실 문서는 팀원 누구나 고치고, 임시 문서는 만든 사람만
create policy "documents_update" on documents for update to authenticated
  using (is_team_member(team_id) and (in_library or created_by = current_profile_id()))
  with check (is_team_member(team_id));
create policy "documents_delete" on documents for delete to authenticated
  using (created_by = current_profile_id() or is_team_leader(team_id));

-- 양식: 팀원이 보고 만들고, 만든 사람·팀장이 고치고 지운다
create policy "doc_templates_select" on doc_templates for select to authenticated
  using (is_team_member(team_id));
create policy "doc_templates_insert" on doc_templates for insert to authenticated
  with check (created_by = current_profile_id() and is_team_member(team_id));
create policy "doc_templates_update" on doc_templates for update to authenticated
  using (created_by = current_profile_id() or is_team_leader(team_id));
create policy "doc_templates_delete" on doc_templates for delete to authenticated
  using (created_by = current_profile_id() or is_team_leader(team_id));

-- ── ⚠️ 시연용: 로그인 없이 읽기·추가·수정 ─────────────
-- 로그인 기능이 생기기 전까지 문서 편집기의 저장이 DB에 들어가게 연다. 삭제는 열지 않는다.
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.
grant select, insert, update on documents, doc_templates to anon;

create policy "demo_anon_read"   on documents     for select to anon using (true);
create policy "demo_anon_insert" on documents     for insert to anon with check (true);
create policy "demo_anon_update" on documents     for update to anon using (true) with check (true);
create policy "demo_anon_read"   on doc_templates for select to anon using (true);
create policy "demo_anon_insert" on doc_templates for insert to anon with check (true);
create policy "demo_anon_update" on doc_templates for update to anon using (true) with check (true);

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_read"   on documents;
-- drop policy "demo_anon_insert" on documents;
-- drop policy "demo_anon_update" on documents;
-- drop policy "demo_anon_read"   on doc_templates;
-- drop policy "demo_anon_insert" on doc_templates;
-- drop policy "demo_anon_update" on doc_templates;
-- revoke select, insert, update on documents, doc_templates from anon;
