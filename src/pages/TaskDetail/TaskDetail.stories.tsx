import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams } from '../../mocks/queries';
import { TaskDetail } from './TaskDetail';

const user = getCurrentUser();
const projects = getMyTeams().map((t) => ({ id: t.id, name: t.name }));

const meta = {
  title: 'Pages/TaskDetail',
  component: TaskDetail,
  parameters: { layout: 'fullscreen' },
  args: { taskId: 'k15' },
  argTypes: {
    onDeleted: { action: 'deleted' },
    onNotFound: { action: 'notFound' },
  },
  decorators: [
    // 실제 화면과 같은 공통 틀(AppLayout) 안에 넣어 보여줘요
    (Story) => (
      <AppLayout
        sidebar={
          <Sidebar
            activeMenu="my-tasks"
            projects={projects}
            userName={user.name}
            avatar={<Avatar size="medium" initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          />
        }
      >
        <Story />
      </AppLayout>
    ),
  ],
} satisfies Meta<typeof TaskDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 태스크 상세 (Figma 893:23066). 하이파이 목업 제작하기: 세부 태스크 2/5 · 댓글 2 · 첨부 링크 2 · 진행 보고 1건 */
export const Default: Story = {};

/** 리서치 마일스톤 태스크. 결과물 제출에서 확인된 출처가 1개 이상 필요해요 */
export const Research: Story = { args: { taskId: 'k14' } };

/** 결과물 제출 팝업 (Figma 454:20384)을 연 상태. 결과물은 외부 링크나 자료실 문서로 받아요 */
export const Submit: Story = { args: { openSubmit: true } };

/** 세부 태스크 · 댓글 · 첨부가 없는 태스크 */
export const Empty: Story = { args: { taskId: 'k9' } };

/** 없는 태스크 주소로 들어왔을 때 */
export const NotFound: Story = { args: { taskId: 'missing' } };
