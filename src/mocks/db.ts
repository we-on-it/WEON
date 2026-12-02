// ⚠️ 디미버스 시연용 더미 데이터입니다. 실제 서비스 데이터가 아니며, 백엔드 연결 후 교체·삭제합니다.
// 가짜 DB. 로그인 없이 CURRENT_USER_ID 유저로 로그인된 상태를 가정한다.
// 홈 화면(Figma 189:2036)의 2026년 11월 2주차 캘린더·알림과 맞춰 둠.
import type {
  Activity,
  Milestone,
  Notification,
  ScheduleEvent,
  Subtask,
  Task,
  TaskAttachment,
  TaskComment,
  Team,
  TeamDocument,
  TeamMember,
  User,
} from './types';
import avatarU1 from '../assets/avatars/u1.jpg';
import avatarU2 from '../assets/avatars/u2.jpg';
import avatarU3 from '../assets/avatars/u3.jpg';
import avatarU4 from '../assets/avatars/u4.webp';

/** 지금 로그인된 유저. Supabase에서 데이터를 받아오면 그 DB의 id로 바뀐다 (loadFromSupabase.ts) */
export let CURRENT_USER_ID: string = 'u1';
export const setCurrentUserId = (id: string) => {
  CURRENT_USER_ID = id;
};

/** 가짜 '오늘'. 화면에서 new Date() 대신 이 값을 기준으로 쓰면 데모가 항상 같은 모습이 됨 */
export const MOCK_NOW = '2026-11-11T09:00:00+09:00';

/** 화면이 기준으로 쓰는 '오늘'. Storybook은 MOCK_NOW 그대로 두고, 실제 페이지는 loadFromSupabase가 페이지를 연 시각으로 바꾼다 */
export let NOW: string = MOCK_NOW;
export const setNow = (iso: string) => {
  NOW = iso;
};

// ── 유저 ──────────────────────────────────────────────
/**
 * 시연 계정 이메일을 이름에 맞춰 바꿨어요 (2026-11-30). DB를 바꾸기 전 · 후 어느 쪽이어도 같은 사람으로 보이게,
 * 예전 이메일로 들어오면 새 이메일로 바꿔 읽어요 (loadFromSupabase · 프로필 선택 기억)
 */
export const RENAMED_EMAILS: Record<string, string> = {
  'seoyun@weon.test': 'sieun@weon.test',
  'jiyu@weon.test': 'yugyeong@weon.test',
  'harin@weon.test': 'jieun@weon.test',
  'sua@weon.test': 'minji@weon.test',
};
export const currentEmail = (email: string) => RENAMED_EMAILS[email] ?? email;

/** MIDU 4명의 시연용 프로필 사진. Supabase 프로필에 avatar_url이 없으면 이메일로 찾아 이 사진을 써요 (loadFromSupabase.ts) */
export const DEMO_AVATARS: Record<string, string> = {
  'sieun@weon.test': avatarU1,
  'yugyeong@weon.test': avatarU2,
  'jieun@weon.test': avatarU3,
  'minji@weon.test': avatarU4,
};

export const users: User[] = [
  { id: 'u1', name: '이시은', email: 'sieun@weon.test', avatarUrl: DEMO_AVATARS['sieun@weon.test'], createdAt: '2026-09-01T10:00:00+09:00' },
  { id: 'u2', name: '구유경', email: 'yugyeong@weon.test', avatarUrl: DEMO_AVATARS['yugyeong@weon.test'], createdAt: '2026-09-01T10:05:00+09:00' },
  { id: 'u3', name: '이지은', email: 'jieun@weon.test', avatarUrl: DEMO_AVATARS['jieun@weon.test'], createdAt: '2026-09-02T14:20:00+09:00' },
  { id: 'u4', name: '김민지', email: 'minji@weon.test', avatarUrl: DEMO_AVATARS['minji@weon.test'], createdAt: '2026-09-03T09:12:00+09:00' },
  { id: 'u5', name: '정예린', email: 'yerin@weon.test', avatarUrl: null, createdAt: '2026-09-03T21:40:00+09:00' },
  { id: 'u6', name: '강나은', email: 'naeun@weon.test', avatarUrl: null, createdAt: '2026-09-05T11:00:00+09:00' },
  { id: 'u7', name: '윤소희', email: 'sohee@weon.test', avatarUrl: null, createdAt: '2026-09-08T16:30:00+09:00' },
  { id: 'u8', name: '오채원', email: 'chaewon@weon.test', avatarUrl: null, createdAt: '2026-09-10T13:15:00+09:00' },
];

