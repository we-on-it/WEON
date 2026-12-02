import { useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DDay } from '../../components/DDay/DDay';
import { Icon } from '../../components/Icon/Icon';
import { MilestoneChip } from '../../components/MilestoneChip/MilestoneChip';
import { Popup } from '../../components/Popup/Popup';
import { TaskCreatePopup } from '../../components/TaskCreatePopup/TaskCreatePopup';
import { getTaskDetail, type TaskDetailData } from '../../mocks/taskDetailQueries';
import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import { STATUS_LABEL, StatusChip, TASK_STATUSES } from '../../components/StatusChip/StatusChip';
import { TaskMoreMenu } from './MoreMenu';
import { formatStamp } from '../TaskDetail/format';
import { deadline, toBoardTask, type BoardTask, type Project } from './projectData';
import styles from './TeamProjectHome.module.css';
import { track } from '../../lib/analytics';

type Props = {
  tasks: BoardTask[];
  today: string;
  projects: Project[];
  allProjects?: boolean;
  management?: boolean;
  homeList?: boolean;
  initialView?: 'board' | 'list';
  /** 팀 태스크 관리에서 처음부터 이 팀원 태스크만 보기 (프로젝트 설정 > 팀원 관리에서 프로필을 누를 때) */
  initialAssigneeId?: string;
  onSave: (task: BoardTask) => void;
  onDelete: (task: BoardTask) => void;
  /** 새 태스크 버튼. 새 태스크 팝업은 TeamProjectHome이 띄워요 */
  onCreate: () => void;
};

/** 태스크 상세 주소 (팀 프로젝트에서 들어왔다고 남겨서 사이드바가 이 팀을 켜요) */
const taskHref = (id: string) => `../task/?id=${encodeURIComponent(id)}&from=team`;

/** 담당자 아바타 + 이름. 담당자가 없으면 '미지정'만 */
function TaskAssignee({ task }: { task: BoardTask }) {
  if (!task.assignee) return <>미지정</>;
  return <span className={styles.assignee}>
    <Avatar size="small" initial={task.assignee.charAt(0)} src={task.assigneeAvatarUrl ?? undefined} />
    {task.assignee}
  </span>;
}

function TaskProgress({ task }: { task: BoardTask }) {
  return (
    <div className={styles.progressRow}>
        <progress aria-label={task.title + ' 진행률'} value={task.progress} max={100} data-done={task.status === 'done'} />
        <span>{task.progress}%</span>
      </div>
  );
}

function TaskTable({ tasks, today, projects, homeList, allProjects, onEdit, onDelete }: Pick<Props, 'tasks' | 'today' | 'projects' | 'homeList' | 'allProjects' | 'onDelete'> & {
  onEdit: (task: BoardTask) => void;
}) {
  return <table className={styles.taskTable} data-milestones={homeList || allProjects} data-home-list={homeList} aria-label="프로젝트 태스크 목록">
    <thead><tr>{['남은 일수', '프로젝트', '마감', '태스크', '진행률', '상태', ''].map(label =>
      <th key={label} scope="col" aria-label={label || '작업'}>{label}</th>)}</tr></thead>
    <tbody>{tasks.map(task => {
      const project = projects.find(item => item.id === task.projectId) ?? projects[0];
      const due = deadline(task.dueAt, today);
      const [day, time] = due.date.split(' ');
      return <tr key={task.id} className={styles.taskRow}>
        <td><DDay days={due.days} done={task.status === 'done'} /></td>
        <td><Badge size="large" style={{ background: 'var(--accent-background-' + project.color + ')',
          color: 'var(--accent-foreground-' + project.color + ')' }}>{project.name}</Badge></td>
        <td>{day} <span className={styles.time}>{time}</span>
          {task.status === 'done' && task.submittedAt && <div className={styles.time}>완료 {formatStamp(task.submittedAt)}</div>}</td>
        {/* 제목 링크가 ::after로 줄 전체를 덮어서, 줄 아무 데나 눌러도 태스크 상세로 가요 */}
        <td><strong data-done={task.status === 'done'}><a className={styles.titleLink} href={taskHref(task.id)}>{task.title}</a></strong>
          <div className={styles.rowMeta}>
            {(homeList || allProjects) && task.milestone && <MilestoneChip type={task.milestone.type} name={task.milestone.name} />}
            <span className={styles.assignee}><TaskAssignee task={task} /> · 최근 보고 {task.recentReport || '없음'}</span>
            <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} /> {task.comments}</span></div></td>
        <td><TaskProgress task={task} /></td>
        <td aria-label={STATUS_LABEL[task.status]}><StatusChip status={task.status} /></td>
        <td><TaskMoreMenu title={task.title} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} /></td>
      </tr>;
    })}{tasks.length === 0 && <tr><td colSpan={7}>태스크가 없습니다.</td></tr>}</tbody>
  </table>;
}

