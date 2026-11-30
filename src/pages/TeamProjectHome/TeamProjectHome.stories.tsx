import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { within, userEvent } from 'storybook/test';
import { TeamProjectHome } from './TeamProjectHome';
import { getHomeProjects, miduHistory, UNKNOWN_AUTHOR } from './projectData';
import { tasks, milestones, subtasks, activities, CURRENT_USER_ID, MOCK_NOW } from '../../mocks/db';
import avatar from './reference-avatar.png';

const previewDetails: Record<string, { description: string; steps: [string, string][] }> = {
  '인터뷰 3명': {
    description: '사용자 인터뷰 대상자 3명을 섭외하고 인터뷰를 진행합니다. 인터뷰 결과를 정리해 공유합니다.',
    steps: [
      ['인터뷰 대상 정하기', '인터뷰에 응해 줄 사용자 3명을 섭외 기준에 맞게 고릅니다.'],
      ['질문지 준비', '불편 경험과 사용 맥락을 파악할 질문을 순서대로 정리합니다.'],
      ['인터뷰 진행', '세 사람을 차례로 만나 응답을 녹음하거나 메모합니다.'],
      ['인터뷰 내용 정리', '응답에서 반복되는 불편과 요구를 항목별로 묶습니다.'],
    ],
  },
  '전시 포스터 시안 공유하기': {
    description: '전시 포스터 시안을 팀에 공유하고 피드백을 모읍니다.',
    steps: [['시안 정리', '검토할 포스터 시안을 정리합니다.'], ['공유 링크 전달', '팀원이 열 수 있는 링크를 공유합니다.']],
  },
  '인터뷰 결과 요약': {
    description: '인터뷰에서 확인한 주요 의견을 정리해 팀에 공유합니다.',
    steps: [['응답 분류', '유사한 응답을 묶습니다.'], ['핵심 의견 요약', '주요 의견을 문서로 정리합니다.']],
  },
};

const meta = {
  title: 'Pages/TeamProjectHome',
  component: TeamProjectHome,
  parameters: { layout: 'fullscreen' },
  // 시안용 카드도 상세 화면과 같은 태스크 저장소를 통해 편집해요.
  beforeEach({ args }) {
    const fixtureIds = new Set<string>();
    for (const project of args.projects ?? []) {
      const phases = milestones.filter(m => m.teamId === project.id);
      for (const card of project.tasks) {
        if (tasks.some(task => task.id === card.id) || !phases.length || !card.dueAt) continue;
        fixtureIds.add(card.id);
        const detail = previewDetails[card.title];
        tasks.push({
          id: card.id, teamId: project.id, title: card.title, status: card.status, progress: card.progress,
          milestoneId: (phases.find(m => m.name === card.milestone?.name) ?? phases[0]).id,
          dueAt: card.dueAt, assigneeId: card.assigneeId ?? CURRENT_USER_ID, siren: false, core: card.core,
          description: detail?.description, createdBy: CURRENT_USER_ID, createdAt: MOCK_NOW,
        });
        detail?.steps.forEach(([title, text], position) => subtasks.push({
          id: card.id + '-step-' + position, taskId: card.id, title, detail: text,
          position, done: card.status === 'done', createdAt: MOCK_NOW,
        }));
      }
    }
    return () => {
      for (const table of [activities, subtasks]) {
        for (let i = table.length - 1; i >= 0; i--) {
          const id = table[i].taskId;
          if (id && fixtureIds.has(id)) table.splice(i, 1);
        }
      }
      for (let i = tasks.length - 1; i >= 0; i--) {
        if (fixtureIds.has(tasks[i].id)) tasks.splice(i, 1);
      }
    };
  },
  render: function NavigableProject(args) {
    const [, updateArgs] = useArgs();
    return <TeamProjectHome {...args} onNavigate={({ projectId, tab }) => updateArgs({ projectId, tab })} />;
  },
} satisfies Meta<typeof TeamProjectHome>;

export default meta;
type Story = StoryObj<typeof meta>;

