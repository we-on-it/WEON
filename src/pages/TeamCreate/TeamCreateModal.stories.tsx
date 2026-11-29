import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { MOCK_NOW } from '../../mocks/queries';
import { Home } from '../Home/Home';
import { TeamCreateModal, type CreateTeam, type CreatedTeam, type TeamCreateValues } from './TeamCreateModal';

/** 스토리 "오늘" 고정: 2026-11-11(수) */
const TODAY = new Date(2026, 10, 11);

const FILLED = {
  name: 'UI프로젝트',
  course: 'UI프로젝트 (3-2)',
  startDate: new Date(2026, 10, 11),
  endDate: new Date(2026, 11, 3),
  memberCount: 1,
  color: 'teal',
} as const;

/** 스토리 초대 링크 고정 (목 데이터 예시) */
const INVITE_LINK = 'weon.kr/invite/k3Xa9Qm';

/** 스토리용 팀: 링크를 고정해 스냅샷이 매번 바뀌지 않게 */
const storyTeam = (values: TeamCreateValues): CreatedTeam => ({
  ...values,
  id: 'story-team',
  inviteLink: INVITE_LINK,
});

/** 스토리용 팀 만들기 (DB 대신) */
const createStoryTeam = async (values: TeamCreateValues) => storyTeam(values);

/** 2단계 리뷰용 팀 */
const team = (name: string, color: CreatedTeam['color']): CreatedTeam => storyTeam({ ...FILLED, name, color });

const meta = {
  title: 'TeamCreate/TeamCreateModal',
  component: TeamCreateModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '"새 팀 프로젝트" 만들기 모달. 1단계(팀 정보 입력)에서 이름 · 수업/소속 · 시작일 · 최종 마감일 · 팀 색이 다 있어야 [다음]이 켜지고, 누르면 팀을 만들어 같은 Popup 안에서 2단계(팀 생성 완료 · 초대 링크 복사)로 바뀌어요. [이전]으로 돌아가 고치면 같은 팀(id · 초대 링크 유지)의 정보만 바뀌어요. 닫으면 onClose(team?), [프로젝트 시작하기]는 onStart(team). 스토리는 "오늘"을 2026-11-11로, 초대 링크를 weon.kr/invite/k3Xa9Qm로 고정해요.',
      },
      story: { inline: false, height: '900px' },
    },
  },
  args: {
    open: true,
    onClose: fn(),
    onStart: fn(),
    createTeam: fn(createStoryTeam),
    updateTeam: fn(async () => {}),
    today: TODAY,
  },
} satisfies Meta<typeof TeamCreateModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 전부 비어 있어요. [다음] 비활성 */
export const Empty: Story = {
  play: async () => {
    const popup = within(document.body);
    await expect(popup.getByRole('button', { name: '다음' })).toBeDisabled();
  },
};

/** 다 채운 모습. [다음] 활성 */
export const Filled: Story = {
  args: { initialValues: FILLED },
  play: async () => {
    const popup = within(document.body);
    await expect(popup.getByRole('button', { name: '다음' })).toBeEnabled();
  },
};

/**
 * (리뷰용) 최종 마감일 달력이 열린 모습. 시작일(11/11) 이전은 고를 수 없어 회색.
 * 마감일(12/3)이 있는 12월로 열리므로, 회색 날이 보이게 11월로 한 달 넘겨 둬요
 */
