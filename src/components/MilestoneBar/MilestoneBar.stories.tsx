import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type CSSProperties } from 'react';
import { TASK_STATUSES } from '../StatusMenu/StatusMenu';
import { TOOLTIP_TYPES } from '../Tooltip/Tooltip';
import { MILESTONE_BAR_SIZES, MILESTONE_BAR_STATES, MilestoneBar, type MilestoneBarProps } from './MilestoneBar';

const PERIOD = '11/20 (금) – 11/25 (수)';
const CRITICAL = '최종 마감일(12/3) 뒤로는 옮길 수 없어요';

const meta = {
  title: 'Components/MilestoneBar',
  component: MilestoneBar,
  parameters: {
    docs: {
      description: {
        component:
          'Figma MilestoneBar 컴포넌트. 마일스톤 타임라인 막대이며 MilestoneChip과는 다른 컴포넌트입니다. 모양과 상태만 그리고, 끌기·마감일 계산은 타임라인 화면에서 처리해 state로 넘깁니다.',
      },
    },
  },
  decorators: [
    // 툴팁이 막대 위에 뜨므로 위쪽 여백을 둬요. 너비는 Figma 시안처럼 473 (실제로는 기간만큼)
    (Story) => (
      <div style={{ width: 473, paddingTop: 40 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    state: 'default',
    size: 'md',
    disabled: false,
    label: '중간 발표 자료 준비',
    showFlag: true,
    showStatus: true,
    status: 'todo',
    overflowStart: false,
    overflowEnd: false,
    tooltip: { text: PERIOD, type: 'neutral' },
  },
  argTypes: {
    state: { control: 'inline-radio', options: MILESTONE_BAR_STATES },
    size: { control: 'inline-radio', options: MILESTONE_BAR_SIZES },
    status: { control: 'inline-radio', options: TASK_STATUSES },
    label: { control: 'text' },
    tooltip: { control: 'object' },
  },
} satisfies Meta<typeof MilestoneBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Controls에서 모든 prop을 바꿔볼 수 있어요. 툴팁은 state=hover · critical에서만 보여요.
 * state=default에서 마우스를 올리면 hover 모양(배경 · 이름 밑줄)만 나오고 툴팁은 안 나와요
 */
export const Playground: Story = {};

const label: CSSProperties = {
  fontSize: 12,
  color: '#6b7280',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};

const VARIANTS: { name: string; props: Partial<MilestoneBarProps> }[] = [
  { name: 'state=default · has-value=true', props: {} },
  { name: 'state=default · has-value=false', props: { label: undefined } },
  { name: 'state=hover', props: { state: 'hover', tooltip: { text: PERIOD, type: 'neutral' } } },
  { name: 'state=editing · has-value=true', props: { state: 'editing' } },
  { name: 'state=editing · has-value=false', props: { state: 'editing', label: undefined } },
  { name: 'state=dragging', props: { state: 'dragging' } },
  { name: 'state=critical', props: { state: 'critical', tooltip: { text: CRITICAL, type: 'critical' } } },
  { name: 'disabled=true', props: { disabled: true } },
];

/** Figma 8개 variant. 툴팁은 hover(neutral) · critical(critical)에서만 막대 위에 떠요 (default · editing · dragging은 숨김) */
export const AllStates: Story = {
  parameters: { controls: { include: ['size', 'showFlag', 'showStatus', 'status', 'overflowStart', 'overflowEnd'] } },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {VARIANTS.map(({ name, props }) => (
        <div key={name} style={{ display: 'flex', flexDirection: 'column', gap: 44 }}>
          <span style={label}>{name}</span>
          <MilestoneBar {...args} tooltip={undefined} state="default" {...props} />
        </div>
      ))}
    </div>
  ),
};

/** 처음 팀 만들 때(AI 추천): 전부 시작 전이라 상태 칩을 끔. state=default라 툴팁은 안 보여요 */
export const Onboarding: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <MilestoneBar label="주제 리서치" showStatus={false} tooltip={{ text: '11/10 (화) – 11/14 (토)' }} />
      <MilestoneBar label="중간 발표 자료 준비" showStatus={false} tooltip={{ text: PERIOD }} />
      <MilestoneBar showStatus={false} state="editing" />
    </div>
  ),
};