// ── 팀 ────────────────────────────────────────────────
export const teams: Team[] = [
  {
    id: 't1',
    slug: 'midu',
    name: 'MIDU',
    // 새 팀 모달 수업/소속(course)으로 만든 팀이라고 보고, 한 줄 소개 = course
    description: 'MIDU UI/UX 소학회',
    color: 'var(--fill-brand)',
    accent: 'teal',
    createdAt: '2026-09-02T15:00:00+09:00',
  },
  {
    id: 't2',
    slug: 'capstone',
    name: '캡스톤',
    description: '캡스톤 디자인 — WEON 서비스 개발',
    color: 'var(--accent-foreground-purple)',
    accent: 'pink',
    createdAt: '2026-09-01T11:00:00+09:00',
  },
  {
    id: 't3',
    slug: 'grad-show',
    name: '졸준위',
    description: '졸업전시 준비위원회',
    color: 'var(--fill-success)',
    accent: 'orange',
    createdAt: '2026-09-10T20:00:00+09:00',
  },
];

// 이시은(u1)은 세 팀 모두 소속, 캡스톤에서는 팀장
export const teamMembers: TeamMember[] = [
  // MIDU (4명)
  { teamId: 't1', userId: 'u2', role: 'leader', joinedAt: '2026-09-02T15:00:00+09:00' },
  { teamId: 't1', userId: 'u1', role: 'member', joinedAt: '2026-09-02T15:10:00+09:00' },
  { teamId: 't1', userId: 'u3', role: 'member', joinedAt: '2026-09-02T15:12:00+09:00' },
  { teamId: 't1', userId: 'u4', role: 'member', joinedAt: '2026-09-03T09:20:00+09:00' },
  // 캡스톤 (4명)
  { teamId: 't2', userId: 'u1', role: 'leader', joinedAt: '2026-09-01T11:00:00+09:00' },
  { teamId: 't2', userId: 'u2', role: 'member', joinedAt: '2026-09-01T11:05:00+09:00' },
  { teamId: 't2', userId: 'u5', role: 'member', joinedAt: '2026-09-03T21:45:00+09:00' },
  { teamId: 't2', userId: 'u6', role: 'member', joinedAt: '2026-09-05T11:10:00+09:00' },
  // 졸준위 (5명)
  { teamId: 't3', userId: 'u7', role: 'leader', joinedAt: '2026-09-10T20:00:00+09:00' },
  { teamId: 't3', userId: 'u1', role: 'member', joinedAt: '2026-09-10T20:30:00+09:00' },
  { teamId: 't3', userId: 'u3', role: 'member', joinedAt: '2026-09-10T20:31:00+09:00' },
  { teamId: 't3', userId: 'u5', role: 'member', joinedAt: '2026-09-11T08:00:00+09:00' },
  { teamId: 't3', userId: 'u8', role: 'member', joinedAt: '2026-09-11T12:00:00+09:00' },
];

