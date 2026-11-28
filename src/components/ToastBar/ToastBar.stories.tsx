import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { ToastBar } from './ToastBar';

const meta = {
  title: 'Components/ToastBar',
  component: ToastBar,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Figma Toast 컴포넌트. 화면 아래에서 72, 사이드바를 뺀 본문 영역 가운데에 3초 동안 떠요. 화면은 CSS 변수 --toastbar-area-start에 사이드바 영역 너비를 넣어 주세요 (홈: 215px = 바깥 여백 20 + Sidebar 195).',
      },
      story: { inline: false, height: '260px' },
    },
  },
  args: {
    open: true,
    message: '유저리서치(인터뷰)를 11/19 – 11/24로 옮겼어요',
    undo: false,
    onClose: () => {},
  },
  argTypes: {
    message: { control: 'text' },
    undo: { control: 'boolean' },
  },
} satisfies Meta<typeof ToastBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 버튼을 누르면 떴다가 3초 뒤 사라져요. 마우스를 올려 두면 닫히지 않아요 */
export const Playground: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [log, setLog] = useState('');
    return (
      <div style={{ minHeight: 260, padding: 24 }}>
        <Button
          onClick={() => {
            setOpen(true);
            setLog('');
          }}
        >
          토스트 띄우기
        </Button>
        {log && <p style={{ color: 'var(--foreground-tertiary)', fontSize: 13 }}>{log}</p>}
        <ToastBar {...args} open={open} onClose={() => setOpen(false)} onUndo={() => setLog('→ 되돌렸어요')} />
      </div>
    );
  },
};

/** 되돌리기=false (홈 찌르기 등) */
export const Default: Story = {
  args: { message: '최수아님을 콕 찔렀어요! 6시간 뒤에 다시 찌를 수 있어요' },
  render: (args) => (
    <div style={{ minHeight: 260 }}>
      <ToastBar {...args} onClose={() => {}} />
    </div>
  ),
};

/** 되돌리기=true (마일스톤 기간 옮기기 등) */
export const WithUndo: Story = {
  args: { undo: true },
  render: (args) => (
    <div style={{ minHeight: 260 }}>
      <ToastBar {...args} onClose={() => {}} />
    </div>
  ),
};

/** 사이드바가 있는 화면: 사이드바 영역(215)을 뺀 본문 영역 가운데 */
export const WithSidebarArea: Story = {
  render: (args) => (
    <div style={{ minHeight: 260, ['--toastbar-area-start' as string]: '215px' }}>
      <div style={{ position: 'fixed', inset: '0 auto 0 0', width: 215, background: 'var(--fill-neutral-weak)' }} />
      <ToastBar {...args} onClose={() => {}} />
    </div>
  ),
};
