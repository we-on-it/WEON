import { useId, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DDay } from '../../components/DDay/DDay';
import { Icon } from '../../components/Icon/Icon';
import { MilestoneChip } from '../../components/MilestoneChip/MilestoneChip';
import { Popup } from '../../components/Popup/Popup';
import { Select, SelectItem } from '../../components/Select/Select';
import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import { STATUS_LABEL, StatusChip, TASK_STATUSES } from '../../components/StatusChip/StatusChip';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { TaskMoreMenu } from './MoreMenu';
import { deadline, type BoardTask, type Project } from './projectData';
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
        <td><DDay days={due.days} done={homeList && task.status === 'done'} /></td>
        <td><Badge size="large" style={{ background: 'var(--accent-background-' + project.color + ')',
          color: 'var(--accent-foreground-' + project.color + ')' }}>{project.name}</Badge></td>
        <td>{day} <span className={styles.time}>{time}</span></td>
        {/* 제목 링크가 ::after로 줄 전체를 덮어서, 줄 아무 데나 눌러도 태스크 상세로 가요 */}
        <td><strong data-done={task.status === 'done'}><a className={styles.titleLink} href={taskHref(task.id)}>{task.title}</a></strong>
          <div className={styles.rowMeta}>
            {(homeList || allProjects) && task.milestone && <MilestoneChip type={task.milestone.type} name={task.milestone.name} />}
            <span>{task.assignee || '미지정'} · 최근 보고 {task.recentReport || '없음'}</span>
            <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} /> {task.comments}</span></div></td>
        <td><TaskProgress task={task} /></td>
        <td aria-label={STATUS_LABEL[task.status]}><StatusChip status={task.status} /></td>
        <td><TaskMoreMenu title={task.title} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} /></td>
      </tr>;
    })}{tasks.length === 0 && <tr><td colSpan={7}>태스크가 없습니다.</td></tr>}</tbody>
  </table>;
}

function TaskCard({ task, today, onEdit, onDelete, onDrag }: { onDelete: () => void; onDrag?: (id?: string) => void; task: BoardTask; today: string; onEdit: () => void }) {
  const due = deadline(task.dueAt, today);
  return (
    <article className={styles.task} draggable={Boolean(onDrag)} onDragStart={event => {
      if (!onDrag) return;
      event.dataTransfer.setData('text/plain', task.id);
      event.dataTransfer.effectAllowed = 'move';
      onDrag(task.id);
    }} onDragEnd={() => onDrag?.()}>
      <div className={styles.row}>
        <strong className={styles.inline}>
          {task.siren && <Icon name="siren" size={16} className={styles.siren} title="사이렌" />}
          <DDay days={due.days} />
        </strong>
        <TaskMoreMenu title={task.title} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <div>
        {/* 제목 링크가 ::after로 카드 전체를 덮어서, 카드 아무 데나 눌러도 태스크 상세로 가요 */}
        <h4 className="typo-title">
          <a className={styles.titleLink} href={taskHref(task.id)} draggable={false}>{task.title}</a>
        </h4>
        <div className={styles.taskMeta}><span>마감 {due.date}</span><strong>{task.assignee || '미지정'}</strong></div>
      </div>
      <TaskProgress task={task} />
      <footer className={styles.taskFooter}>
        <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} />{task.comments}</span>
        <span aria-label={'첨부파일 ' + task.files + '개'}><Icon name="link" size={16} />{task.files}</span>
      </footer>
    </article>
  );
}

function changeStatus(task: BoardTask, status: BoardTask['status']): BoardTask {
  if (task.status === status) return task;
  const progress = status === 'done' ? 100 : status === 'todo' || task.progress === 100 ? 0 : task.progress;
  return { ...task, status, progress };
}

