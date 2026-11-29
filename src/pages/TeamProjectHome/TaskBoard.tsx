import { useId, useState } from 'react';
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
import { deadline, type BoardTask, type Project } from './projectData';
import styles from './TeamProjectHome.module.css';

type Props = {
  tasks: BoardTask[];
  today: string;
  projects: Project[];
  allProjects?: boolean;
  homeList?: boolean;
  initialView?: 'board' | 'list';
  onSave: (task: BoardTask) => void;
};

function TaskProgress({ task }: { task: BoardTask }) {
  return (
    <div className={styles.progressRow}>
        <progress aria-label={task.title + ' 진행률'} value={task.progress} max={100} data-done={task.status === 'done'} />
        <span>{task.progress}%</span>
      </div>
  );
}

function TaskTable({ tasks, today, projects, homeList, allProjects, onEdit }: Pick<Props, 'tasks' | 'today' | 'projects' | 'homeList' | 'allProjects'> & {
  onEdit: (task: BoardTask) => void;
}) {
  return <table className={styles.taskTable} data-milestones={homeList || allProjects} data-home-list={homeList} aria-label="프로젝트 태스크 목록">
    <thead><tr>{['남은 일수', '프로젝트', '마감', '태스크', '진행률', '상태', ''].map(label =>
      <th key={label} scope="col" aria-label={label || '작업'}>{label}</th>)}</tr></thead>
    <tbody>{tasks.map(task => {
      const project = projects.find(item => item.id === task.projectId) ?? projects[0];
      const due = deadline(task.dueAt, today);
      const [day, time] = due.date.split(' ');
      return <tr key={task.id}>
        <td><DDay days={due.days} done={homeList && task.status === 'done'} /></td>
        <td><Badge size="large" style={{ background: 'var(--accent-background-' + project.color + ')',
          color: 'var(--accent-foreground-' + project.color + ')' }}>{project.name}</Badge></td>
        <td>{day} <span className={styles.time}>{time}</span></td>
        <td><strong data-done={task.status === 'done'}>{task.title}</strong>
          <div className={styles.rowMeta}>
            {(homeList || allProjects) && task.milestone && <MilestoneChip className={styles.milestoneLabel} type={task.milestone.type} name={task.milestone.name} />}
            <span>담당자 {task.assignee || '미지정'} · 최근 보고 {task.recentReport || '없음'}</span>
            <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} /> {task.comments}</span></div></td>
        <td><TaskProgress task={task} /></td>
        <td aria-label={STATUS_LABEL[task.status]}><StatusChip status={task.status} /></td>
        <td><button className={styles.iconButton} aria-label={task.title + ' 편집'} onClick={() => onEdit(task)}><Icon name="more" /></button></td>
      </tr>;
    })}{tasks.length === 0 && <tr><td colSpan={7}>태스크가 없습니다.</td></tr>}</tbody>
  </table>;
}

function TaskCard({ task, today, onEdit }: { task: BoardTask; today: string; onEdit: () => void }) {
  const due = deadline(task.dueAt, today);
  return (
    <article className={styles.task}>
      <div className={styles.row}>
        <strong className={styles.inline}>
          {task.siren && <Icon name="siren" size={16} className={styles.siren} title="사이렌" />}
          <DDay days={due.days} />
        </strong>
        <button className={styles.iconButton} aria-label={task.title + ' 편집'} onClick={onEdit}><Icon name="more" /></button>
      </div>
      <div>
        <h4 className="typo-title">{task.title}</h4>
        <div className={styles.taskMeta}><span>마감 {due.date}</span><strong>담당자 {task.assignee}</strong></div>
      </div>
      <TaskProgress task={task} />
      <footer className={styles.taskFooter}>
        <span aria-label={'댓글 ' + task.comments + '개'}><Icon name="chat-text" size={16} />{task.comments}</span>
        <span aria-label={'첨부파일 ' + task.files + '개'}><Icon name="link" size={16} />{task.files}</span>
      </footer>
    </article>
  );
}

export function TaskEditor({ task, onSave, onClose, projects }: { projects?: Project[]; task: BoardTask; onSave: Props['onSave']; onClose: () => void }) {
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
        onSave({ ...task, projectId, id: task.id || crypto.randomUUID(), title: title.trim(), siren: important });
        onClose();
      }}>
        {projects && !task.id && <Select aria-label="프로젝트" value={projectId} onValueChange={setProjectId}>
          {projects.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
        </Select>}
        <TextInputField label="태스크 이름" indicator="required" value={title} placeholder="태스크 이름을 입력하세요"
          status={attempted && !title.trim() ? 'error' : 'default'} error="이름을 입력해 주세요."
          onChange={(event) => setTitle(event.target.value)} />
        <label className={styles.important}><input type="checkbox" checked={important} onChange={event => setImportant(event.target.checked)} />
          중요 태스크</label>
      </form>
    </Popup>
  );
}

export function TaskBoard({ tasks, today, projects, allProjects = false, homeList = false, initialView = 'board', onSave }: Props) {
  const [view, setView] = useState(initialView);
  const [editing, setEditing] = useState<BoardTask | null>(null);
  return (
    <section className={styles.board} aria-label="팀 태스크 현황">
      <header className={styles.boardHeader}>
        {!allProjects && <h2 className={styles.boardTitle}>전체 <Badge shape="pill">{tasks.length}</Badge></h2>}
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
          <Button size="small" disabled={!projects.length} icon="plus" onClick={() => setEditing({
            id: '', title: '', status: 'todo', assignee: '', dueAt: null, progress: 0, comments: 0, files: 0,
          })}>새 태스크</Button>
        </div>
      </header>
      {view === 'list' ? <TaskTable allProjects={allProjects} homeList={homeList} tasks={tasks} today={today} projects={projects} onEdit={setEditing} /> : <div className={styles.columns}>
        {TASK_STATUSES.map((status) => {
          const group = tasks.filter((task) => task.status === status);
          return (
            <section key={status} className={styles.column} aria-label={STATUS_LABEL[status]}>
              <h3 aria-label={STATUS_LABEL[status] + ' ' + group.length + '개'}>
                <StatusChip status={status} /><span>{group.length}</span>
              </h3>
              {group.map((task) => <TaskCard key={task.id} task={task} today={today} onEdit={() => setEditing(task)} />)}
              {group.length === 0 && <p className={styles.muted}>태스크가 없습니다.</p>}
            </section>
          );
        })}
      </div>}
      {editing && <TaskEditor projects={allProjects ? projects : undefined} task={editing} onClose={() => setEditing(null)} onSave={onSave} />}
    </section>
  );
}