function TaskCard({ task, today, onEdit, onDelete }: { onDelete: () => void; task: BoardTask; today: string; onEdit: () => void }) {
  const due = deadline(task.dueAt, today);
  return (
    <article className={styles.task}>
      <div className={styles.row}>
        <strong className={styles.inline}>
          {task.core && <Icon name="siren" size={16} className={styles.siren} title="핵심 태스크" />}
          <DDay days={due.days} done={task.status === 'done'} />
        </strong>
        <TaskMoreMenu title={task.title} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <div>
        {/* 제목 링크가 ::after로 카드 전체를 덮어서, 카드 아무 데나 눌러도 태스크 상세로 가요 */}
        <h4 className="typo-title">
          <a className={styles.titleLink} href={taskHref(task.id)} draggable={false}>{task.title}</a>
        </h4>
        <div className={styles.taskMeta}><span>마감 {due.date}</span>{task.status === 'done' && task.submittedAt && <span>완료 {formatStamp(task.submittedAt)}</span>}<strong><TaskAssignee task={task} /></strong></div>
      </div>
      <TaskProgress task={task} />
      <footer className={styles.taskFooter}>
        <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} />{task.comments}</span>
        <span aria-label={'첨부파일 ' + task.files + '개'}><Icon name="link" size={16} />{task.files}</span>
      </footer>
    </article>
  );
}

export function TaskBoard({ tasks, today, projects, allProjects = false, management = false, homeList = false, initialView = 'board', initialAssigneeId, onSave, onDelete, onCreate }: Props) {
  const [view, setView] = useState(initialView);
  const [deleting, setDeleting] = useState<BoardTask | null>(null);
  const [editing, setEditing] = useState<TaskDetailData | null>(null);
  const [missingTask, setMissingTask] = useState(false);
  function openEditor(card: BoardTask) {
    const detail = getTaskDetail(card.id);
    if (detail) setEditing(detail);
    else setMissingTask(true);
  }
  const [assigneeId, setAssigneeId] = useState<string | undefined>(initialAssigneeId);
  const members = projects[0]?.members ?? [];
  const selectedMember = members.find(member => member.id === assigneeId);
  // 마감 빠른 순 (지난 마감이 맨 위, 마감 없는 태스크는 맨 아래). 새로 만든 태스크도 바로 제자리로 가요
  const visible = (management && selectedMember ? tasks.filter(task => task.assigneeId === selectedMember.id) : tasks)
    .slice().sort((a, b) => a.dueAt === b.dueAt ? 0 : !a.dueAt ? 1 : !b.dueAt ? -1 : Date.parse(a.dueAt) - Date.parse(b.dueAt));
  const newTask = <Button size="small" disabled={!projects.length} icon="plus" onClick={onCreate}>새 태스크</Button>;
  return (
    <div className={management ? styles.management : undefined}>
    <section className={styles.board} aria-label="팀 태스크 현황">
      <header className={styles.boardHeader}>
        {!allProjects && <h2 className={styles.boardTitle}>{selectedMember?.name ?? '전체'} <Badge shape="pill">{visible.length}</Badge></h2>}
        {management && <div className={styles.memberFilters} role="group" aria-label="담당자 필터">
          {members.map(member => <button type="button" key={member.id} aria-label={member.name}
            title={member.name} aria-pressed={member.id === assigneeId}
            onClick={() => setAssigneeId(member.id === assigneeId ? undefined : member.id)}>
            <Avatar size="large" initial={member.name.charAt(0)} src={member.avatarUrl ?? undefined}
              state={member.id === assigneeId ? 'selected' : assigneeId ? 'dimmed' : 'default'} />
          </button>)}
        </div>}
        <div className={styles.boardActions} data-all={allProjects}>
          <SegmentedControl
            variant="icon-only"
            aria-label="태스크 보기"
            options={[
              { value: 'board', label: '칸반 보기', icon: <Icon name="kanban" fill /> },
              { value: 'list', label: '목록 보기', icon: <Icon name="list-bullet" /> },
            ]}
            value={view}
            onValueChange={setView}
          />
          {!management && newTask}
        </div>
      </header>
      {view === 'list' ? <TaskTable allProjects={allProjects} homeList={homeList || management} tasks={visible} today={today} projects={projects} onEdit={openEditor} onDelete={setDeleting} /> : <div className={styles.columns}>
        {TASK_STATUSES.map((status) => {
          const group = visible.filter((task) => task.status === status);
          return (
            <section key={status} className={styles.column} aria-label={STATUS_LABEL[status]}>
              <h3 aria-label={STATUS_LABEL[status] + ' ' + group.length + '개'}>
                <StatusChip status={status} /><span>{group.length}</span>
              </h3>
              {group.map(task => <TaskCard key={task.id} task={task} today={today} onEdit={() => openEditor(task)} onDelete={() => setDeleting(task)} />)}
              {group.length === 0 && <p className={styles.muted}>태스크가 없습니다.</p>}
            </section>
          );
        })}
      </div>}
      {deleting && <Popup open size="small" title="태스크 삭제" onClose={() => setDeleting(null)} actions={<>
        <Button variant="neutral-weak" onClick={() => setDeleting(null)}>취소</Button>
        <Button variant="critical-solid" onClick={() => { track('task_delete', { status: deleting.status }); onDelete(deleting); setDeleting(null); }}>삭제하기</Button>
      </>}>‘{deleting.title}’ 태스크를 삭제할까요?</Popup>}
      {editing && <TaskCreatePopup open task={editing.task} savedSubtasks={editing.subtasks} onClose={() => setEditing(null)}
        onSaved={task => onSave({ ...toBoardTask(task), projectId: task.teamId })} />}
      {missingTask && <Popup open size="small" title="태스크를 찾을 수 없어요" onClose={() => setMissingTask(false)}>
        태스크 목록을 새로고침해 주세요.
      </Popup>}
    </section></div>
  );
}