export function TaskEditor({ task, onSave, onClose, projects, members }: { members?: Project['members']; projects?: Project[]; task: BoardTask; onSave: Props['onSave']; onClose: () => void }) {
  const [assigneeId, setAssigneeId] = useState(task.assigneeId ?? '');
  const [status, setStatus] = useState(task.status);
  const [title, setTitle] = useState(task.title);
  const [important, setImportant] = useState(task.siren ?? false);
  const [attempted, setAttempted] = useState(false);
  const formId = useId();
  const [projectId, setProjectId] = useState(task.projectId ?? projects?.[0]?.id);
  return (
    <Popup open onClose={onClose} title={task.id ? '태스크 편집' : '새 태스크'} actions={<>
      <Button variant="neutral-weak" onClick={onClose}>취소</Button>
      <Button type="submit" form={formId}>저장</Button>
    </>}>
      <form id={formId} onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim()) { setAttempted(true); return; }
        const assignee = members?.find(member => member.id === assigneeId);
        track('task_save', { is_new: !task.id, status, important, assigned: !!assigneeId });
        onSave({ ...changeStatus(task, status), ...(members ? { assigneeId, assignee: assignee?.name ?? '' } : {}), projectId, id: task.id || crypto.randomUUID(), title: title.trim(), siren: important });
        onClose();
      }}>
        {projects && !task.id && <Select aria-label="프로젝트" value={projectId} onValueChange={setProjectId}>
          {projects.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
        </Select>}
        <TextInputField label="태스크 이름" indicator="required" value={title} placeholder="태스크 이름을 입력하세요"
          status={attempted && !title.trim() ? 'error' : 'default'} error="이름을 입력해 주세요."
          onChange={(event) => setTitle(event.target.value)} />
        {members && <label className={styles.statusField}>담당자
          <select aria-label="담당자" value={assigneeId} onChange={event => setAssigneeId(event.target.value)}>
            <option value="">미지정</option>
            {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
          </select></label>}
        {members && <label className={styles.statusField}>상태
          <select aria-label="상태" value={status} onChange={event => setStatus(event.target.value as BoardTask['status'])}>
            {TASK_STATUSES.map(value => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}
          </select></label>}
        <label className={styles.important}><input type="checkbox" checked={important} onChange={event => setImportant(event.target.checked)} />
          중요 태스크</label>
      </form>
    </Popup>
  );
}

export function TaskBoard({ tasks, today, projects, allProjects = false, management = false, homeList = false, initialView = 'board', initialAssigneeId, onSave, onDelete, onCreate }: Props) {
  const [view, setView] = useState(initialView);
  const [deleting, setDeleting] = useState<BoardTask | null>(null);
  const [editing, setEditing] = useState<BoardTask | null>(null);
  const [assigneeId, setAssigneeId] = useState<string | undefined>(initialAssigneeId);
  const [dragging, setDragging] = useState<string>();
  const members = projects[0]?.members ?? [];
  const selectedMember = members.find(member => member.id === assigneeId);
  // 마감 빠른 순 (지난 마감이 맨 위, 마감 없는 태스크는 맨 아래). 새로 만든 태스크도 바로 제자리로 가요
  const visible = (management && selectedMember ? tasks.filter(task => task.assigneeId === selectedMember.id) : tasks)
    .slice().sort((a, b) => a.dueAt === b.dueAt ? 0 : !a.dueAt ? 1 : !b.dueAt ? -1 : Date.parse(a.dueAt) - Date.parse(b.dueAt));
  const newTask = <Button size="small" disabled={!projects.length} icon="plus" onClick={onCreate}>새 태스크</Button>;
  return (
    <div className={management ? styles.management : undefined}>
      {management && <header className={styles.managementHeading}><div><h2>팀 태스크 관리</h2>
        <p>태스크 카드를 움직여서 상태를 변경할 수 있어요</p></div>{newTask}</header>}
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
      {view === 'list' ? <TaskTable allProjects={allProjects} homeList={homeList || management} tasks={visible} today={today} projects={projects} onEdit={setEditing} onDelete={setDeleting} /> : <div className={styles.columns}>
        {TASK_STATUSES.map((status) => {
          const group = visible.filter((task) => task.status === status);
          return (
            <section key={status} className={styles.column} aria-label={STATUS_LABEL[status]}
              onDragOver={event => { if (management && dragging) event.preventDefault(); }}
              onDrop={event => {
                if (!management || !dragging) return;
                event.preventDefault();
                const task = visible.find(item => item.id === dragging);
                if (task && task.status !== status) onSave(changeStatus(task, status));
                setDragging(undefined);
              }}>
              <h3 aria-label={STATUS_LABEL[status] + ' ' + group.length + '개'}>
                <StatusChip status={status} /><span>{group.length}</span>
              </h3>
              {group.map(task => <TaskCard key={task.id} task={task} today={today} onEdit={() => setEditing(task)} onDelete={() => setDeleting(task)}
                onDrag={management ? setDragging : undefined} />)}
              {group.length === 0 && <p className={styles.muted}>태스크가 없습니다.</p>}
            </section>
          );
        })}
      </div>}
      {deleting && <Popup open size="small" title="태스크 삭제" onClose={() => setDeleting(null)} actions={<>
        <Button variant="neutral-weak" onClick={() => setDeleting(null)}>취소</Button>
        <Button variant="critical-solid" onClick={() => { track('task_delete', { status: deleting.status }); onDelete(deleting); setDeleting(null); }}>삭제하기</Button>
      </>}>‘{deleting.title}’ 태스크를 삭제할까요?</Popup>}
      {editing && <TaskEditor members={management ? members : undefined} projects={allProjects ? projects : undefined} task={editing} onClose={() => setEditing(null)} onSave={onSave} />}
    </section></div>
  );
}