export const DatePickerOpen: Story = {
  args: { initialValues: FILLED, defaultEndDateOpen: true },
  play: async () => {
    const page = within(document.body);
    const prev = await page.findByRole('button', { name: '이전 달' });
    await userEvent.click(prev);
    prev.blur(); // 리뷰 스냅샷에 화살표 포커스 링이 남지 않게
    await expect(page.getByRole('button', { name: '2026년 11월 10일 화요일' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

/** (리뷰용) 홈 화면 위에 모달이 열려 dim이 깔린 모습 */
export const OverHome: Story = {
  render: (args) => (
    <>
      <Home now={MOCK_NOW} />
      <TeamCreateModal {...args} />
    </>
  ),
};

/* ── 2단계: 팀 생성 완료 ── */

/** 2단계: "MIDU" · 청록 → 청록 원에 "M" */
export const Created: Story = {
  args: { initialTeam: team('MIDU', 'teal'), initialStep: 'created' },
};

/** 2단계: 한글 이름 "캡스톤" · 보라 → "캡" */
export const CreatedKorean: Story = {
  args: { initialTeam: team('캡스톤', 'purple'), initialStep: 'created' },
};

/** 2단계에서 [복사하기]를 누른 뒤 "링크를 복사했어요" 토스트가 뜬 모습 (토스트는 3초 뒤 닫혀요) */
export const CopyLink: Story = {
  args: { initialTeam: team('MIDU', 'teal'), initialStep: 'created' },
  play: async () => {
    // 스토리 iframe은 클립보드 권한이 없을 수 있어, 복사 성공으로 바꿔 끼워요
    const writeText = fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const page = within(document.body);
    await userEvent.click(page.getByRole('button', { name: '초대 링크 복사하기' }));
    await expect(writeText).toHaveBeenCalledWith(INVITE_LINK);
    await expect(await page.findByText('링크를 복사했어요')).toBeVisible();
  },
};

/** 흐름: 1단계 다 채우고 [다음] → 같은 Popup 안에서 2단계로, 포커스는 [복사하기]. X로 닫으면 만든 팀과 함께 onClose */
export const FullFlow: Story = {
  args: { initialValues: { ...FILLED, name: 'MIDU' } },
  play: async ({ args }) => {
    const page = within(document.body);
    const dialog = page.getByRole('dialog', { name: '새 팀 프로젝트' });
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByRole('heading', { name: '[MIDU] 팀을 만들었어요' })).toBeVisible();
    // Popup은 그대로(같은 요소)고 내용만 바뀌어요
    await expect(page.getByRole('dialog', { name: '새 팀 프로젝트' })).toBe(dialog);
    await expect(page.getByLabelText('초대링크')).toHaveValue(INVITE_LINK);
    await expect(page.getByRole('button', { name: '초대 링크 복사하기' })).toHaveFocus();
    await expect(args.createTeam).toHaveBeenCalledTimes(1);
    await userEvent.click(page.getByRole('button', { name: '닫기' }));
    await expect(args.onClose).toHaveBeenCalledWith(expect.objectContaining({ name: 'MIDU', inviteLink: INVITE_LINK }));
  },
};

/**
 * 흐름: 2단계 [이전] → 1단계에 값이 그대로 · 포커스는 프로젝트 이름 칸.
 * 이름을 고쳐 다시 [다음] → 새 팀을 만들지 않고(createTeam 1번) 같은 초대 링크로 제목만 바뀌어요
 */
export const BackAndEdit: Story = {
  args: { initialValues: { ...FILLED, name: 'MIDU' } },
  play: async ({ args }) => {
    const page = within(document.body);
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await userEvent.click(await page.findByRole('button', { name: '이전' }));

    const name = page.getByLabelText('프로젝트 이름');
    await expect(name).toHaveValue('MIDU');
    await expect(name).toHaveFocus();
    await expect(page.getByLabelText('수업/소속')).toHaveValue(FILLED.course);
    await expect(page.getByRole('button', { name: '시작일' })).toHaveTextContent('11/11(수)');
    await expect(page.getByRole('button', { name: '최종 마감일' })).toHaveTextContent('12/3(목)');
    await expect(page.getByRole('radio', { name: '청록' })).toBeChecked();

    await userEvent.clear(name);
    await userEvent.type(name, 'MIDU 2');
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByRole('heading', { name: '[MIDU 2] 팀을 만들었어요' })).toBeVisible();
    await expect(page.getByLabelText('초대링크')).toHaveValue(INVITE_LINK);
    await expect(args.createTeam).toHaveBeenCalledTimes(1);
    await expect(args.updateTeam).toHaveBeenCalledWith(expect.objectContaining({ id: 'story-team', name: 'MIDU 2' }));
  },
};

/** 흐름: 팀을 만들지 못하면(DB 오류) 1단계에 그대로 남고 아래에 토스트로 알려요. [다음]을 다시 누를 수 있어요 */
export const CreateFailed: Story = {
  args: {
    initialValues: FILLED,
    createTeam: fn<CreateTeam>(async () => {
      throw new Error('network');
    }),
  },
  play: async ({ args }) => {
    const page = within(document.body);
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByText('팀을 만들지 못했어요. 잠시 후 다시 시도해 주세요')).toBeVisible();
    await expect(page.getByRole('heading', { name: '어떤 팀 프로젝트인가요?' })).toBeVisible();
    await expect(page.getByRole('button', { name: '다음' })).toBeEnabled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};