// ── 일정 ──────────────────────────────────────────────
// title에는 팀 이름을 넣지 않는다. 화면에서는 eventLabel()로 "MIDU 회의"처럼 붙여서 표시.
export const events: ScheduleEvent[] = [
  // 11월 1주차
  { id: 'e1', teamId: 't2', title: '회의', startAt: '2026-11-04T18:00:00+09:00', endAt: '2026-11-04T19:30:00+09:00', allDay: false, createdBy: 'u1' },
  { id: 'e2', teamId: 't1', title: '아이디어 발표', startAt: '2026-11-06T00:00:00+09:00', endAt: null, allDay: true, createdBy: 'u2' },

  // 11월 2주차 (홈 화면 캘린더)
  { id: 'e3', teamId: 't3', title: '전체 회의', startAt: '2026-11-09T23:00:00+09:00', endAt: '2026-11-10T00:00:00+09:00', allDay: false, createdBy: 'u7' },
  { id: 'e4', teamId: 't1', title: '회의', startAt: '2026-11-11T11:00:00+09:00', endAt: '2026-11-11T12:00:00+09:00', allDay: false, createdBy: 'u2' },
  { id: 'e5', teamId: 't2', title: '회의', startAt: '2026-11-11T18:00:00+09:00', endAt: '2026-11-11T19:30:00+09:00', allDay: false, createdBy: 'u1' },
  { id: 'e6', teamId: 't1', title: '제출 자료 마감', startAt: '2026-11-11T19:00:00+09:00', endAt: null, allDay: false, createdBy: 'u2' },
  { id: 'e7', teamId: 't3', title: '디자인 회의', startAt: '2026-11-12T23:00:00+09:00', endAt: '2026-11-13T00:00:00+09:00', allDay: false, createdBy: 'u7' },
  { id: 'e8', teamId: 't1', title: '중간 발표일', startAt: '2026-11-13T00:00:00+09:00', endAt: null, allDay: true, createdBy: 'u2' },

  // 11월 3주차 이후
  { id: 'e9', teamId: 't2', title: '중간 점검', startAt: '2026-11-18T15:00:00+09:00', endAt: '2026-11-18T16:00:00+09:00', allDay: false, createdBy: 'u1' },
  { id: 'e10', teamId: 't3', title: '포스터 시안 마감', startAt: '2026-11-20T23:59:00+09:00', endAt: null, allDay: false, createdBy: 'u7' },
  { id: 'e12', teamId: 't2', title: '최종 발표', startAt: '2026-12-09T00:00:00+09:00', endAt: null, allDay: true, createdBy: 'u1' },
];

// ── 마일스톤 ──────────────────────────────────────────
// 나의 태스크 홈(Figma 454:18251) '진행 중인 마일스톤'과 맞춰 둠. m4는 아직 시작 전
export const milestones: Milestone[] = [
  { id: 'm1', teamId: 't1', type: 'research', name: '사용자 인터뷰', startAt: '2026-11-04T00:00:00+09:00', endAt: '2026-11-13T23:59:00+09:00', progress: 70 },
  { id: 'm2', teamId: 't3', type: 'production', name: '포스터 시안', startAt: '2026-11-10T00:00:00+09:00', endAt: '2026-11-13T23:59:00+09:00', progress: 10 },
  { id: 'm3', teamId: 't2', type: 'production', name: '프로토타입', startAt: '2026-11-09T00:00:00+09:00', endAt: '2026-11-20T23:59:00+09:00', progress: 2 },
  { id: 'm4', teamId: 't1', type: 'presentation', name: '중간 발표', startAt: '2026-11-14T00:00:00+09:00', endAt: '2026-11-17T23:59:00+09:00', progress: 0 },
  { id: 'm5', teamId: 't2', type: 'presentation', name: '중간 점검', startAt: '2026-11-18T00:00:00+09:00', endAt: '2026-11-18T23:59:00+09:00', progress: 0 },
  { id: 'm6', teamId: 't3', type: 'research', name: '전시 준비', startAt: '2026-11-02T00:00:00+09:00', endAt: '2026-11-20T23:59:00+09:00', progress: 40 },
];

