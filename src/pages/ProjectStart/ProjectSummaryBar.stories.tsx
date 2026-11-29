import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProjectSummaryBar, formatSummaryDate } from './ProjectSummaryBar';

const START = formatSummaryDate(new Date(2026, 10, 11));
const END = formatSummaryDate(new Date(2026, 11, 3));

const meta = {
  title: 'ProjectStart/ProjectSummaryBar',
  component: ProjectSummaryBar,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '"시작하기" 팝업의 프로젝트 요약 바. 항목(label · value)을 가로로 나열해요 (항목 사이 40 · 라벨-값 8). 보여주기만 하고 입력칸이 아니에요. 마일스톤 로딩 · 결과 화면에서도 항목만 바꿔 재사용해요.',
      },
    },
  },
  args: {
    items: [
      { label: '프로젝트 시작일', value: START },
      { label: '최종 마감일', value: END },
    ],
  },
} satisfies Meta<typeof ProjectSummaryBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 항목 2개: 시작일 · 마감일 (시작하기 1단계) */
export const TwoItems: Story = {};

/** 항목 3개: 시작일 · 마감일 · 최종 결과물 */
export const ThreeItems: Story = {
  args: {
    items: [
      { label: '프로젝트 시작일', value: START },
      { label: '최종 마감일', value: END },
      { label: '최종 결과물', value: '중간 발표' },
    ],
  },
};
