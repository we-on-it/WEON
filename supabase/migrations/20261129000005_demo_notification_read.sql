-- ⚠️ 시연용 임시 설정: 로그인 없이(publishable/anon 키만으로) 알림을 '읽음'으로 바꿀 수 있게 연다.
-- 나의 태스크 > 나에게 온 요청 탭의 '모두 읽음' · 버튼 클릭이 DB에 저장되게 하려는 것.
-- read 칸 하나만 고칠 수 있다. 다른 칸 수정 · 추가 · 삭제는 계속 막혀 있다.
-- 로그인 기능이 생기면 아래 '되돌리기'를 실행해 닫는다 (로그인 사용자는 notifications_update 정책을 쓴다).

grant update (read) on notifications to anon;

create policy "demo_anon_mark_read" on notifications for update to anon
  using (true)
  with check (true);

-- ── 되돌리기 ──────────────────────────────────────────
-- drop policy "demo_anon_mark_read" on notifications;
-- revoke update (read) on notifications from anon;
