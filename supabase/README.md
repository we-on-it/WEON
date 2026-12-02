# Supabase DB

`src/mocks/types.ts`의 가짜 DB를 실제 Postgres 테이블로 옮긴 것입니다.

| 파일 | 내용 |
|---|---|
| `migrations/20261129000000_init.sql` | 테이블 7개, enum, 접근 권한(RLS), 가입·팀 생성 트리거 |
| `migrations/20261129000002_task_activity.sql` | 태스크 활동 정보 컬럼 (세부 태스크 수 · 댓글 수 · 첨부 수 · 최근 업데이트 · 제출 시각) |
| `migrations/20261129000003_team_required.sql` | 일정·태스크를 모두 팀 소속으로 (`team_id` not null, 개인 일정·태스크 삭제) |
| `migrations/20261129000004_notification_request.sql` | 나에게 온 요청용 알림 정보 (보낸 사람 `actor_id` · 상세 `detail` · 종류 `deadline_extension` · `comment`) |
| `migrations/20261129000005_demo_notification_read.sql` | ⚠️ 시연용: 로그인 없이 알림 `read` 칸만 고칠 수 있게 열기 (로그인 생기면 되돌리기) |
| `migrations/20261129000006_team_slug.sql` | 팀 주소용 짧은 이름 `slug` (`?team=capstone`) |
| `migrations/20261129000007_task_create.sql` | 새 태스크 팝업용: 마일스톤 필수 · 같은 팀 마일스톤만 · 마감일 필수 · 설명 `description` · 세부 태스크 `subtasks` 테이블 (개수 칸 `subtask_done`·`subtask_total`은 삭제) · 담당자는 팀원만 |
| `migrations/20261129000008_task_core.sql` | 새 태스크 팝업의 '프로젝트 핵심 태스크예요' 체크박스 `is_core` (팀 공통. 본인만 보는 사이렌 `siren`과 별개) |
| `migrations/20261129000009_demo_task_create.sql` | ⚠️ 시연용: 로그인 없이 새 태스크·세부 태스크를 추가할 수 있게 열기 (로그인 생기면 되돌리기) |
| `migrations/20261129000010_activities.sql` | 히스토리 탭 활동 기록 `activities` 테이블. 태스크 추가·수정·상태 변경, 일정·마일스톤 추가는 트리거가 자동 기록 (⚠️ 시연용 로그인 없이 읽기 포함) |
| `migrations/20261129000011_documents.sql` | 문서 편집기용 자료실 문서 `documents` · 팀 양식 `doc_templates` 테이블. 자료실에 처음 저장하면 히스토리에 '문서 등록' 자동 기록 (⚠️ 시연용 로그인 없이 읽기·추가·수정 포함) |
| `migrations/20261129000012_team_create.sql` | 새 팀 프로젝트 모달용 팀 칸 (수업/소속 `course` · 기간 `start_date`·`end_date` · 인원 수 `member_count` · 초대 코드 `invite_code`) (⚠️ 시연용 로그인 없이 팀 추가·수정 포함) |
| `migrations/20261129000013_ai_usage.sql` | 새 태스크 팝업 AI 생성의 하루 호출 횟수 `ai_usage` (전체 합계, 한국 시간 기준). 브라우저는 못 건드리고 Edge Function `ai-task`만 씀 |
| `migrations/20261130000000_demo_dates_dec1.sql` | ⚠️ 시연용: 이미 시드가 들어간 DB의 날짜를 시연 기준일 12/1에 맞춰 20일 뒤로 옮기기 (빈 DB·이미 옮긴 DB에서는 아무것도 안 함) |
| `migrations/20261130000001_demo_milestone_create.sql` | ⚠️ 시연용: 로그인 없이 마일스톤을 추가할 수 있게 열기 (시작하기 결과 · 전체 일정 '새로 만들기'). 고치기·지우기는 막힘 (로그인 생기면 되돌리기) |
| `migrations/20261201000000_task_detail_enum.sql` | 태스크 상세용 활동 종류 (`task_reported` 진행 보고 · `task_submitted` 결과물 제출 · `task_deleted` 태스크 삭제). enum 추가만 하는 파일이라 다음 파일과 따로 실행 |
| `migrations/20261201000001_task_detail.sql` | 태스크 상세 · 결과물 제출: 댓글 `task_comments` (수정 요청이면 담당자에게 알림) · 첨부 링크 `task_attachments` (파일 업로드 없음) · 진행 보고 `task_reports` + `submit_task_report()` · 결과물 제출 `task_submissions` + `submit_task_result()` · 진행률은 세부 태스크 완료 비율로 자동 계산 · 활동 기록 진행률 `progress` · 핵심 지정/해제 · 태스크 삭제 기록. 댓글 수·첨부 수는 실제 줄 수로 다시 셈 |
| `migrations/20261201000002_demo_task_detail.sql` | ⚠️ 시연용: 로그인 없이 태스크 상세에서 상태·핵심·세부 태스크·수정·삭제·댓글·보고·제출을 저장할 수 있게 열기 (로그인 생기면 되돌리기) |
| `migrations/20261201000003_demo_midu_course.sql` | ⚠️ 시연용: 이미 시드가 들어간 DB의 데모 MIDU 팀 수업/소속(`course`)을 "MIDU UI/UX 소학회"로 (팀 홈 한 줄 소개). 여러 번 실행해도 같음 |
| `migrations/20261201000004_demo_milestone_dates.sql` | ⚠️ 시연용: 로그인 없이 마일스톤 기간(`start_at`·`end_at`)만 고칠 수 있게 열기 (전체 일정 타임라인에서 끌어 옮기기). 이름·유형·팀은 못 고침 (로그인 생기면 되돌리기) |
| `migrations/20261201000005_demo_event_create.sql` | ⚠️ 시연용: 로그인 없이 일정을 추가할 수 있게 열기 (전체 일정·나의 일정 '새로 만들기'). 팀 일정만, 만든 사람이 그 팀 팀원이어야 함 (로그인 생기면 되돌리기) |
| `migrations/20261201000006_demo_event_edit.sql` | 일정 메모 칸 `memo` + ⚠️ 시연용: 로그인 없이 일정 고치기·지우기, 연결된 태스크가 없는 마일스톤 지우기 열기 (로그인 생기면 되돌리기) |
| `migrations/20261201000007_demo_activity_actor.sql` | ⚠️ 시연용: 히스토리에서 비어 있는 등록자를 태스크 담당자 → 팀장으로 채우기 + 앞으로 생길 기록도 같은 규칙으로 채우는 트리거 `fill_activity_actor` |
| `migrations/20261201000008_demo_reset_no_subtask_progress.sql` | ⚠️ 시연용: 이미 시드가 들어간 DB에서 세부 태스크가 없고 완료 전인 태스크의 진행률을 0으로 (시드에 손으로 넣은 숫자 지우기). 여러 번 실행해도 같음 |
| `migrations/20261201000009_demo_midu_history_members.sql` | ⚠️ 시연용: 이미 시드가 들어간 DB의 MIDU 히스토리에 김민지 · 이지은 활동 기록 5줄 추가 (상태 변경 · 태스크 수정 · 문서 등록). 여러 번 실행해도 같음 |
| `migrations/20261201000010_demo_actor_from_profile.sql` | ⚠️ 시연용: 히스토리에 프로필 선택에서 고른 사람을 남기기. 태스크 고친 사람 `tasks.updated_by` · 마일스톤 만든 사람 `milestones.created_by` 칸을 만들고, 트리거가 이 사람을 먼저 씀 (없으면 담당자 → 팀장). `000007` 다음에 실행 |
| `migrations/20261201000011_demo_profile_notifications.sql` | ⚠️ 시연용: 이미 시드가 들어간 DB에 구유경(팀장) · 김민지 알림 5개 추가 (프로필 선택으로 들어가도 알림 화면이 비지 않게). 여러 번 실행해도 같음 |
| `migrations/20261201000012_demo_cleanup.sql` | ⚠️ 시연용: 테스트하다 남은 데이터 정리 (일정 메모 · '아이디어 발표' 날짜 · '최종 발표 자료' 임시 문서 2개) + 마일스톤 진행률을 태스크 진행률 평균으로. 여러 번 실행해도 같음 |
| `migrations/20261201000013_team_delete.sql` | 프로젝트 설정 > 팀 삭제용 `delete_team()` 함수: 로그인한 팀장만, 태스크를 먼저 지운 뒤 팀을 지움 (나머지는 cascade). 처음 버전(로그인 없이 부르기)이 있으면 지움. 여러 번 실행해도 같음 |
| `migrations/20261201000017_demo_team_delete.sql` | ⚠️ 시연용: 로그인 없이 팀장 프로필이면 어느 기기에서든 팀을 지울 수 있게 `delete_team_as_leader()` 열기 (팀 만든 브라우저가 아니어도 됨). 여러 번 실행해도 같음 (로그인 생기면 되돌리기) |
| `migrations/20261201000019_demo_comment_delete.sql` | ⚠️ 시연용: 로그인 없이 자기가 쓴 댓글을 지울 수 있게 `delete_comment_as_author()` 열기 (작성자 프로필이 맞을 때만). 여러 번 실행해도 같음 (로그인 생기면 되돌리기) |
| `seed.sql` | 시연용 더미 데이터 (`src/mocks/db.ts`와 같은 내용. 날짜만 시연 기준일 12/1 09:00에 맞춰 20일 뒤) |

