-- 나의 태스크 > 나에게 온 요청 탭(Figma 454:18667)에 필요한 알림 정보.
-- src/mocks/types.ts의 Notification.actorId · detail, NotificationType의 comment · deadline_extension과 같다.

-- 새 알림 종류. (enum 값 추가는 같은 트랜잭션 안에서 바로 쓸 수 없어서 이 파일에서는 추가만 한다)
alter type notification_type add value if not exists 'deadline_extension'; -- 마감 연기 승인
alter type notification_type add value if not exists 'comment';            -- 댓글

alter table notifications
  -- 보낸 사람. null이면 팀(보고 요청 등)이나 시스템(마감 리마인드)이 보낸 알림
  add column actor_id uuid references profiles (id) on delete set null,
  -- 요청 목록 두 번째 줄에 보여줄 내용 (수정 요청 내용, 댓글 본문 등). 없으면 한 줄만 보임
  add column detail   text;

-- 보낼 때 보낸 사람을 다른 사람으로 꾸밀 수 없게 막는다 (null = 팀 이름으로 보내기)
drop policy "notifications_insert" on notifications;
create policy "notifications_insert" on notifications for insert to authenticated
  with check (
    team_id is not null and is_team_member(team_id) and shares_team_with(user_id)
    and (actor_id is null or actor_id = current_profile_id())
  );
