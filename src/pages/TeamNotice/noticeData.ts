// ⚠️ 디미버스 시연용 더미 데이터입니다. 공지 테이블이 Supabase에 생기면 이 파일의 타입을 그대로 옮겨 쓰고 데이터는 교체합니다.
import { CURRENT_USER_ID, MOCK_NOW } from '../../mocks/db';
import { getMyTeams, getTeamMembers } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
// 시연용 첨부 파일 (내용이 든 짧은 PDF). 받으면 진짜 파일이 내려가요
import feedbackPdfUrl from './files/midterm-feedback.pdf?url';
import guidePdfUrl from './files/midterm-guide.pdf?url';

/** 공지에 붙은 첨부 파일 */
export type NoticeFile = {
  id: ID;
  name: string;
  /** 바이트 */
  size: number;
  /** 다운로드 주소. 없으면 다운로드 버튼을 숨겨요 */
  url?: string;
};

export type Notice = {
  id: ID;
  title: string;
  /** 줄바꿈은 그대로 보여요 (• 목록도 글자로 입력) */
  body: string;
  authorId: ID;
  /** 작성 시각 (ISO 8601, KST) */
  createdAt: string;
  /** 수정했으면 수정 시각. 메타 줄에 '· 수정됨'이 붙어요 */
  updatedAt?: string;
  /** 상단 고정. 고정된 공지가 타임라인 맨 위로 올라가요 */
  pinned: boolean;
  /** 팀원에게 확인 요청. 켜면 카드 아래에 확인 현황이 보여요 */
  requestConfirm: boolean;
  /** 확인한 팀원 id */
  confirmedBy: ID[];
  files: NoticeFile[];
};

/** 공지 화면에 보여줄 팀원 (확인 현황 아바타 순서) */
export type NoticeMember = {
  id: ID;
  name: string;
  avatarUrl?: string | null;
  role: 'leader' | 'member';
};

/**
 * 시연 공지를 붙일 팀. 더미 데이터는 't1', Supabase로 받으면 id가 uuid라 이름(MIDU)으로 찾아요.
 * 둘 다 없으면 't1' (팀원이 없어도 화면이 멈추지 않게 아래에서 기본값을 써요)
 */
const demoTeam = getMyTeams().find((t) => t.id === 't1') ?? getMyTeams().find((t) => t.name === 'MIDU');
export const NOTICE_TEAM_ID = demoTeam?.id ?? 't1';

export const demoNoticeMembers: NoticeMember[] = getTeamMembers(NOTICE_TEAM_ID)
  // 팀장을 맨 앞에
  .sort((a, b) => (a.role === b.role ? 0 : a.role === 'leader' ? -1 : 1))
  .map(({ id, name, avatarUrl, role }) => ({ id, name, avatarUrl, role }));

const leader = demoNoticeMembers.find((m) => m.role === 'leader') ?? demoNoticeMembers[0];
/** 팀원을 못 찾았을 때도 멈추지 않게 지금 사용자를 작성자로 써요 */
const leaderId = leader?.id ?? CURRENT_USER_ID;
const memberIds = demoNoticeMembers.map((m) => m.id);

export const demoNoticeNow = MOCK_NOW;
export const demoNoticeUserId = CURRENT_USER_ID;
export const demoNoticeLeaderId = leaderId;

export const demoNotices: Notice[] = [
  {
    id: 'n3',
    title: '중간 발표 이후 피드백 정리한 거 꼭 확인해주세요',
    body: [
      '중간 발표 때 받은 피드백을 정리했어요. 맡은 부분은 11/14(금)까지 반영해 주세요.',
      '• 메인 화면: 오늘 할 일 위젯을 위로 올리기 (이시은)',
      '• 인터뷰 결과: 문제 정의 문장 다듬기 (이지은)',
      '• 프로토타입: 알림센터 흐름 다시 확인하기 (김민지)',
      '수정한 파일은 해당 태스크에 수정된 파일 올려주시고, 진행 보고 남겨주세요.',
    ].join('\n'),
    authorId: leaderId,
    createdAt: '2026-11-10T21:10:00+09:00',
    updatedAt: '2026-11-10T22:02:00+09:00',
    pinned: true,
    requestConfirm: true,
    // 지금 보는 사람(이시은)은 아직 확인 전
    confirmedBy: memberIds.filter((id) => id !== CURRENT_USER_ID),
    files: [{ id: 'f1', name: '중간발표_피드백정리.pdf', size: 100274, url: feedbackPdfUrl }],
  },
  {
    id: 'n2',
    title: '중간 발표 일정 안내',
    body: ['중간 발표가 11/7(금) 14:00로 확정됐어요.', '발표 자료는 11/6(목)까지 자료실 › 파일에 올려주세요.'].join('\n'),
    authorId: leaderId,
    createdAt: '2026-11-03T15:20:00+09:00',
    pinned: false,
    requestConfirm: true,
    confirmedBy: memberIds,
    files: [{ id: 'f2', name: '중간발표_가이드.pdf', size: 102648, url: guidePdfUrl }],
  },
  {
    id: 'n1',
    title: '그라운드 룰이 정해졌어요',
    body: ['• 회의 시작 10분 전까지 입장하기', '• 맡은 태스크는 마감 하루 전까지 진행 보고하기', '• 피드백은 24시간 안에 확인하고 답하기'].join('\n'),
    authorId: leaderId,
    createdAt: '2026-10-27T20:05:00+09:00',
    pinned: false,
    requestConfirm: true,
    confirmedBy: memberIds,
    files: [],
  },
];