/** 팀 프로젝트 관리: 상태 칩을 켜고, 화면 밖으로 이어지는 막대는 ← / → 버튼. state=default라 툴팁은 안 보여요 */
export const TeamProject: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <MilestoneBar label="주제 리서치" status="done" overflowStart tooltip={{ text: '11/10 (화) – 11/14 (토)' }} />
      <MilestoneBar label="중간 발표 자료 준비" status="in_progress" tooltip={{ text: PERIOD }} />
      <MilestoneBar label="최종 발표" status="todo" overflowEnd tooltip={{ text: '11/30 (월) – 12/3 (목)' }} />
    </div>
  ),
};

/** 툴팁 type은 Tooltip 컴포넌트와 같아요. neutral은 state=hover, critical은 state=critical에서 보여요 */
export const TooltipTypes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 56 }}>
      {TOOLTIP_TYPES.map((type) => (
        <MilestoneBar
          key={type}
          state={type === 'critical' ? 'critical' : 'hover'}
          label="중간 발표 자료 준비"
          tooltip={{ text: type === 'critical' ? CRITICAL : PERIOD, type }}
        />
      ))}
    </div>
  ),
};

/**
 * 이름 수정 예시: 이름을 누르면 editing이 되어 입력칸으로 바뀌어요.
 * Enter·바깥 클릭 = onRename(새 이름), Esc = onRenameCancel(취소). 한글 조합 중 Enter는 확정하지 않아요
 */
export const Rename: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [name, setName] = useState('중간 발표 자료 준비');
    const [editing, setEditing] = useState(false);
    const [log, setLog] = useState('이름을 눌러 수정해 보세요');
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <MilestoneBar
          label={name}
          status="in_progress"
          state={editing ? 'editing' : 'default'}
          tooltip={{ text: PERIOD }}
          onRenameStart={() => setEditing(true)}
          onRename={(next) => {
            setName(next);
            setEditing(false);
            setLog(`onRename("${next}")`);
          }}
          onRenameCancel={() => {
            setEditing(false);
            setLog('onRenameCancel() · 이름은 그대로');
          }}
        />
        <output style={label}>{log}</output>
      </div>
    );
  },
};

/* ── size=sm ──────────────────────────────────────────
 * 높이 49 · padding 12/10 · 깃발 16 · 이름 Body2 15 SemiBold · ←/→ 버튼 24 · 상태 칩 없음 (showStatus · status 무시).
 * 색 · 테두리 · 그림자는 md와 같아요 */

/** size=sm 8개 variant 한눈에 보기. showStatus를 켜도 상태 칩은 안 나와요 */
export const AllStatesSm: Story = {
  args: { size: 'sm' },
  parameters: { controls: { include: ['showFlag', 'showStatus', 'status', 'overflowStart', 'overflowEnd'] } },
  render: AllStates.render,
};

/** size=sm · state=default (has-value=true). 마우스를 올리면 hover 모양 */
export const SmDefault: Story = { args: { size: 'sm' } };

/** size=sm · has-value=false: placeholder "입력하세요" */
export const SmEmpty: Story = { name: 'Sm 값 없음', args: { size: 'sm', label: undefined } };

/** size=sm · state=hover: 배경 fill/white-hover + 이름 밑줄 + neutral 툴팁 */
export const SmHover: Story = { args: { size: 'sm', state: 'hover' } };

/** size=sm · state=editing: 이름 자리가 입력칸 */
export const SmEditing: Story = { args: { size: 'sm', state: 'editing' } };

/** size=sm · state=dragging: 테두리 focus + shadow-normal */
export const SmDragging: Story = { args: { size: 'sm', state: 'dragging' } };

/** size=sm · state=critical: 배경 fill/critical-weak + 테두리 critical + critical 툴팁 */
export const SmCritical: Story = {
  args: { size: 'sm', state: 'critical', tooltip: { text: CRITICAL, type: 'critical' } },
};

/** size=sm · disabled: opacity 40% */
export const SmDisabled: Story = { args: { size: 'sm', disabled: true } };

/** size=sm · ←/→ 버튼 24×24 (padding 4 · radius round-4 · 아이콘 16) */
export const SmOverflow: Story = { args: { size: 'sm', overflowStart: true, overflowEnd: true } };
