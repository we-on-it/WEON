import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { fn } from 'storybook/test';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { ProjectSetupBanner } from './ProjectSetupBanner';

const meta = {
  title: 'ProjectStart/ProjectSetupBanner',
  component: ProjectSetupBanner,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '팀 홈 위쪽 "프로젝트 준비" 배너. 시작하기(마일스톤 · 그라운드 룰)를 아직 안 했거나 중간에 닫았을 때 보여줘요. 상태는 `useProjectSetupDraft(team.id).status`를 그대로 넘기고(done이면 배너를 그리지 않아요), 버튼을 누르면 시작하기 팝업을 저장된 지점부터 열어요.',
      },
    },
  },
  args: { status: 'not-started', onAction: fn() },
  argTypes: {
    status: { control: 'inline-radio', options: ['not-started', 'draft-milestone', 'draft-ground-rule'] },
  },
  // 팀 홈 본문 폭 (1502 화면 기준 1148)
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1148, padding: 24, background: 'var(--background-default)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProjectSetupBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시작 전: [시작하기] */
export const NotStarted: Story = {};

/** 마일스톤 작성 중에 닫음: [이어서 쓰기] */
export const DraftMilestone: Story = { args: { status: 'draft-milestone' } };

/** 그라운드 룰 작성 중에 닫음: [이어서 쓰기] */
export const DraftGroundRule: Story = { args: { status: 'draft-ground-rule' } };

const block = (style: CSSProperties): CSSProperties => ({
  borderRadius: 16,
  background: 'var(--fill-neutral-weak)',
  ...style,
});

/**
 * (리뷰용) 팀 홈 위에 놓인 모습: 시작하기를 중간에 닫은 직후, 배너가 "작성 중인 마일스톤이 있어요"로 바뀌고
 * "작성한 내용을 임시 저장했어요" 토스트가 떠 있어요. 팀 홈 대신 회색 영역으로 자리만 잡았어요 (팀원 컴포넌트는 안 씀)
 */
export const InPage: Story = {
  args: { status: 'draft-milestone' },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div
        style={{
          display: 'flex',
          gap: 24,
          minHeight: '100vh',
          padding: 24,
          boxSizing: 'border-box',
          background: 'var(--background-default)',
        }}
      >
        {/* 사이드바 자리 */}
        <div style={block({ width: 240, flexShrink: 0 })} />
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 24, minWidth: 0 }}>
          {/* 팀 이름 · 탭 자리 */}
          <div style={block({ height: 56, width: 360 })} />
          <Story />
          {/* 일정 · 태스크 자리 */}
          <div style={block({ height: 240 })} />
          <div style={block({ height: 320 })} />
        </div>
        {/* 토스트는 3초 뒤 닫히지만 리뷰용으로 띄워 둬요 */}
        <ToastBar open message="작성한 내용을 임시 저장했어요" onClose={() => {}} />
      </div>
    ),
  ],
};