// ── 태스크 ────────────────────────────────────────────
// 이시은(u1)의 미완료 태스크는 나의 태스크 홈(Figma 454:18251)과 맞춰 둠
export const tasks: Task[] = [
  // MIDU
  { id: 'k1', teamId: 't1', milestoneId: 'm1', title: '사용자 인터뷰 결과 정리', status: 'done', progress: 100, siren: false, assigneeId: 'u1', dueAt: '2026-11-09T23:59:00+09:00', createdBy: 'u2', createdAt: '2026-11-03T12:00:00+09:00', submittedAt: '2026-11-09T21:40:00+09:00' },
  { id: 'k2', teamId: 't1', milestoneId: 'm4', title: '중간 발표 자료 3~5장 작성', status: 'in_progress', progress: 0, siren: false, assigneeId: 'u4', dueAt: '2026-11-11T19:00:00+09:00', createdBy: 'u2', createdAt: '2026-11-07T10:00:00+09:00' },
  { id: 'k3', teamId: 't1', milestoneId: 'm4', title: '프로토타입 플로우 수정', status: 'todo', progress: 0, siren: false, assigneeId: 'u3', dueAt: '2026-11-12T23:59:00+09:00', createdBy: 'u2', createdAt: '2026-11-08T14:00:00+09:00' },
  { id: 'k4', teamId: 't1', milestoneId: 'm4', title: '발표 대본 작성', status: 'todo', progress: 0, siren: false, assigneeId: 'u4', dueAt: '2026-11-12T23:59:00+09:00', createdBy: 'u2', createdAt: '2026-11-08T14:05:00+09:00' },
  { id: 'k14', teamId: 't1', milestoneId: 'm1', title: '인터뷰 결과 요약', status: 'in_progress', progress: 0, siren: false, assigneeId: 'u1', dueAt: '2026-11-10T23:59:00+09:00', createdBy: 'u2', createdAt: '2026-11-05T10:00:00+09:00' },
  { id: 'k16', teamId: 't1', milestoneId: 'm4', title: '발표 스크립트 초안', status: 'in_progress', progress: 10, siren: false, assigneeId: 'u1', dueAt: '2026-11-17T23:59:00+09:00', createdBy: 'u2', createdAt: '2026-11-09T10:00:00+09:00' },

  // 캡스톤
  { id: 'k5', teamId: 't2', milestoneId: 'm3', title: '디자인 토큰 스토리북 정리', status: 'done', progress: 100, siren: false, assigneeId: 'u1', dueAt: '2026-11-07T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-01T18:00:00+09:00', submittedAt: '2026-11-08T10:15:00+09:00' },
  { id: 'k6', teamId: 't2', milestoneId: 'm3', title: '홈 화면 퍼블리싱', status: 'in_progress', progress: 0, siren: false, assigneeId: 'u5', dueAt: '2026-11-14T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-04T19:30:00+09:00' },
  { id: 'k7', teamId: 't2', milestoneId: 'm3', title: '일정 API 설계', status: 'in_progress', progress: 0, siren: false, assigneeId: 'u6', dueAt: '2026-11-15T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-04T19:30:00+09:00' },
  { id: 'k8', teamId: 't2', milestoneId: 'm3', title: '팀 초대 플로우 와이어프레임', status: 'todo', progress: 0, siren: false, assigneeId: 'u5', dueAt: '2026-11-16T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-04T19:35:00+09:00' },
  { id: 'k9', teamId: 't2', milestoneId: 'm5', title: '중간 점검 보고서 초안', status: 'todo', progress: 0, siren: false, assigneeId: 'u2', dueAt: '2026-11-17T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-10T09:00:00+09:00' },
  { id: 'k15', teamId: 't2', milestoneId: 'm3', title: '하이파이 목업 제작하기', status: 'in_progress', progress: 40, siren: true, assigneeId: 'u1', dueAt: '2026-11-15T23:59:00+09:00', createdBy: 'u1', createdAt: '2026-11-09T11:00:00+09:00' },

  // 졸준위
  { id: 'k10', teamId: 't3', milestoneId: 'm2', title: '전시 포스터 시안 공유하기', status: 'todo', progress: 0, siren: false, assigneeId: 'u1', dueAt: '2026-11-12T22:00:00+09:00', createdBy: 'u7', createdAt: '2026-11-09T23:40:00+09:00' },
  { id: 'k11', teamId: 't3', milestoneId: 'm6', title: '전시장 대관 견적 받기', status: 'in_progress', progress: 0, siren: false, assigneeId: 'u8', dueAt: '2026-11-14T18:00:00+09:00', createdBy: 'u7', createdAt: '2026-11-09T23:45:00+09:00' },
  { id: 'k12', teamId: 't3', milestoneId: 'm6', title: '참여 학생 명단 확정', status: 'done', progress: 100, siren: false, assigneeId: 'u3', dueAt: '2026-11-08T23:59:00+09:00', createdBy: 'u7', createdAt: '2026-11-02T20:00:00+09:00', submittedAt: '2026-11-08T16:30:00+09:00' },

];

