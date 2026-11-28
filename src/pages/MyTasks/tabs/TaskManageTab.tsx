import { useMemo, useState, type ReactNode } from 'react';
import { formatDDay } from '../../../components/DDay/DDay';
import { DropdownMenu, MenuItem, MenuRadioGroup, MenuRadioItem } from '../../../components/Dropdown/Dropdown';
import { FilterButton } from '../../../components/FilterButton/FilterButton';
import { MilestoneChip, MILESTONE_TYPE_LABEL } from '../../../components/MilestoneChip/MilestoneChip';
import { PriorityMenu, PRIORITY_LABEL } from '../../../components/PriorityMenu/PriorityMenu';
import { STATUS_LABEL, StatusMenu, TASK_STATUSES, TempStatusChip } from '../../../components/StatusMenu/StatusMenu';
import { getMilestone, getMyMilestones, getMyTasks, getMyTeams } from '../../../mocks/queries';
import type { ID, Milestone, Task, TaskStatus } from '../../../mocks/types';
import attachmentIcon from '../assets/attachment.svg';
import commentIcon from '../assets/comment.svg';
import moreIcon from '../assets/more.svg';
import priorityHigh from '../assets/priority-high.svg';
import priorityHighest from '../assets/priority-highest.svg';
import priorityLow from '../assets/priority-low.svg';
import priorityMedium from '../assets/priority-medium.svg';
import searchIcon from '../assets/search.svg';
import viewBoardActive from '../assets/view-board-active.svg';
import viewBoard from '../assets/view-board.svg';
import viewListActive from '../assets/view-list-active.svg';
import viewList from '../assets/view-list.svg';
import {
  autoPriority,
  daysUntil,
  formatMonthDay,
  formatTime,
  formatUpdatedAgo,
  priorityRank,
  taskProgress,
  type Priority,
} from '../myTasksOverview';
import { TeamBadge } from '../TeamBadge';
import styles from './TaskManageTab.module.css';

/* Figma Priority 아이콘(16). 색이 아이콘에 들어 있어요 */
const PRIORITY_ICON: Record<Priority, string> = {
  highest: priorityHighest,
  high: priorityHigh,
  medium: priorityMedium,
  low: priorityLow,
};

function PriorityIcon({ level }: { level: Priority }) {
  return <img src={PRIORITY_ICON[level]} width={16} height={16} alt="" className={styles.icon} />;
}

export type TaskView = 'list' | 'board';
type SortKey = 'due' | 'priority' | 'updated';

const SORT_LABEL: Record<SortKey, string> = {
  due: '마감 임박순',
  priority: '우선순위순',
  updated: '최근 업데이트순',
};

/** 보드 완료 열에 처음 보여줄 카드 수 */
const DONE_PREVIEW_LIMIT = 3;

/** 화면에 그릴 태스크 한 줄 (상태·우선순위는 화면에서 바꾼 값이 반영돼요) */
type Row = Task & {
  days: number | null;
  priority: Priority;
  milestone: Milestone | undefined;
  percent: number;
};

const ALL = 'all';
const PERSONAL = 'personal';

export type TaskManageTabProps = {
  /** 처음 보여줄 보기 (기본 list) */
  defaultView?: TaskView;
  /** 태스크 제목·카드를 눌렀을 때 */
  onTaskSelect?: (taskId: ID) => void;
  /** 상태를 ‘완료’로 바꾸려 할 때. 완료는 결과물을 제출해야 바뀌어서 제출 화면으로 보내 주세요 */
  onRequestSubmit?: (taskId: ID) => void;
};

/**
 * 나의 태스크 > 태스크 관리 탭. 목록(Figma 454:18124) · 보드(Figma 454:18189) 두 가지 보기.
 * 검색 · 프로젝트 · 상태 · 마일스톤으로 거르고, 목록은 정렬도 바꿀 수 있어요.
 * 우선순위·상태 변경은 아직 화면 안에서만 반영돼요 (가짜 DB는 그대로).
 */
