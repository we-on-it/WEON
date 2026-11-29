import type { Meta, StoryObj } from '@storybook/react-vite';
import { demoNoticeLeaderId, demoNotices, demoNoticeUserId } from './noticeData';
import { TeamNotice } from './TeamNotice';

const meta = {
  title: 'Pages/TeamNotice',
  component: TeamNotice,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '팀 공지 콘텐츠 영역 (Figma 팀 공지 섹션). 사이드바·프로젝트 탭은 TeamProjectHome이 그리고, 이 화면은 그 안에 끼워 넣는 내용만 그려요. 데이터는 시연용 더미(noticeData.ts)이고, 공지 테이블이 생기면 notices · onNoticesChange로 연결합니다.',
      },
    },
  },
  args: {
    onBack: () => {},
  },
  // Figma 공지 화면의 콘텐츠 폭(1151)과 배경으로 감싸서 봐요
  decorators: [
    (Story) => (
      <div style={{ minHeight: '100vh', padding: '40px 32px', background: 'var(--background-default)' }}>
        <div style={{ maxWidth: 1151, margin: '0 auto' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof TeamNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Figma 공지 화면과 같은 상태. 관리 권한(··· 메뉴 · 공지 쓰기)을 켜고, 아직 확인 안 한 팀원(한서윤) 입장에서 봐요.
 * 공지 쓰기 · 수정 · 상단 고정 · 삭제(되돌리기) · 확인했어요를 직접 눌러 보세요
 */
export const Playground: Story = {
  args: { canManage: true },
};

/** 팀장으로 보기: 내가 쓴 공지라 확인 버튼 대신 '확인함' */
export const AsLeader: Story = {
  args: { currentUserId: demoNoticeLeaderId },
};

/** 팀원으로 보기: 공지 쓰기와 ··· 메뉴가 없고, 확인했어요만 누를 수 있어요 */
export const AsMember: Story = {
  args: { currentUserId: demoNoticeUserId, canManage: false },
};

/** 빈 상태 (Figma [EMPTY] 공지 화면) */
export const Empty: Story = {
  args: { defaultNotices: [], canManage: true },
};

/** 확인 요청을 끈 공지는 확인 현황이 없어요 */
export const WithoutReadReceipt: Story = {
  args: {
    canManage: true,
    defaultNotices: demoNotices.map((n) => ({ ...n, requestConfirm: false })),
  },
};

/** 프로젝트 화면 안에 넣을 때처럼 '홈으로 돌아가기' 없이 */
export const WithoutBack: Story = {
  args: { onBack: undefined, canManage: true },
};