// ── 알림 ──────────────────────────────────────────────
// u1의 안 읽은 요청(n1·n6·n7·n8)은 나의 태스크 홈 '안 읽은 요청'과 맞춰 둠
export const notifications: Notification[] = [
  { id: 'n1', userId: 'u1', teamId: 't1', taskId: 'k14', type: 'report_request', actorId: null, message: 'MIDU에서 ‘인터뷰 결과 요약’ 진행 상황 보고를 요청했어요', detail: '중간 발표 전에 지금까지 정리한 내용을 공유해 주세요.', read: false, createdAt: '2026-11-11T08:40:00+09:00' },
  { id: 'n2', userId: 'u1', teamId: 't3', taskId: 'k10', type: 'task_assigned', actorId: 'u7', message: '졸준위에서 ‘전시 포스터 시안 공유하기’ 태스크가 배정됐어요', detail: null, read: false, createdAt: '2026-11-09T23:40:00+09:00' },
  { id: 'n3', userId: 'u1', teamId: 't3', taskId: null, type: 'event_created', actorId: 'u7', message: '졸준위에서 ‘디자인 회의’ 일정이 추가됐어요', detail: null, read: true, createdAt: '2026-11-09T23:50:00+09:00' },
  { id: 'n4', userId: 'u1', teamId: 't1', taskId: null, type: 'event_created', actorId: 'u2', message: 'MIDU에서 ‘중간 발표일’ 일정이 추가됐어요', detail: null, read: true, createdAt: '2026-11-06T15:00:00+09:00' },
  { id: 'n5', userId: 'u2', teamId: 't2', taskId: 'k9', type: 'task_assigned', actorId: 'u1', message: '캡스톤에서 ‘중간 점검 보고서 초안’ 태스크가 배정됐어요', detail: null, read: false, createdAt: '2026-11-10T09:00:00+09:00' },
  { id: 'n6', userId: 'u1', teamId: 't2', taskId: 'k15', type: 'revision_request', actorId: 'u5', message: '정예린님이 ‘하이파이 목업 제작하기’에 수정을 요청했어요', detail: '버튼 위치가 IA랑 달라요. 상단 고정으로 맞춰 주세요.', read: false, createdAt: '2026-11-10T22:14:00+09:00' },
  { id: 'n7', userId: 'u1', teamId: 't2', taskId: 'k15', type: 'nudge', actorId: 'u2', message: '구유경님이 ‘하이파이 목업 제작하기’에 찌르기를 보냈어요', detail: '진행 상황이 궁금해요!', read: false, createdAt: '2026-11-11T08:30:00+09:00' },
  { id: 'n8', userId: 'u1', teamId: 't3', taskId: 'k10', type: 'deadline_reminder', actorId: null, message: '‘전시 포스터 시안 공유하기’ 마감이 내일이에요', detail: '제출 항목: 결과물 · 핵심 요약 · AI 활용도', read: false, createdAt: '2026-11-11T00:00:00+09:00' },
  { id: 'n9', userId: 'u1', teamId: 't1', taskId: 'k16', type: 'deadline_extension', actorId: 'u2', message: '구유경님이 ‘발표 스크립트 초안’ 마감 연기를 승인했어요', detail: '마감이 11/15 → 11/17로 바뀌었어요.', read: true, createdAt: '2026-11-09T16:20:00+09:00' },
  { id: 'n10', userId: 'u1', teamId: 't2', taskId: 'k15', type: 'comment', actorId: 'u6', message: '강나은님이 ‘하이파이 목업 제작하기’에 댓글을 남겼어요', detail: '필터 영역 좋습니다!', read: true, createdAt: '2026-11-10T14:05:00+09:00' },
  // 구유경 · 김민지 (프로필 선택으로 들어가도 알림이 보이게)
  { id: 'n11', userId: 'u2', teamId: 't1', taskId: 'k2', type: 'comment', actorId: 'u4', message: '김민지님이 ‘중간 발표 자료 3~5장 작성’에 댓글을 남겼어요', detail: '3장까지 정리했어요. 나머지는 오늘 저녁까지 올릴게요.', read: false, createdAt: '2026-11-11T08:55:00+09:00' },
  { id: 'n12', userId: 'u2', teamId: 't1', taskId: 'k3', type: 'comment', actorId: 'u3', message: '이지은님이 ‘프로토타입 플로우 수정’에 댓글을 남겼어요', detail: '플로우 수정 방향 한 번 봐 주실 수 있나요?', read: true, createdAt: '2026-11-10T16:40:00+09:00' },
  { id: 'n13', userId: 'u4', teamId: 't1', taskId: 'k2', type: 'nudge', actorId: 'u2', message: '구유경님이 ‘중간 발표 자료 3~5장 작성’에 찌르기를 보냈어요', detail: '발표 전에 한 번 같이 맞춰 봐요!', read: false, createdAt: '2026-11-11T08:30:00+09:00' },
  { id: 'n14', userId: 'u4', teamId: 't1', taskId: 'k2', type: 'deadline_reminder', actorId: null, message: '‘중간 발표 자료 3~5장 작성’ 마감이 오늘이에요', detail: '제출 항목: 결과물 · 핵심 요약 · AI 활용도', read: false, createdAt: '2026-11-11T00:00:00+09:00' },
  { id: 'n15', userId: 'u4', teamId: 't1', taskId: 'k4', type: 'task_assigned', actorId: 'u2', message: 'MIDU에서 ‘발표 대본 작성’ 태스크가 배정됐어요', detail: null, read: true, createdAt: '2026-11-08T14:05:00+09:00' },
];

