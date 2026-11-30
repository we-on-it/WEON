import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { DEMO_AVATARS } from '../../mocks/db';
import { ProfileSelect } from './ProfileSelect';

const meta = {
  title: 'Pages/ProfileSelect',
  component: ProfileSelect,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '시연용 시작 화면. 로그인 대신 MIDU 4명 중 누구로 들어갈지 골라요. 고른 사람은 브라우저에 기억되고, 설정 > 계정 > 로그아웃으로 다시 고를 수 있어요. 피그마 시안 없이 기존 토큰으로 만든 화면이에요.',
      },
    },
  },
  args: {
    onSelect: fn(),
    profiles: [
      { email: 'yugyeong@weon.test', name: '구유경', role: 'MIDU 팀장', avatarUrl: DEMO_AVATARS['yugyeong@weon.test'] },
      { email: 'sieun@weon.test', name: '이시은', role: 'MIDU 팀원', avatarUrl: DEMO_AVATARS['sieun@weon.test'] },
      { email: 'jieun@weon.test', name: '이지은', role: 'MIDU 팀원', avatarUrl: DEMO_AVATARS['jieun@weon.test'] },
      { email: 'minji@weon.test', name: '김민지', role: 'MIDU 팀원', avatarUrl: DEMO_AVATARS['minji@weon.test'] },
    ],
  },
} satisfies Meta<typeof ProfileSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
