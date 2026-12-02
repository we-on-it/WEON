// ⚠️ 디미버스 시연용 더미 데이터입니다. 실제 서비스 데이터가 아니며, 백엔드 연결 후 교체·삭제합니다.
// 가짜 DB 타입. 백엔드가 생기면 API 응답 타입으로 그대로 옮겨 쓸 수 있게 테이블 단위로 나눔.
// 날짜는 모두 ISO 8601 문자열(KST, +09:00).

export type ID = string;

export interface User {
  id: ID;
  name: string;
  email: string;
  avatarUrl: string | null; // null이면 이름 첫 글자로 아바타 표시
  createdAt: string;
}

export interface Team {
  id: ID;
  /** 주소에 쓰는 짧은 이름 (예: 'capstone'). 영문 소문자·숫자·- */
  slug: string;
  name: string;
  /** 팀 홈 제목 아래 한 줄 소개 = 수업/소속 · 설명 (teamIntro) */
  description: string;
  /** 수업/소속 (DB teams.course). 팀 설정에서 고쳐요 */
  course?: string;
  /** 설명 (DB teams.description). 팀 설정에서 고쳐요 */
  about?: string;
  color: string; // 캘린더·태그 구분용 semantic 변수명 (예: 'var(--fill-brand)')
  /** 팀 배지·사이드바 프로젝트 색. accent 토큰(--accent-*-{색}) 이름 */
  accent: TeamAccent;
  /** 프로젝트 기간 (새 팀 모달에서 정한 값, 한국 날짜 'YYYY-MM-DD'). 기간이 없는 예전 팀은 undefined */
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

/** colors.css의 accent 색 (projectData ProjectColor에서 black만 뺀 값) */
export type TeamAccent = 'teal' | 'orange' | 'purple' | 'pink';

export type TeamRole = 'leader' | 'member';

export interface TeamMember {
  teamId: ID;
  userId: ID;
  role: TeamRole;
  joinedAt: string;
}

/** 캘린더 일정. 일정은 모두 팀 소속 (개인 일정 없음) */
export interface ScheduleEvent {
  id: ID;
  teamId: ID;
  title: string;
  startAt: string;
  endAt: string | null; // null이면 시각만 있는 일정(마감 등)
  allDay: boolean;
  createdBy: ID;
  /** 일정 메모 (일정 추가 · 수정 팝업의 '메모'). 없으면 null */
  memo?: string | null;
}

/** 마일스톤 유형. 리서치 유형만 결과물 제출 시 출처 필수 (Figma MilestoneChip 설명) */
export type MilestoneType = 'research' | 'production' | 'presentation';

/** 팀 프로젝트의 마일스톤 (기간이 있는 단계) */
export interface Milestone {
  id: ID;
  teamId: ID;
  type: MilestoneType;
  name: string;
  startAt: string;
  endAt: string;
  progress: number; // 0~100
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';

/** 할 일. 할 일은 모두 팀 소속 (개인 태스크 없음) */
export interface Task {
  id: ID;
  teamId: ID;
  /** 태스크는 꼭 마일스톤 하나에 속해요 (같은 팀 마일스톤만) */
  milestoneId: ID;
  title: string;
  status: TaskStatus;
  progress: number; // 0~100
  /** 본인이 켠 사이렌 표시. 중요한 태스크 맨 위로 올라가요 */
  siren: boolean;
  /** 프로젝트 핵심 태스크. 팀 공통이라 팀원 모두에게 똑같이 보여요 (없으면 false) */
  core?: boolean;
  assigneeId: ID;
  /** 마감일 (필수) */
  dueAt: string;
  createdBy: ID;
  createdAt: string;
  /** 설명 (없으면 빈 문자열 또는 생략) */
  description?: string;
  /** 세부 태스크 완료 수 / 전체 수. Subtask 줄에서 센 값이에요. 없으면 세부 태스크 없음 */
  subtasks?: { done: number; total: number };
  /** 댓글 수 (없으면 0) */
  commentCount?: number;
  /** 첨부 파일 수 (없으면 0) */
  fileCount?: number;
  /** 마지막으로 내용이 바뀐 시각. 없으면 '업데이트 없음' */
  updatedAt?: string;
  /** 결과물을 제출한 시각 (완료 태스크) */
  submittedAt?: string;
}

/** 세부 태스크 (새 태스크 팝업의 세부 태스크 목록 한 줄) */
export interface Subtask {
  id: ID;
  taskId: ID;
  title: string;
  /** 두 번째 줄 (예: '상태 변경·모달 전환 흐름 5개'). 없으면 null */
  detail: string | null;
  /** 목록 순서. 작을수록 위 */
  position: number;
  done: boolean;
  createdAt: string;
}

export type NotificationType =
  | 'report_request' // 자료 보고 요청
  | 'revision_request' // 수정 요청
  | 'nudge' // 찌르기
  | 'deadline_reminder' // 마감 리마인드
  | 'deadline_extension' // 마감 연기 승인
  | 'comment' // 댓글
  | 'task_assigned' // 태스크 배정
  | 'event_created' // 일정 추가
  | 'team_invite'; // 팀 초대

/** '나에게 온 요청'에 모이는 알림 종류 */
export const REQUEST_TYPES: readonly NotificationType[] = [
  'report_request',
  'revision_request',
  'nudge',
  'deadline_reminder',
  'deadline_extension',
  'comment',
];

export interface Notification {
  id: ID;
  userId: ID; // 받는 사람
  teamId: ID | null;
  taskId: ID | null; // 특정 태스크에 대한 알림이면 그 태스크
  type: NotificationType;
  /** 보낸 사람. null이면 팀(보고 요청 등)이나 시스템(마감 리마인드)이 보낸 알림 */
  actorId: ID | null;
  message: string;
  /** 두 번째 줄 내용 (수정 요청 내용, 댓글 본문 등). 없으면 null */
  detail: string | null;
  read: boolean;
  createdAt: string;
}

/** 팀 히스토리 활동 종류 (DB activity_kind) */
export type ActivityKind =
  | 'task_created' // 태스크 추가
  | 'task_updated' // 태스크 수정
  | 'task_status_changed' // 상태 변경
  | 'event_created' // 일정 추가
  | 'milestone_created' // 마일스톤 추가
  | 'role_change_accepted' // 역할 변경 수락
  | 'document_uploaded' // 문서 등록
  | 'task_reported' // 진행 상황 보고
  | 'task_submitted' // 결과물 제출
  | 'task_deleted'; // 태스크 삭제

/** 팀 프로젝트 홈 > 히스토리 탭의 활동 한 줄. DB 트리거가 남기고, 앱은 읽기만 해요 */
export interface Activity {
  id: ID;
  teamId: ID;
  /** 한 사람. 모르면 null ('팀원'으로 표시) */
  actorId: ID | null;
  /** 태스크 활동이면 그 태스크 */
  taskId: ID | null;
  kind: ActivityKind;
  /** 대상 이름 (태스크 제목, 일정 이름, 파일 이름 …) */
  title: string;
  /** 두 번째 줄 (예: '시작 전 → 진행 중'). 없으면 null */
  detail: string | null;
  /** 그때의 진행률 (태스크 추가 0 · 진행 보고 · 결과물 제출 100). 나머지는 없음 */
  progress?: number | null;
  createdAt: string;
}

/** 댓글 종류. 수정 요청이면 담당자에게 수정 요청 알림이 가요 */
export type CommentKind = 'comment' | 'revision_request';

/** 태스크 상세의 댓글 한 개 (DB task_comments) */
export interface TaskComment {
  id: ID;
  taskId: ID;
  /** 쓴 사람. 탈퇴했으면 null ('팀원'으로 표시) */
  authorId: ID | null;
  kind: CommentKind;
  body: string;
  createdAt: string;
}

/** 첨부 링크를 붙인 곳: 진행 보고 · 결과물 제출 · 요청자 */
export type AttachmentSource = 'report' | 'submission' | 'request';

/** 태스크 상세의 첨부 (DB task_attachments). 파일 업로드는 없고, 외부 링크나 자료실 문서 중 하나예요 */
export interface TaskAttachment {
  id: ID;
  taskId: ID;
  addedBy: ID | null;
  source: AttachmentSource;
  /** 외부 링크. 자료실 문서면 null */
  url: string | null;
  /** 연결한 자료실 문서 (DB documents). 외부 링크면 null */
  documentId: ID | null;
  /** 보여줄 이름. 없으면 주소(문서면 문서 제목)를 보여줘요 */
  label: string | null;
  createdAt: string;
}

/** 자료실에 저장된 WEON 문서 (DB documents 중 in_library = true). 문서 편집기에서 써요 */
export interface TeamDocument {
  id: ID;
  teamId: ID;
  title: string;
  format: 'docx' | 'pdf' | 'online';
  /** 편집기 HTML 그대로 */
  contentHtml: string;
  createdBy: ID;
  updatedAt: string;
}

/** 결과물 제출의 AI 활용도 (DB ai_use_level) */
export type AiUseLevel = 'none' | 'idea' | 'draft' | 'mostly';
