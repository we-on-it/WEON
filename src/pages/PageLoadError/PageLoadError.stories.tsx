import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PageLoadError } from './PageLoadError';

const meta = {
  title: 'Pages/PageLoadError',
  component: PageLoadError,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '화면 파일을 불러오지 못했을 때 스켈레톤 대신 보이는 안내. 배포 직후 옛 파일을 찾는 경우 등은 먼저 한 번 새로고침해 보고, 그래도 안 되면 이 화면이 떠요. 피그마 시안 없이 기존 토큰으로 만든 화면이에요.',
      },
    },
  },
  args: { onRetry: fn() },
} satisfies Meta<typeof PageLoadError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