// ── 활동 기록 (히스토리 탭) ─────────────────────────────
// supabase/seed.sql의 activities와 같은 값. '태스크 추가'는 태스크마다 하나씩 자동으로 붙어요 (DB 트리거와 같음)
export const activities: Activity[] = [
  // 로그인 없이 사이트에서 바꾼 기록처럼 누가 했는지 모르는 활동 (히스토리에 '태스크가 수정됐어요.'로)
  { id: 'a0', teamId: 't1', actorId: null, taskId: 'k14', kind: 'task_updated', title: '인터뷰 결과 요약', detail: '설명 수정', createdAt: '2026-11-11T09:10:00+09:00' },
  { id: 'a1', teamId: 't1', actorId: 'u4', taskId: 'k2', kind: 'task_status_changed', title: '중간 발표 자료 3~5장 작성', detail: '시작 전 → 진행 중', createdAt: '2026-11-11T08:50:00+09:00' },
  { id: 'a2', teamId: 't1', actorId: 'u2', taskId: null, kind: 'role_change_accepted', title: '이지은 역할 변경', detail: '개발 → 디자인', createdAt: '2026-11-11T08:40:00+09:00' },
  { id: 'a3', teamId: 't1', actorId: 'u1', taskId: 'k14', kind: 'document_uploaded', title: '사용자 인터뷰 정리.docx', detail: '사용자 리서치 · 첨부파일 1개 추가', createdAt: '2026-11-10T09:00:00+09:00' },
  { id: 'a4', teamId: 't1', actorId: 'u1', taskId: 'k1', kind: 'task_status_changed', title: '사용자 인터뷰 결과 정리', detail: '진행 중 → 완료', createdAt: '2026-11-09T17:40:00+09:00' },
  { id: 'a5', teamId: 't1', actorId: 'u2', taskId: 'k16', kind: 'task_updated', title: '발표 스크립트 초안', detail: '마감일을 11월 17일로 수정', createdAt: '2026-11-09T16:20:00+09:00' },
  { id: 'a6', teamId: 't1', actorId: 'u2', taskId: null, kind: 'event_created', title: '중간 발표일', detail: null, createdAt: '2026-11-08T15:00:00+09:00' },
  { id: 'a7', teamId: 't1', actorId: 'u1', taskId: 'k14', kind: 'task_status_changed', title: '인터뷰 결과 요약', detail: '시작 전 → 진행 중', createdAt: '2026-11-06T10:00:00+09:00' },
  { id: 'a8', teamId: 't1', actorId: 'u2', taskId: null, kind: 'milestone_created', title: '중간 발표', detail: null, createdAt: '2026-11-03T11:00:00+09:00' },
  { id: 'a9', teamId: 't2', actorId: 'u1', taskId: 'k15', kind: 'task_status_changed', title: '하이파이 목업 제작하기', detail: '시작 전 → 진행 중', createdAt: '2026-11-10T10:00:00+09:00' },
  { id: 'a10', teamId: 't2', actorId: 'u1', taskId: null, kind: 'event_created', title: '중간 점검', detail: null, createdAt: '2026-11-05T09:00:00+09:00' },
  { id: 'a11', teamId: 't2', actorId: 'u1', taskId: 'k15', kind: 'task_reported', title: '하이파이 목업 제작하기', detail: '‘태스크 관리 화면 목업’ 완료 · 중간 결과물 링크 추가 figma.com/file/hifi-mockup', progress: 40, createdAt: '2026-11-10T14:20:00+09:00' },
  ...tasks.map<Activity>((task) => ({
    id: 'created-' + task.id, teamId: task.teamId, actorId: task.createdBy, taskId: task.id,
    kind: 'task_created', title: task.title, detail: null, progress: 0, createdAt: task.createdAt,
  })),
];