const projects = getHomeProjects();
const referenceProjects = projects.map((project) => {
  // 세 팀의 홈 시안에 공통으로 등장하는 예시 카드예요.
  return { ...project, tasks: (['todo', 'in_progress', 'in_progress', 'in_progress', 'done', 'done'] as const)
    .map((status, i) => {
      const members = project.members ?? [];
      const member = members.length ? members[i % members.length] : undefined;
      return {
        id: project.id + '-poster-' + i, title: '전시 포스터 시안 공유하기', status, core: i === 0 || i >= 3,
        dueAt: status === 'done' ? '2026-11-12T18:00:00+09:00' : '2026-11-13T18:00:00+09:00',
        assignee: member?.name ?? '', assigneeAvatarUrl: member?.avatarUrl ?? null, assigneeId: member?.id,
        progress: status === 'done' ? 100 : status === 'in_progress' ? 20 : 0, comments: 0, files: 0,
      };
    }) };
});

export const Figma: Story = { args: { projects: referenceProjects, today: '2026-11-12', profile: { name: 'NAME', avatarUrl: avatar } } };
export const Demo: Story = {};
export const Capstone: Story = { args: { ...Figma.args, projectId: projects.find(p => p.name === '캡스톤')?.id } };
export const GraduationExhibition: Story = { args: { ...Figma.args, projectId: projects.find(p => p.name === '졸준위')?.id } };
export const ListView: Story = { args: {
  ...Figma.args, initialView: 'list', projects: referenceProjects.map((project, index) => index ? project : {
    ...project, tasks: [0, 60, 20, 20, 20, 100, 20].map((progress, i) => ({
      ...project.tasks[i % project.tasks.length], id: 'interview-' + i, title: '인터뷰 결과 요약', recentReport: '3시간 전',
      milestone: { type: 'research', name: '사용자 인터뷰' },
      dueAt: '2026-11-' + (i < 3 ? '11' : i === 3 ? '14' : '17') + 'T18:00:00+09:00',
      progress, status: progress === 0 ? 'todo' : progress === 100 ? 'done' : 'in_progress',
    })),
  }),
} };
export const ProjectSetup: Story = { args: { ...Figma.args, projects: [{
  ...projects[0], id: 'setup-preview', notice: undefined, rules: [], templates: [], files: [],
  tasks: [], schedule: [],
}] } };
export const EmptyBoard: Story = { args: { projects: [{ ...projects[0], tasks: [] }] } };

export const ScheduleTimeline: Story = {
  args: {
    ...Figma.args, today: '2026-11-18',
    projects: [{ ...referenceProjects[0], schedule: [
      { id: 'ms-story-1', title: '리서치', kind: 'milestone', startAt: '2026-11-10', endAt: '2026-11-18' },
      { id: 'ms-story-2', title: '리서치', kind: 'milestone', startAt: '2026-11-19', endAt: '2026-11-25' },
      ...[[13, 13], [14, 14], [14, 15], [18, 18], [19, 19], [19, 20], [20, 21]].map(([start, end]) => ({
        title: '회의', startAt: '2026-11-' + start + 'T11:00:00+09:00', endAt: '2026-11-' + end + 'T12:00:00+09:00',
      })),
    ] }, ...referenceProjects.slice(1)],
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('tab', { name: '전체 일정' }));
  },
};

export const ScheduleCalendar: Story = {
  args: { ...Figma.args, projects: referenceProjects.map(project => ({
    ...project, schedule: [
      ...project.schedule.filter(event => event.kind === 'milestone'),
      { id: 'ev-story-1', kind: 'event', title: '캡스톤 · 시안 마감일', startAt: '2026-11-04T14:00:00+09:00', allDay: false, color: 'pink', memo: '피드백 반영본으로 올리기' },
      { title: '졸준위 · 리서치', startAt: '2026-11-12', allDay: true, color: 'orange' },
    ],
  })) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: '전체 일정' }));
    await userEvent.click(canvas.getByRole('radio', { name: '캘린더' }));
  },
};