export function TaskManageTab({ defaultView = 'list', onTaskSelect, onRequestSubmit }: TaskManageTabProps) {
  const [view, setView] = useState<TaskView>(defaultView);
  const [query, setQuery] = useState('');
  const [project, setProject] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [milestoneId, setMilestoneId] = useState<string>(ALL);
  const [sort, setSort] = useState<SortKey>('due');
  const [statusOverride, setStatusOverride] = useState<Record<ID, TaskStatus>>({});
  const [priorityOverride, setPriorityOverride] = useState<Record<ID, Priority>>({});

  const teams = useMemo(() => getMyTeams(), []);
  const milestones = useMemo(() => getMyMilestones(), []);
  const milestoneOptions = milestones.filter((m) => project === ALL || m.teamId === project);

  const rows = useMemo<Row[]>(() => {
    const keyword = query.trim().toLowerCase();
    return getMyTasks()
      .map((t) => {
        const milestone = t.milestoneId ? getMilestone(t.milestoneId) : undefined;
        return {
          ...t,
          status: statusOverride[t.id] ?? t.status,
          days: t.dueAt ? daysUntil(t.dueAt) : null,
          priority: priorityOverride[t.id] ?? autoPriority(t, milestone),
          milestone,
          percent: taskProgress(t),
        };
      })
      .filter((t) => !keyword || t.title.toLowerCase().includes(keyword))
      .filter((t) => project === ALL || (project === PERSONAL ? t.teamId === null : t.teamId === project))
      .filter((t) => status === ALL || t.status === status)
      .filter((t) => milestoneId === ALL || t.milestoneId === milestoneId);
  }, [query, project, status, milestoneId, statusOverride, priorityOverride]);

  const selectProject = (value: string) => {
    setProject(value);
    // 다른 프로젝트의 마일스톤이 골라져 있으면 풀어요
    if (value !== ALL && milestones.find((m) => m.id === milestoneId)?.teamId !== value) setMilestoneId(ALL);
  };

  const actions: RowActions = {
    onTaskSelect,
    onPriorityChange: (id, p) => setPriorityOverride((prev) => ({ ...prev, [id]: p })),
    onStatusChange: (id, s) => setStatusOverride((prev) => ({ ...prev, [id]: s })),
    onRequestSubmit: (id) => onRequestSubmit?.(id),
  };

  const projectLabel =
    project === ALL ? '프로젝트 전체' : project === PERSONAL ? '개인' : (teams.find((t) => t.id === project)?.name ?? '프로젝트 전체');
  const milestoneLabel = milestones.find((m) => m.id === milestoneId)?.name ?? '마일스톤 전체';

  return (
    <section className={styles.panel} aria-label="태스크 관리">
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <img src={searchIcon} width={20} height={20} alt="" className={styles.icon} />
          <input
            type="search"
            className={styles.searchInput}
            placeholder="태스크·결과물 검색"
            aria-label="태스크·결과물 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>

        <DropdownMenu trigger={<FilterButton applied={project !== ALL}>{projectLabel}</FilterButton>} width={200}>
          <MenuRadioGroup value={project} onValueChange={selectProject}>
            <MenuRadioItem value={ALL} label="프로젝트 전체" />
            {teams.map((t) => (
              <MenuRadioItem key={t.id} value={t.id} label={t.name} />
            ))}
            <MenuRadioItem value={PERSONAL} label="개인" />
          </MenuRadioGroup>
        </DropdownMenu>

        <DropdownMenu
          trigger={<FilterButton applied={status !== ALL}>{status === ALL ? '상태 전체' : STATUS_LABEL[status as TaskStatus]}</FilterButton>}
          width={200}
        >
          <MenuRadioGroup value={status} onValueChange={setStatus}>
            <MenuRadioItem value={ALL} label="상태 전체" />
            {TASK_STATUSES.map((s) => (
              <MenuRadioItem key={s} value={s} label={STATUS_LABEL[s]} />
            ))}
          </MenuRadioGroup>
        </DropdownMenu>

        <DropdownMenu trigger={<FilterButton applied={milestoneId !== ALL}>{milestoneLabel}</FilterButton>} width={280}>
          <MenuRadioGroup value={milestoneId} onValueChange={setMilestoneId}>
            <MenuRadioItem value={ALL} label="마일스톤 전체" />
            {milestoneOptions.map((m) => (
              <MenuRadioItem
                key={m.id}
                value={m.id}
                label={m.name}
                description={MILESTONE_TYPE_LABEL[m.type]}
                meta={teams.find((t) => t.id === m.teamId)?.name}
              />
            ))}
          </MenuRadioGroup>
        </DropdownMenu>

        <div className={styles.spacer} />

        {/* 시안: 정렬은 목록 보기에만 있어요. 보드는 열 안에서 마감 임박순 */}
        {view === 'list' && (
          <DropdownMenu trigger={<FilterButton>{SORT_LABEL[sort]}</FilterButton>} align="end" width={200}>
            <MenuRadioGroup value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                <MenuRadioItem key={k} value={k} label={SORT_LABEL[k]} />
              ))}
            </MenuRadioGroup>
          </DropdownMenu>
        )}

        <div className={styles.viewToggle} role="radiogroup" aria-label="보기 방식">
          <ViewToggleButton selected={view === 'list'} icon={view === 'list' ? viewListActive : viewList} onClick={() => setView('list')}>
            목록
          </ViewToggleButton>
          <ViewToggleButton selected={view === 'board'} icon={view === 'board' ? viewBoardActive : viewBoard} onClick={() => setView('board')}>
            보드
          </ViewToggleButton>
        </div>
      </div>

      {view === 'list' ? <TaskTable rows={sortRows(rows, sort)} actions={actions} /> : <TaskBoard rows={sortRows(rows, 'due')} actions={actions} />}
    </section>
  );
}

