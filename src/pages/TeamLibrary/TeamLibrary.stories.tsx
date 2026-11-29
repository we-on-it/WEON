import type { Meta, StoryObj } from '@storybook/react-vite';
import { TeamLibrary } from './TeamLibrary';

const meta = {
  title: 'Pages/TeamLibrary',
  component: TeamLibrary,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '자료실(첨부파일 탭) 콘텐츠 영역. 사이드바·프로젝트 탭은 TeamProjectHome이 그리고, 이 화면은 탭 안 내용만 그려요. 데이터는 시연용 더미(libraryData.ts)입니다.',
      },
    },
  },
  args: {
    onUseTemplate: () => {},
    onOpenTemplate: () => {},
    onOpenFile: () => {},
  },
  argTypes: {
    onUseTemplate: { action: 'useTemplate' },
    onOpenTemplate: { action: 'openTemplate' },
    onOpenFile: { action: 'openFile' },
  },
  // Figma 콘텐츠 폭(1151)과 배경으로 감싸서 봐요
  decorators: [
    (Story) => (
      <div style={{ minHeight: '100vh', padding: '40px 32px', background: 'var(--background-default)' }}>
        <div style={{ maxWidth: 1151, margin: '0 auto' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof TeamLibrary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma와 같은 구성. 유형·등록자·정렬 필터와 검색, 섹션 접기를 눌러 보세요 */
export const Playground: Story = {};

/** 팀 양식·파일이 아직 없을 때 */
export const Empty: Story = {
  args: { teamTemplates: [], files: [] },
};