export const History: Story = {
  args: { tab: '히스토리', today: '2026-11-18', projects: [{ ...projects[0],
    history: [...miduHistory('2026-11-18'), ...(projects[0].history ?? []).filter(activity => activity.kind === '태스크 추가')],
  }] },
};
export const HistoryMixed: Story = {
  args: {
    ...History.args,
    projects: [{ ...projects[0], history: [
      { id: 'edit', kind: '태스크 수정', author: '김민지', title: '전시 포스터 제작', detail: '마감일을 11월 20일로 수정', time: Date.parse('2026-11-18T08:55:00+09:00') },
      { id: 'status', kind: '상태 변경', author: '문가영', title: '전시용 썸네일 제작', detail: '시작 전 → 진행 중', time: Date.parse('2026-11-18T08:40:00+09:00') },
      // 로그인 없이 사이트에서 바꾼 기록 (누가 했는지 몰라요)
      { id: 'unknown', kind: '태스크 수정', author: UNKNOWN_AUTHOR, title: '전시 포스터 제작', detail: '설명 수정', time: Date.parse('2026-11-18T08:35:00+09:00') },
      { id: 'meeting', kind: '일정 추가', author: '김민지', title: '포스터 시안 리뷰 회의', time: Date.parse('2026-11-18T08:30:00+09:00') },
      { id: 'milestone', kind: '마일스톤 추가', author: '문가영', title: '전시 홍보물 최종 납품', time: Date.parse('2026-11-17T14:00:00+09:00') },
      { id: 'task', kind: '태스크 추가', author: '김민지', title: '전시 포스터 제작', time: Date.parse('2026-11-17T10:00:00+09:00') },
    ] }],
  },
};
export const HistoryEmpty: Story = { args: { tab: '히스토리', projects: [{ ...projects[0], history: [] }] } };
export const AllProjectsBoard: Story = { args: { projectId: 'all', projects } };
export const AllProjectsList: Story = { args: { ...AllProjectsBoard.args, initialView: 'list' } };

export const Library: Story = { args: { ...Figma.args, tab: '자료실' } };
export const LibraryEmpty: Story = { args: { projects: [{ ...projects[0], name: '새 프로젝트', templates: [], files: [] }], tab: '자료실' } };

export const TeamTaskManagementBoard: Story = { args: { tab: '팀 태스크 관리', projects: projects.map((project, i) => i ? project : {
  ...project, tasks: [...project.tasks, {
    ...project.tasks[0], id: 'preview-interview-three', title: '인터뷰 3명', status: 'todo', progress: 0,
  }],
}) } };
export const EditSavedTaskFromBoard: Story = {
  args: TeamTaskManagementBoard.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '인터뷰 3명 더보기' }));
    await userEvent.click(await within(document.body).findByRole('menuitem', { name: '수정하기' }));
  },
};
export const TeamTaskManagementList: Story = { args: { ...TeamTaskManagementBoard.args, initialView: 'list' } };
/** 그라운드 룰이 3개보다 많으면 홈 카드에는 3개만 보이고, 'N개 더 보기'로 전체를 팝업에서 봐요 */
export const ManyGroundRules: Story = { args: { ...Figma.args, projects: [{
  ...referenceProjects[0],
  rules: [...referenceProjects[0].rules, '회의록은 회의 끝나고 당일 공유', '결석하면 미리 단톡방에 알리기'],
}, ...referenceProjects.slice(1)] } };

/** 프로젝트 이름 옆 ⋯ > 프로젝트 설정 (Figma 팀 설정 popup 1139:30918). MIDU에서 나는 팀원이라 팀장 전용 기능은 꺼져 있어요 */
export const ProjectSettings: Story = { args: { ...Figma.args, initialSettingsOpen: true } };
/** 내가 팀장인 팀(캡스톤): 팀 이름 변경 · 팀원 ⋯(팀장 넘기기 · 내보내기) · 팀 삭제를 쓸 수 있어요 */
export const ProjectSettingsLeader: Story = { args: { ...Capstone.args, initialSettingsOpen: true } };

const ruleExamples = [
  '마감일을 못 지킬 것 같으면 마감 요청하기를 필수로 눌러요',
  '회의 전까지 안건을 공유해요',
  '태스크를 마치면 진행 상태를 업데이트해요',
  '피드백은 다음 회의 전에 확인해요',
  '변경된 일정은 팀원에게 알려요',
];
export const GroundRulesLeader: Story = {
  args: { projects: [{ ...projects.find(p => p.myRole === 'leader')!, id: 'rules-leader-preview', rules: ruleExamples }] },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '그라운드 룰 전체 보기' }));
  },
};
export const GroundRulesSelected: Story = {
  args: { projects: [{ ...GroundRulesLeader.args!.projects![0], id: 'rules-selected-preview' }] },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '그라운드 룰 전체 보기' }));
    const dialog = await within(document.body).findByRole('dialog', { name: '그라운드 룰' });
    for (const box of within(dialog).queryAllByRole('checkbox').slice(0, 2)) await userEvent.click(box);
  },
};
export const GroundRulesMember: Story = {
  args: { projects: [{ ...projects.find(p => p.myRole === 'member')!, rules: ruleExamples }] },
  play: GroundRulesLeader.play,
};
