import { useEffect, useMemo, useReducer, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DDay } from '../../components/DDay/DDay';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { STATUS_LABEL, StatusChip } from '../../components/StatusChip/StatusChip';
import { StatusMenu } from '../../components/StatusMenu/StatusMenu';
import { TaskCreatePopup } from '../../components/TaskCreatePopup/TaskCreatePopup';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { track } from '../../lib/analytics';
import { getCurrentUser, NOW } from '../../mocks/queries';
import {
  addComment,
  deleteComment,
  addSubtask,
  addSubtasks,
  deleteTask,
  getTaskDetail,
  reportProgress,
  setSubtaskDone,
  setTaskCore,
  setTaskStatus,
  submitResult,
} from '../../mocks/taskDetailQueries';
import type { ID } from '../../mocks/types';
import { daysUntil } from '../MyTasks/myTasksOverview';
import { CommentPanel } from './CommentPanel';
import { formatDue, formatStamp } from './format';
import { AttachmentPanel, HistoryPanel, MilestonePanel } from './InfoPanels';
import { ReportPanel } from './ReportPanel';
import { SubmitPopup } from '../../components/SubmitPopup/SubmitPopup';
import { SubtaskPanel } from './SubtaskPanel';
import styles from './TaskDetail.module.css';

export type TaskDetailProps = {
  taskId: ID;
  /** 기준 '오늘' (D-day · 상대 시각). 기본은 가짜 DB의 NOW */
  now?: string;
  /** 처음부터 결과물 제출 팝업을 열어 둘지 (나의 태스크에서 '결과물 제출'을 눌러 들어온 경우) */
  openSubmit?: boolean;
  /** 태스크를 지운 뒤. 들어온 화면으로 돌려보내 주세요 */
  onDeleted?: () => void;
  /** 태스크를 찾지 못했을 때 '나의 태스크로 가기' */
  onNotFound?: () => void;
  /** 위의 팀 배지를 누르면 갈 팀 프로젝트 홈 주소. 없으면 배지만 보여요 */
  teamHref?: (teamId: ID) => string;
  className?: string;
};

/**
 * 태스크 상세 화면 (Figma 893:23066 '07 태스크 상세').
 * 헤더(팀 · 제목 · 설명 · 결과물 제출) · 메타(상태 · 핵심 · 마감일 · 담당자),
 * 왼쪽 세부 태스크 · 진행 상황 보고 · 진행 기록, 오른쪽 댓글 · 첨부 파일 · 마일스톤 정보.
 * 고친 내용은 가짜 DB에 바로 반영되고, Supabase로 보고 있으면 DB에도 저장돼요.
 */