function ViewToggleButton({ selected, icon, onClick, children }: { selected: boolean; icon: string; onClick: () => void; children: string }) {
  return (
    <button type="button" role="radio" aria-checked={selected} className={styles.viewButton} onClick={onClick}>
      <img src={icon} width={20} height={20} alt="" className={styles.icon} />
      {children}
    </button>
  );
}

/** 완료는 늘 아래로. 나머지는 고른 기준으로 (같으면 마감 순) */
function sortRows(rows: Row[], sort: SortKey): Row[] {
  const due = (r: Row) => (r.dueAt ? Date.parse(r.dueAt) : Infinity);
  const byKey: Record<SortKey, (a: Row, b: Row) => number> = {
    due: (a, b) => due(a) - due(b),
    priority: (a, b) => priorityRank(a.priority) - priorityRank(b.priority) || due(a) - due(b),
    updated: (a, b) => (b.updatedAt ? Date.parse(b.updatedAt) : 0) - (a.updatedAt ? Date.parse(a.updatedAt) : 0),
  };
  return [...rows].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || byKey[sort](a, b));
}

/* ── 줄·카드 공통 조각 ──────────────────────────────────── */

type RowActions = {
  onTaskSelect?: (taskId: ID) => void;
  onPriorityChange: (taskId: ID, priority: Priority) => void;
  onStatusChange: (taskId: ID, status: TaskStatus) => void;
  onRequestSubmit: (taskId: ID) => void;
};

/** 제목. 누를 수 있으면 버튼이고, ::after가 줄·카드 전체를 덮어 어디를 눌러도 열려요 */
function Title({ row, actions, className }: { row: Row; actions: RowActions; className: string }) {
  if (!actions.onTaskSelect) return <span className={className}>{row.title}</span>;
  return (
    <button type="button" className={[className, styles.titleButton].join(' ')} onClick={() => actions.onTaskSelect?.(row.id)}>
      {row.title}
    </button>
  );
}

function PriorityTrigger({ row, actions }: { row: Row; actions: RowActions }) {
  return (
    <PriorityMenu
      value={row.priority}
      onValueChange={(p) => actions.onPriorityChange(row.id, p)}
      renderIcon={(level) => <PriorityIcon level={level} />}
      trigger={
        <button type="button" className={styles.iconButton} aria-label={`우선순위 ${PRIORITY_LABEL[row.priority]}`}>
          <PriorityIcon level={row.priority} />
        </button>
      }
    />
  );
}

