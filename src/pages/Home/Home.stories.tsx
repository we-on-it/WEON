import type { Meta, StoryObj } from '@storybook/react-vite';
import { Home } from './Home';

const meta = {
  title: 'Pages/Home',
  component: Home,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '홈 화면. 왼쪽 Sidebar + 인사말 → 주간 캘린더 → [나에게 온 요청 | 나의 할 일] → 할 일 표. 데이터는 src/mocks (기준 시각 MOCK_NOW = 2026-11-11 09:00).',
      },
    },
  },
} satisfies Meta<typeof Home>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Figma 홈 최종본과 같은 날짜(11/11 수, 2주차).
 * ‹ › 로 주·달 이동 · 주간/월간 토글 · 나의 할 일 상태 칩을 누르면 StatusMenu ·
 * 할 일 표 찌르기 → "찔렀어요!" + ToastBar (6시간 뒤 다시 찌르기)
 */
export const Default: Story = {};

/** 캘린더를 월간으로 연 모습 */
export const MonthView: Story = {
  args: { initialCalendarView: 'month' },
};

/** 저녁 시각이면 인사말이 "좋은 저녁입니다"로 바뀌어요 */
export const Evening: Story = {
  args: { now: '2026-11-11T19:30:00+09:00' },
};
