-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 자기가 쓴 댓글을 지울 수 있게 연다.
-- 쓰는 곳: 태스크 상세 > 댓글 > 내 댓글의 [삭제]
-- 왜: 사이트에 실제 로그인이 없어서 task_comments_delete 정책(author_id = 로그인한 사람)은 늘 막힌다.
-- 확인하는 것: 넘겨받은 프로필이 그 댓글을 쓴 사람인지만 본다. 프로필 선택은 누구나 할 수 있으니 시연 링크를 아는 사람은 그 프로필의 댓글을 지울 수 있다.
-- 댓글 수(tasks.comment_count)는 on_task_comment_removed 트리거가 줄인다.
-- 다시 실행해도 오류가 없게 만들었다. 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다.

create or replace function public.delete_comment_as_author(p_comment uuid, p_profile uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  delete from public.task_comments where id = p_comment and author_id = p_profile;
  if not found then return null; end if;
  return p_comment;
end;
$$;
revoke all on function public.delete_comment_as_author(uuid, uuid) from public;
grant execute on function public.delete_comment_as_author(uuid, uuid) to anon, authenticated;

-- ── 되돌리기 ─────────────────────
-- drop function public.delete_comment_as_author(uuid, uuid);