function StatusTrigger({ row, actions }: { row: Row; actions: RowActions }) {
  return (
    <StatusMenu
      value={row.status}
      onValueChange={(s) => actions.onStatusChange(row.id, s)}
      onRequestDone={() => actions.onRequestSubmit(row.id)}
      trigger={
        <button type="button" className={styles.chipButton} aria-label={`상태 ${STATUS_LABEL[row.status]}`}>
          <TempStatusChip status={row.status} />
        </button>
      }
    />
  );
}

function Progress({ row, label }: { row: Row; label: ReactNode }) {
  return (
    <>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label={`${row.title} 진행률`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={row.percent}
        data-done={row.status === 'done' || undefined}
      >
        <div className={styles.progressFill} style={{ width: `${row.percent}%` }} />
      </div>
      <span className={styles.progressValue}>{label}</span>
    </>
  );
}

function Count({ icon, label, value }: { icon: string; label: string; value: number | undefined }) {
  return (
    <span className={styles.count} aria-label={`${label} ${value ?? 0}개`}>
      <img src={icon} width={14} height={14} alt="" className={styles.icon} />
      {value ?? 0}
    </span>
  );
}

const DDayText = ({ row, className }: { row: Row; className: string }) => (
  <span className={className} data-overdue={(row.status !== 'done' && row.days !== null && row.days < 0) || undefined}>
    {formatDDay(row.days)}
  </span>
);

/* ── 목록 보기 (Figma 454:18164) ────────────────────────── */

function TaskTable({ rows, actions }: { rows: Row[]; actions: RowActions }) {
  if (rows.length === 0) return <p className={styles.empty}>조건에 맞는 태스크가 없어요.</p>;
  return (
    <div className={styles.table} role="table" aria-label="태스크 목록">
      <div className={[styles.tableRow, styles.tableHead].join(' ')} role="row">
        <span role="columnheader" className={styles.colPriority}>우선순위</span>
        <span role="columnheader" className={styles.colDDay}>남은 일수</span>
        <span role="columnheader" className={styles.colProject}>프로젝트</span>
        <span role="columnheader" className={styles.colTitle}>태스크</span>
        <span role="columnheader" className={styles.colDue}>마감</span>
        <span role="columnheader" className={styles.colProgress}>진행도 (세부 태스크)</span>
        <span role="columnheader" className={styles.colStatus}>상태</span>
        <span role="columnheader" className={styles.colMore} aria-label="더보기" />
      </div>
      {rows.map((row) => {
        const updated = formatUpdatedAgo(row.updatedAt);
        return (
          <div key={row.id} className={[styles.tableRow, styles.taskRow].join(' ')} role="row" data-clickable={!!actions.onTaskSelect || undefined}>
            <span role="cell" className={styles.colPriority}>
              <PriorityTrigger row={row} actions={actions} />
            </span>
            <span role="cell" className={styles.colDDay}>
              <DDayText row={row} className={styles.dDay} />
            </span>
            <span role="cell" className={styles.colProject}>
              <TeamBadge teamId={row.teamId} />
            </span>
            <span role="cell" className={[styles.colTitle, styles.titleCell].join(' ')}>
              <Title row={row} actions={actions} className={styles.rowTitle} />
              <span className={styles.meta}>
                {row.milestone && <MilestoneChip type={row.milestone.type} name={row.milestone.name} />}
                <span>{updated ? `최근 업데이트 ${updated}` : '업데이트 없음'}</span>
                <Count icon={commentIcon} label="댓글" value={row.commentCount} />
              </span>
            </span>
            <span role="cell" className={[styles.colDue, styles.due].join(' ')}>
              {row.dueAt ? (
                <>
                  <span>{formatMonthDay(row.dueAt)}</span>
                  <span className={styles.dueTime}>{formatTime(row.dueAt)}</span>
                </>
              ) : (
                <span className={styles.dueTime}>마감 미정</span>
              )}
            </span>
            <span role="cell" className={[styles.colProgress, styles.progressRow].join(' ')}>
              <Progress row={row} label={`${row.percent}%`} />
            </span>
            <span role="cell" className={styles.colStatus}>
              <StatusTrigger row={row} actions={actions} />
            </span>
            <span role="cell" className={styles.colMore}>
              <MoreMenu row={row} actions={actions} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

function MoreMenu({ row, actions }: { row: Row; actions: RowActions }) {
  return (
    <DropdownMenu
      align="end"
      width={200}
      trigger={
        <button type="button" className={styles.iconButton} aria-label={`${row.title} 더보기`}>
          <img src={moreIcon} width={24} height={24} alt="" className={styles.icon} />
        </button>
      }
    >
      {actions.onTaskSelect && <MenuItem label="태스크 열기" onSelect={() => actions.onTaskSelect?.(row.id)} />}
      {row.status !== 'done' && <MenuItem label="결과물 제출" onSelect={() => actions.onRequestSubmit(row.id)} />}
    </DropdownMenu>
  );
}

/* ── 보드 보기 (Figma 454:18229) ────────────────────────── */

function TaskBoard({ rows, actions }: { rows: Row[]; actions: RowActions }) {
  const [showAllDone, setShowAllDone] = useState(false);
  return (
    <div className={styles.board}>
      {TASK_STATUSES.map((s) => {
        const all = rows.filter((r) => r.status === s);
        const limited = s === 'done' && !showAllDone && all.length > DONE_PREVIEW_LIMIT;
        const cards = limited ? all.slice(0, DONE_PREVIEW_LIMIT) : all;
        return (
          <section key={s} className={styles.column} aria-label={`${STATUS_LABEL[s]} ${all.length}개`}>
            <h3 className={styles.columnHead}>
              <TempStatusChip status={s} />
              <span className={styles.columnCount}>{all.length}</span>
            </h3>
            {cards.map((row) => (
              <KanbanCard key={row.id} row={row} actions={actions} />
            ))}
            {all.length === 0 && <p className={styles.columnEmpty}>태스크가 없어요</p>}
            {limited && (
              <button type="button" className={styles.moreDone} onClick={() => setShowAllDone(true)}>
                완료 전체 보기 ({all.length}) →
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Figma KanbanCard v2 (461:11455) */
function KanbanCard({ row, actions }: { row: Row; actions: RowActions }) {
  const updated = formatUpdatedAgo(row.updatedAt);
  const done = row.status === 'done';
  const dateLine = done && row.submittedAt
    ? `제출 ${formatMonthDay(row.submittedAt)} ${formatTime(row.submittedAt)}`
    : row.dueAt
      ? `마감 ${formatMonthDay(row.dueAt)} ${formatTime(row.dueAt)}`
      : '마감 미정';
  const subtasks = row.subtasks && row.subtasks.total > 0 ? ` · ${row.subtasks.done}/${row.subtasks.total}` : '';

  return (
    <article className={styles.card} data-clickable={!!actions.onTaskSelect || undefined}>
      <div className={styles.cardTop}>
        <span className={styles.cardPriority}>
          <PriorityTrigger row={row} actions={actions} />
          <DDayText row={row} className={styles.cardDDay} />
        </span>
        <TeamBadge teamId={row.teamId} />
      </div>
      <Title row={row} actions={actions} className={styles.cardTitle} />
      {row.milestone && <MilestoneChip type={row.milestone.type} name={row.milestone.name} />}
      <span className={styles.cardDate}>{dateLine}</span>
      <div className={styles.progressRow}>
        <Progress row={row} label={`${row.percent}%${subtasks}`} />
      </div>
      <div className={styles.cardFooter}>
        <Count icon={commentIcon} label="댓글" value={row.commentCount} />
        <Count icon={attachmentIcon} label="첨부 파일" value={row.fileCount} />
        <span className={styles.spacer} />
        <span className={styles.cardUpdated}>{updated ? `${updated} 업데이트` : '업데이트 없음'}</span>
      </div>
    </article>
  );
}

export default TaskManageTab;