// ── 세부 태스크 ────────────────────────────────────────
// supabase/seed.sql의 subtasks와 같은 값 (날짜만 20일 앞)
export const subtasks: Subtask[] = [
  { id: 's1', taskId: 'k1', title: '인터뷰 녹취 정리', detail: '5명 · 회당 40분', position: 0, done: true, createdAt: '2026-11-03T12:00:00+09:00' },
  { id: 's2', taskId: 'k1', title: '핵심 발언 뽑기', detail: null, position: 1, done: true, createdAt: '2026-11-03T12:00:00+09:00' },
  { id: 's3', taskId: 'k1', title: '페인포인트 분류', detail: '어피니티 다이어그램', position: 2, done: true, createdAt: '2026-11-03T12:00:00+09:00' },
  { id: 's4', taskId: 'k1', title: '결과 문서 공유', detail: null, position: 3, done: true, createdAt: '2026-11-03T12:00:00+09:00' },
  { id: 's5', taskId: 'k16', title: '도입부 작성', detail: null, position: 0, done: false, createdAt: '2026-11-09T10:00:00+09:00' },
  { id: 's6', taskId: 'k16', title: '문제 정의 파트', detail: '인터뷰 결과 인용', position: 1, done: false, createdAt: '2026-11-09T10:00:00+09:00' },
  { id: 's7', taskId: 'k16', title: '해결안 파트', detail: null, position: 2, done: false, createdAt: '2026-11-09T10:00:00+09:00' },
  { id: 's8', taskId: 'k16', title: '예상 질문 정리', detail: 'Q&A 5개', position: 3, done: false, createdAt: '2026-11-09T10:00:00+09:00' },
  { id: 's9', taskId: 'k15', title: '메인 화면 목업', detail: null, position: 0, done: true, createdAt: '2026-11-09T11:00:00+09:00' },
  { id: 's10', taskId: 'k15', title: '태스크 관리 화면 목업', detail: null, position: 1, done: true, createdAt: '2026-11-09T11:00:00+09:00' },
  { id: 's11', taskId: 'k15', title: '새 태스크 팝업 목업', detail: '필수 항목 · AI 추천 표시', position: 2, done: false, createdAt: '2026-11-09T11:00:00+09:00' },
  { id: 's12', taskId: 'k15', title: '다크 모드 확인', detail: null, position: 3, done: false, createdAt: '2026-11-09T11:00:00+09:00' },
  { id: 's13', taskId: 'k15', title: '팀 리뷰 반영', detail: null, position: 4, done: false, createdAt: '2026-11-09T11:00:00+09:00' },
  { id: 's14', taskId: 'k10', title: '시안 3종 정리', detail: null, position: 0, done: false, createdAt: '2026-11-09T23:40:00+09:00' },
  { id: 's15', taskId: 'k10', title: '팀 공유용 링크 만들기', detail: null, position: 1, done: false, createdAt: '2026-11-09T23:40:00+09:00' },
  { id: 's16', taskId: 'k10', title: '피드백 받기', detail: '단톡방 투표', position: 2, done: false, createdAt: '2026-11-09T23:40:00+09:00' },
];

