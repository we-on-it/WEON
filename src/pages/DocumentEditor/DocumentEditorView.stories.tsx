import type { Meta, StoryObj } from '@storybook/react-vite';
import { DocumentEditorView } from './DocumentEditorView';

const meta = {
  title: 'Pages/DocumentEditor',
  component: DocumentEditorView,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '문서 편집 화면 콘텐츠 영역 (Figma [웹] 문서 02). 사이드바는 바깥 화면이 그리고, 이 화면은 상단 바 · 서식 툴바 · A4 용지 · 하단 상태와 저장 팝업 2종(자료실에 저장하기 · 양식으로 저장하기)을 그려요. 데이터는 시연용 더미(documentData.ts)입니다.',
      },
    },
  },
  args: {
    onBack: () => {},
    onOpenLibrary: () => {},
  },
  argTypes: {
    onSaveToLibrary: { action: 'saveToLibrary' },
    onSaveAsTemplate: { action: 'saveAsTemplate' },
    onAutosave: { action: 'autosave' },
  },
  // Figma 콘텐츠 영역(1158)과 배경으로 감싸서 봐요
  decorators: [
    (Story) => (
      <div style={{ minHeight: '100vh', padding: '16px 0 40px', background: 'var(--background-default)' }}>
        <div style={{ maxWidth: 1158, margin: '0 auto' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof DocumentEditorView>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * '주간 회의록' 양식으로 시작한 문서. 글을 고치면 1초 뒤 '자동 저장됨'이 뜨고,
 * 이 브라우저에 저장돼서 새로고침해도 이어서 보여요. 상단 버튼으로 저장 팝업을 열어 보세요
 */
export const Playground: Story = {
  args: { autosaveKey: 'storybook-weekly-minutes' },
};

/** 자동 저장 없이 (저장 상태 표시 숨김) */
export const WithoutAutosave: Story = {};

/** 빈 문서 */
export const Blank: Story = {
  args: { title: '제목 없는 문서', templateName: '', content: '<h1></h1><p></p>' },
};