export function TaskDetail({ taskId, now = NOW, openSubmit = false, onDeleted, onNotFound, teamHref, className }: TaskDetailProps) {
  // 가짜 DB를 고친 뒤 화면을 다시 읽어요
  const [version, refresh] = useReducer((v: number) => v + 1, 0);
  const data = useMemo(() => getTaskDetail(taskId), [taskId, version]);
  const [submitting, setSubmitting] = useState(openSubmit);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (data) document.title = `${data.task.title} · WEON`;
  }, [data]);

  if (!data) {
    return (
      <main className={[styles.page, styles.notFound, className].filter(Boolean).join(' ')}>
        <h1 className={styles.title}>태스크를 찾을 수 없어요</h1>
        <p className={styles.description}>삭제됐거나 주소가 잘못됐어요.</p>
        {onNotFound && <Button onClick={onNotFound}>나의 태스크로 가기</Button>}
      </main>
    );
  }

  const { task, team, milestone, assignee, subtasks } = data;
  const progress = task.subtasks ? Math.round((task.subtasks.done / task.subtasks.total) * 100) : task.progress;
  const lastReport = data.history.find((a) => a.kind === 'task_reported');

  /**
   * 체크 · 상태 · 핵심처럼 바로 보여야 하는 변경. 가짜 DB에 먼저 반영된 걸 곧바로 다시 그리고,
   * 저장에 실패하면(값은 되돌려져 있어요) 토스트로 알리고 다시 그려요
   */
  const run = async (action: () => Promise<unknown>, done?: string) => {
    const pending = action();
    refresh();
    try {
      await pending;
      if (done) setToast(done);
    } catch (error) {
      setToast(error instanceof Error ? error.message : '저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      refresh();
    }
  };

  const readyToSubmit = task.status !== 'done' && task.progress >= 100;

  return (
    <main className={[styles.page, className].filter(Boolean).join(' ')}>
      <header className={styles.header}>
        {team &&
          (teamHref ? (
            <a className={styles.teamLink} href={teamHref(team.id)}>
              <Badge size="large" type={`team-${team.accent}`}>
                {team.name}
              </Badge>
            </a>
          ) : (
            <Badge size="large" type={`team-${team.accent}`}>
              {team.name}
            </Badge>
          ))}
        <div className={styles.titleRow}>
          <div className={styles.titleText}>
            <h1 className={styles.title}>{task.title}</h1>
            {task.description && <p className={styles.description}>{task.description}</p>}
          </div>
          {/* 진행률 100%인데 아직 완료가 아니면 제출할 차례라 브랜드 색으로 눈에 띄게. 완료는 결과물 제출로만 바뀌어요 */}
          <Button
            variant={readyToSubmit ? 'brand-solid' : 'neutral-solid'}
            title={readyToSubmit ? '세부 태스크를 모두 마쳤어요. 결과물을 제출하면 완료로 바뀌어요.' : undefined}
            onClick={() => setSubmitting(true)}
          >
            {task.status === 'done' ? '결과물 다시 제출' : '결과물 제출'}
          </Button>
        </div>
        <dl className={styles.meta}>
          <div className={styles.metaItem}>
            <dt className={styles.metaLabel}>상태</dt>
            <dd className={styles.metaValue}>
              <StatusMenu
                value={task.status}
                onValueChange={(status) => run(() => setTaskStatus(task.id, status))}
                taskId={task.id}
                onSubmitted={() => {
                  setToast('결과물을 제출했어요.');
                  refresh();
                }}
                trigger={
                  <button type="button" className={styles.chipButton} aria-label={`상태 ${STATUS_LABEL[task.status]}`}>
                    <StatusChip status={task.status} chevron />
                  </button>
                }
              />
            </dd>
          </div>
          <div className={styles.metaItem}>
            <dt className={styles.metaLabel}>핵심</dt>
            <dd className={styles.metaValue}>
              <DropdownMenu
                width={240}
                trigger={
                  <button type="button" className={styles.chipButton} aria-label={`핵심 ${task.core ? '핵심 태스크' : '일반 태스크'}`}>
                    <span className={styles.coreChip} data-core={task.core || undefined}>
                      {task.core && <Icon name="siren" size={16} />}
                      {task.core ? '핵심 태스크' : '일반 태스크'}
                      <Icon name="chevron-down" size={16} />
                    </span>
                  </button>
                }
                footer="핵심 태스크는 팀원 모두에게 똑같이 보여요"
              >
                <MenuRadioGroup
                  value={task.core ? 'core' : 'normal'}
                  onValueChange={(value) => {
                    track('task_core_change', { core: value === 'core' });
                    run(() => setTaskCore(task.id, value === 'core'));
                  }}
                >
                  <MenuRadioItem value="core" label="핵심 태스크" leading={<Icon name="siren" size={16} />} />
                  <MenuRadioItem value="normal" label="일반 태스크" />
                </MenuRadioGroup>
              </DropdownMenu>
            </dd>
          </div>
          <div className={styles.metaItem}>
            <dt className={styles.metaLabel}>마감일</dt>
            <dd className={styles.metaValue}>
              <span className={styles.strong}>{formatDue(task.dueAt)}</span>
              {task.status === 'done' ? (
                task.submittedAt && <span className={styles.doneAt}>완료 {formatStamp(task.submittedAt)}</span>
              ) : (
                <DDay days={daysUntil(task.dueAt, now)} />
              )}
            </dd>
          </div>
          <div className={styles.metaItem}>
            <dt className={styles.metaLabel}>담당자</dt>
            <dd className={styles.metaValue}>
              {assignee ? (
                <>
                  <Avatar size="small" initial={assignee.name.charAt(0)} src={assignee.avatarUrl ?? undefined} />
                  {assignee.id === getCurrentUser().id ? `${assignee.name} (나)` : assignee.name}
                </>
              ) : (
                '팀원'
              )}
            </dd>
          </div>
        </dl>
      </header>

      <div className={styles.body}>
        <div className={styles.left}>
          <SubtaskPanel
            subtasks={subtasks}
            progress={progress}
            done={task.status === 'done'}
            onToggle={(s, checked) => run(() => setSubtaskDone(s.id, checked))}
            onAdd={async (title) => {
              try {
                await addSubtask(task.id, title);
                refresh();
              } catch (error) {
                setToast(error instanceof Error ? error.message : '세부 태스크를 추가하지 못했어요.');
                throw error;
              }
            }}
            aiInput={{
              title: task.title,
              team: team?.name,
              assignee: assignee?.name,
              milestone: milestone?.name,
              due: task.dueAt ? formatDue(task.dueAt) : undefined,
              core: task.core,
            }}
            onAddMany={async (items) => {
              try {
                await addSubtasks(task.id, items);
                refresh();
                setToast(`세부 태스크 ${items.length}개를 추가했어요`);
                track('subtask_ai_add', { count: items.length });
              } catch (error) {
                setToast(error instanceof Error ? error.message : '세부 태스크를 추가하지 못했어요.');
                throw error;
              }
            }}
          />
          <ReportPanel
            openSubtasks={subtasks.filter((s) => !s.done)}
            lastReportedAt={lastReport && formatStamp(lastReport.createdAt)}
            onSubmit={async (values) => {
              await reportProgress({ taskId: task.id, ...values });
              track('task_report', { subtasks: values.subtaskIds.length, link: !!values.link.trim(), memo: !!values.memo.trim() });
              setToast('진행 상황을 보고했어요.');
              refresh();
            }}
          />
          <HistoryPanel history={data.history} />
          <div className={styles.actionsRow}>
            <Button variant="neutral-weak" onClick={() => setEditing(true)}>
              태스크 수정
            </Button>
            <Button variant="critical-weak" onClick={() => setDeleting(true)}>
              태스크 삭제
            </Button>
          </div>
        </div>

        <div className={styles.right}>
          <CommentPanel
            comments={data.comments}
            taskTitle={task.title}
            now={now}
            onSend={async (body, kind) => {
              await addComment(task.id, body, kind);
              refresh();
            }}
            onDelete={async (commentId) => {
              await deleteComment(commentId);
              setToast('댓글을 삭제했어요.');
              refresh();
            }}
          />
          <AttachmentPanel attachments={data.attachments} documents={data.documents} />
          {data.teamMilestones.length > 0 && (
            <MilestonePanel milestones={data.teamMilestones} currentId={task.milestoneId} now={now} />
          )}
        </div>
      </div>

      <SubmitPopup
        open={submitting}
        onClose={() => setSubmitting(false)}
        task={task}
        team={team}
        milestone={milestone}
        documents={data.documents}
        subtasks={task.subtasks ?? { done: 0, total: 0 }}
        now={now}
        onSubmit={async (input) => {
          await submitResult(input);
          setToast('결과물을 제출했어요.');
          refresh();
        }}
      />
      {editing && (
        <TaskCreatePopup
          open
          task={task}
          savedSubtasks={subtasks}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setToast('태스크를 수정했어요.');
            refresh();
          }}
        />
      )}
      <Popup
        open={deleting}
        size="small"
        title="태스크 삭제"
        onClose={() => setDeleting(false)}
        actions={
          <>
            <Button variant="neutral-weak" onClick={() => setDeleting(false)}>
              취소
            </Button>
            <Button
              variant="critical-solid"
              onClick={async () => {
                try {
                  await deleteTask(task.id);
                  track('task_delete', { status: task.status });
                  setDeleting(false);
                  onDeleted?.();
                } catch (error) {
                  setDeleting(false);
                  setToast(error instanceof Error ? error.message : '태스크를 삭제하지 못했어요.');
                }
              }}
            >
              삭제하기
            </Button>
          </>
        }
      >
        ‘{task.title}’ 태스크를 삭제할까요? 세부 태스크와 댓글도 함께 지워져요.
      </Popup>
      <ToastBar open={toast !== null} message={toast ?? ''} onClose={() => setToast(null)} />
    </main>
  );
}

export default TaskDetail;