## 적용 방법

1. [supabase.com](https://supabase.com)에서 프로젝트를 만든다 (무료 플랜)
2. 대시보드 → **SQL Editor**에 `migrations/` 파일을 이름 순서대로 하나씩 붙여넣고 실행
3. 같은 곳에서 `seed.sql` 실행
4. **Table Editor**에서 데이터가 들어갔는지 확인

## Edge Function

| 함수 | 내용 |
|---|---|
| `functions/ai-task` | 새 태스크 팝업의 '설명 AI로 생성' · '세부 태스크 AI로 생성', 태스크 상세 댓글의 '말투 다듬기'(`comment`). Claude Haiku 5.5로 만든 글을 오는 대로 흘려보냄. 하루 200회 제한 (`ai_usage`) |
| `functions/check-link` | 결과물 제출 팝업의 출처 링크 확인. 링크를 대신 열어 보고(응답 200~399, 로그인 화면으로 안 넘어가는지) 결과만 돌려줌. 한 번에 5개까지. 로그인 없이 200을 주는 사이트(피그마·노션 일부)는 확인됨으로 나올 수 있음 |

준비 (한 번만):

1. 대시보드 → **Edge Functions → Secrets**에 `ANTHROPIC_API_KEY` 추가 (Claude Console에서 만든 키)
2. SQL Editor에서 `migrations/20261129000013_ai_usage.sql` 실행
3. [Supabase CLI](https://supabase.com/docs/guides/cli) 설치 후 `supabase login`, 저장소 루트에서 배포

```bash
supabase functions deploy ai-task --project-ref rqflitlhnhuwchiranwr --no-verify-jwt
supabase functions deploy check-link --project-ref rqflitlhnhuwchiranwr --no-verify-jwt
```

`--no-verify-jwt`는 앱에 아직 로그인이 없어서 붙여요. 로그인이 생기면 빼고, 함수 안에서 사용자별 제한으로 바꾸기.

## 테이블

| 테이블 | mocks 타입 | 비고 |
|---|---|---|
| `profiles` | `User` | 로그인 계정(`auth.users`)과 `auth_user_id`로 연결. 시드 유저와 같은 이메일로 가입하면 자동 연결 |
| `teams` | `Team` | 만든 사람(`created_by`)이 자동으로 팀장이 됨. 초대 링크는 `weon.kr/invite/<invite_code>` |
| `team_members` | `TeamMember` | |
| `events` | `ScheduleEvent` | 모두 팀 소속 (`team_id` 필수) |
| `milestones` | `Milestone` | |
| `tasks` | `Task` | 모두 팀 소속 (`team_id` 필수). 마일스톤·마감일 필수, 마일스톤은 같은 팀 것만. 핵심 태스크 `is_core`는 팀 공통, 사이렌 `siren`은 본인 표시 |
| `notifications` | `Notification` | |
| `subtasks` | `Subtask` | 세부 태스크 한 줄. 태스크의 `2/5` 같은 개수는 여기서 셈 |
| `activities` | `Activity` | 히스토리 탭 활동 한 줄. 트리거가 남기고 앱은 읽기만 함. 고치거나 지우지 않음 |
| `task_comments` | `TaskComment` | 태스크 상세 댓글. `kind`가 `revision_request`면 수정 요청 (담당자에게 알림) |
| `task_attachments` | `TaskAttachment` | 태스크 첨부 링크 (보고 · 제출 · 요청자). 파일 업로드는 없음 |
| `task_reports` | — | 진행 상황 보고 한 건. `submit_task_report()`로만 넣음 |
| `task_submissions` | — | 결과물 제출 한 건 (핵심 요약 · AI 활용도 · 출처와 확인 결과). `submit_task_result()`로만 넣음 |
| `documents` | — | 문서 편집기 문서. 자동 저장은 임시(`in_library = false`, 만든 사람만 봄), [자료실에 저장하기]를 누르면 `in_library = true`로 팀 공개. 내용은 HTML(`content_html`), 고른 형식은 `format` |
| `doc_templates` | — | [양식으로 저장하기]로 만든 팀 양식 |

컬럼 이름은 snake_case입니다 (`startAt` → `start_at`).

## 접근 권한 (RLS)

로그인한 사람은 **자기가 속한 팀 데이터와 자기 개인 데이터만** 보고 고칠 수 있습니다.
로그인하지 않은 요청(anon key만 사용)은 아무것도 읽을 수 없습니다.

- 팀·마일스톤·팀원 관리는 팀장만
- 팀 태스크는 팀원 누구나 수정 (진행률 갱신 등). 담당자는 그 팀 팀원만
- 세부 태스크는 그 태스크의 팀원 누구나 수정
- 태스크가 남아 있는 마일스톤은 지울 수 없음 (태스크를 옮긴 뒤 삭제)
- 알림은 받은 사람만 보고, 같은 팀 사람에게만 보낼 수 있음
- 자료실 문서는 팀원 누구나 보고 고침. 자동 저장된 임시 문서는 만든 사람만
- 양식은 팀원이 보고 만들고, 만든 사람·팀장만 고치고 지움
- 활동 기록은 팀원만 봄. 직접 넣을 때는 '내가 한 일'만 (트리거 기록은 권한과 상관없이 남음)
