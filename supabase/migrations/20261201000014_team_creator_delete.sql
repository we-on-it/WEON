-- 생성 브라우저가 가진 임의 토큰의 해시만 저장한다. 기존 팀에는 발급하지 않는다.
alter table public.teams add column creator_proof_hash text
  check (creator_proof_hash ~ '^[0-9a-f]{64}$');
grant insert (creator_proof_hash) on public.teams to anon;

create function public.delete_team_as_creator(p_team uuid, p_profile uuid, p_proof uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.teams t
    join public.team_members m on m.team_id = t.id and m.user_id = p_profile
    where t.id = p_team and t.created_by = p_profile and m.role = 'leader'
      and t.creator_proof_hash = encode(sha256(convert_to(p_proof::text, 'UTF8')), 'hex')
    for update of t, m;
  if not found then return null; end if;

  delete from public.tasks where team_id = p_team;
  delete from public.teams where id = p_team;
  return p_team;
end;
$$;
revoke all on function public.delete_team_as_creator(uuid, uuid, uuid) from public;
grant execute on function public.delete_team_as_creator(uuid, uuid, uuid) to anon, authenticated;
