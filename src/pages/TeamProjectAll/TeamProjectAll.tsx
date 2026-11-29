import { TaskBoard } from '../TeamProjectHome/TaskBoard';
import type { BoardTask, Project } from '../TeamProjectHome/projectData';
import styles from './TeamProjectAll.module.css';

type Props = {
  projects: Project[];
  tasksByProject: Record<string, BoardTask[]>;
  today: string;
  initialView?: 'board' | 'list';
  onDelete: (task: BoardTask) => void;
  onSave: (task: BoardTask) => void;
  onCreate: () => void;
};

export function TeamProjectAll({ projects, tasksByProject, today, initialView, onSave, onDelete, onCreate }: Props) {
  const tasks = projects.flatMap(project => (tasksByProject[project.id] ?? project.tasks)
    .map(task => ({ ...task, projectId: project.id })));

  return <main className={styles.main}>
    <header className={styles.header}>
      <h1 className="typo-heading1">전체</h1>
      <p className={styles.subtitle}>
        {projects.length > 0 ? `${projects.length}개의 프로젝트가 있어요.` : '참여 중인 프로젝트가 없어요.'}
      </p>
    </header>
    <TaskBoard tasks={tasks} projects={projects} allProjects today={today} initialView={initialView} onSave={onSave} onDelete={onDelete} onCreate={onCreate} />
  </main>;
}