// ── 댓글 · 첨부 링크 (태스크 상세) ─────────────────────
// supabase/seed.sql과 같은 값. 알림 n6 · n10과 같은 댓글
export const taskComments: TaskComment[] = [
  { id: 'c1', taskId: 'k15', authorId: 'u6', kind: 'comment', body: '필터 영역 좋습니다!', createdAt: '2026-11-10T14:05:00+09:00' },
  { id: 'c2', taskId: 'k15', authorId: 'u5', kind: 'revision_request', body: '버튼 위치가 IA랑 달라요. 상단 고정으로 맞춰 주세요.', createdAt: '2026-11-10T22:14:00+09:00' },
];

export const taskAttachments: TaskAttachment[] = [
  { id: 'f1', taskId: 'k15', addedBy: 'u1', source: 'report', url: 'https://www.figma.com/file/hifi-mockup', documentId: null, label: null, createdAt: '2026-11-10T14:20:00+09:00' },
  { id: 'f2', taskId: 'k15', addedBy: 'u5', source: 'request', url: 'https://www.notion.so/weon/IA-v2', documentId: null, label: 'IA_v2', createdAt: '2026-11-09T11:00:00+09:00' },
];

// ── 자료실 문서 (문서 편집기에서 '자료실에 저장하기'한 것) ──
// 결과물 제출에서 링크 대신 고를 수 있어요. Supabase로 보면 documents(in_library) 행으로 갈아끼워요
export const teamDocuments: TeamDocument[] = [
  {
    id: 'd1', teamId: 't2', title: '사용자 리서치', format: 'online', createdBy: 'u2', updatedAt: '2026-11-08T16:10:00+09:00',
    contentHtml: '<h1>사용자 리서치</h1><h2>1. 조사 목적</h2><p>하이파이 목업 전에 주요 사용자의 탐색 습관을 확인해요.</p><h2>2. 결과</h2><ul><li>필터를 먼저 쓰는 사용자가 많았어요</li><li>상단 고정 버튼을 더 빨리 찾았어요</li></ul>',
  },
  {
    id: 'd2', teamId: 't2', title: '주간 회의록 11월 2주차', format: 'online', createdBy: 'u1', updatedAt: '2026-11-10T21:30:00+09:00',
    contentHtml: '<h1>주간 회의록</h1><h2>1. 안건</h2><p>하이파이 목업 리뷰 일정</p><h2>2. 결정 사항</h2><p>버튼은 상단 고정으로 맞춰요.</p><h2>3. 다음 할 일</h2><p>리뷰 반영 후 공유</p>',
  },
];

// 세부 태스크 개수 · 댓글 수 · 첨부 수는 위 줄에서 센다 (DB 트리거와 같음)
for (const task of tasks) {
  const list = subtasks.filter((s) => s.taskId === task.id);
  if (list.length > 0) task.subtasks = { done: list.filter((s) => s.done).length, total: list.length };
  const comments = taskComments.filter((c) => c.taskId === task.id).length;
  const files = taskAttachments.filter((f) => f.taskId === task.id).length;
  if (comments > 0) task.commentCount = comments;
  if (files > 0) task.fileCount = files;
}
