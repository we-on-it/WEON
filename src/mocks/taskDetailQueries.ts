// ⚠️ 디미버스 시연용 더미 데이터를 읽고 고치는 함수입니다. 백엔드 연결 후 API 호출로 바꿉니다.
// 태스크 상세 화면(Figma 893:23066) · 결과물 제출 팝업(Figma 454:20384)에서 쓰는 조회 · 변경.
// 가짜 DB 배열을 바로 고치고, Supabase에서 받아온 데이터로 보고 있으면 DB에도 저장해요 (queries.ts의 createTask와 같은 방식).
// 진행률 · 활동 기록 문구는 DB 함수(migrations/20261201000001)와 똑같이 계산해요.
import {
  activities,
  CURRENT_USER_ID,
  milestones,
  NOW,
  subtasks,
  taskAttachments,
  taskComments,
  tasks,
  teamDocuments,
} from './db';
import {
  isLoadedFromSupabase,
  removeComment,
  saveComment,
  saveReport,
  saveSubmission,
  saveSubtaskChanges,
  saveTaskDelete,
  saveTaskPatch,
} from './loadFromSupabase';
import { getMilestone, getTeam, getTeamMembers, getUser } from './queries';
import type {
  Activity,
  AiUseLevel,
  CommentKind,
  ID,
  Milestone,
  Subtask,
  Task,
  TaskAttachment,
  TaskComment,
  TaskStatus,
  Team,
  TeamDocument,
  User,
} from './types';

const STATUS_LABEL: Record<TaskStatus, string> = { todo: '시작 전', in_progress: '진행 중', done: '완료' };

export const AI_USE_LABEL: Record<AiUseLevel, string> = {
  none: '사용 안 함',
  idea: '아이디어 참고',
  draft: '초안 생성 후 수정',
  mostly: '대부분 AI 생성',
};

/** 지금 시각(KST 문자열). Storybook(로컬 더미)은 가짜 '오늘'(NOW)을 써요 */
const stamp = (): string =>
  isLoadedFromSupabase()
    ? new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 19) + '+09:00'
    : NOW;

const findTask = (taskId: ID): Task => {
  const task = tasks.find((k) => k.id === taskId);
  if (!task) throw new Error('태스크를 찾지 못했어요.');
  return task;
};

export type TaskDetailData = {
  task: Task;
  team: Team | undefined;
  milestone: Milestone | undefined;
  /** 같은 팀 마일스톤 전체 (시작 순) */
  teamMilestones: Milestone[];
  assignee: User | undefined;
  members: User[];
  /** 위에서부터 순서대로 */
  subtasks: Subtask[];
  /** 최신 순 */
  comments: TaskComment[];
  /** 최신 순 */
  attachments: TaskAttachment[];
  /** 진행 기록. 최신 순 */
  history: Activity[];
  /** 같은 팀 자료실 문서. 최근 수정 순 (결과물 제출 · 첨부 문서 열기) */
  documents: TeamDocument[];
};

/** 태스크 상세에 필요한 것 한 번에. 없는 태스크면 undefined */
export function getTaskDetail(taskId: ID): TaskDetailData | undefined {
  const task = tasks.find((k) => k.id === taskId);
  if (!task) return undefined;
  // 최신 순. 같은 시각이면 나중에 넣은 줄이 위로 (가짜 DB는 한 화면에서 같은 '지금'을 쓰기도 해요)
  const newest = <T extends { createdAt: string }>(list: T[]) =>
    list
      .map((item, index) => ({ item, index }))
      .sort((a, b) => Date.parse(b.item.createdAt) - Date.parse(a.item.createdAt) || b.index - a.index)
      .map(({ item }) => item);
  return {
    task: { ...task },
    team: getTeam(task.teamId),
    milestone: getMilestone(task.milestoneId),
    teamMilestones: milestones
      .filter((m) => m.teamId === task.teamId)
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt)),
    assignee: getUser(task.assigneeId),
    members: getTeamMembers(task.teamId),
    subtasks: getSubtasks(taskId),
    comments: newest(taskComments.filter((c) => c.taskId === taskId)),
    attachments: newest(taskAttachments.filter((f) => f.taskId === taskId)),
    history: newest(activities.filter((a) => a.taskId === taskId)),
    documents: teamDocuments
      .filter((d) => d.teamId === task.teamId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
  };
}

/** 세부 태스크 (위에서부터 순서대로) */
export const getSubtasks = (taskId: ID): Subtask[] =>
  subtasks.filter((s) => s.taskId === taskId).sort((a, b) => a.position - b.position);

/** 세부 태스크로 진행률 · 개수를 다시 셈 (DB refresh_task_progress와 같음) */
function refreshProgress(task: Task) {
  const list = getSubtasks(task.id);
  const done = list.filter((s) => s.done).length;
  task.subtasks = list.length > 0 ? { done, total: list.length } : undefined;
  if (task.status === 'done') task.progress = 100;
  else if (list.length > 0) task.progress = Math.round((done / list.length) * 100);
  task.updatedAt = stamp();
}

function logActivity(task: Task, kind: Activity['kind'], detail: string | null, progress: number | null = null) {
  activities.push({
    id: crypto.randomUUID(),
    teamId: task.teamId,
    actorId: CURRENT_USER_ID,
    taskId: kind === 'task_deleted' ? null : task.id,
    kind,
    title: task.title,
    detail,
    progress,
    createdAt: stamp(),
  });
}

/** 'https://www.figma.com/file/abc' → 'figma.com/file/abc' (길면 28자에서 자르고 …). DB short_link와 같음 */
export const shortLink = (url: string): string => {
  const s = url.replace(/^https?:\/\/(www\.)?/i, '');
  return s.length > 28 ? `${s.slice(0, 28)}…` : s;
};

export const isHttpUrl = (url: string): boolean => /^https?:\/\/\S+$/i.test(url.trim());

/**
 * 고친 걸 가짜 DB에 먼저 반영하고 저장해요. 저장에 실패하면 되돌리고 에러를 그대로 던져요.
 * (체크 · 상태처럼 바로 보여야 하는 것에 써요)
 */
async function optimistic(apply: () => () => void, save: () => Promise<unknown>) {
  const undo = apply();
  try {
    await save();
  } catch (error) {
    undo();
    throw error;
  }
}

/** 상태 바꾸기 (시작 전 ↔ 진행 중). 완료는 결과물 제출로만 바뀌어요 */
export async function setTaskStatus(taskId: ID, status: Exclude<TaskStatus, 'done'>): Promise<void> {
  const task = findTask(taskId);
  if (task.status === status) return;
  const before = { status: task.status, progress: task.progress };
  await optimistic(
    () => {
      task.status = status;
      if (before.status === 'done') refreshProgress(task);
      task.updatedAt = stamp();
      logActivity(task, 'task_status_changed', `${STATUS_LABEL[before.status]} → ${STATUS_LABEL[status]}`);
      return () => {
        Object.assign(task, before);
        activities.pop();
      };
    },
    () => saveTaskPatch(taskId, { status, progress: task.progress }),
  );
}

/** 프로젝트 핵심 태스크 켜고 끄기 (팀 공통) */
export async function setTaskCore(taskId: ID, core: boolean): Promise<void> {
  const task = findTask(taskId);
  if (!!task.core === core) return;
  await optimistic(
    () => {
      task.core = core;
      logActivity(task, 'task_updated', core ? '핵심 태스크로 지정' : '핵심 태스크에서 해제');
      return () => {
        task.core = !core;
        activities.pop();
      };
    },
    () => saveTaskPatch(taskId, { core }),
  );
}

/** 세부 태스크 체크 · 체크 해제. 시작 전 태스크에서 하나를 체크하면 진행 중으로 바뀌어요 (진행 보고와 같은 규칙) */
export async function setSubtaskDone(subtaskId: ID, done: boolean): Promise<void> {
  const subtask = subtasks.find((s) => s.id === subtaskId);
  if (!subtask || subtask.done === done) return;
  const task = findTask(subtask.taskId);
  const before = { progress: task.progress, subtasks: task.subtasks, status: task.status };
  const start = done && task.status === 'todo';
  await optimistic(
    () => {
      subtask.done = done;
      refreshProgress(task);
      if (start) {
        task.status = 'in_progress';
        logActivity(task, 'task_status_changed', `${STATUS_LABEL.todo} → ${STATUS_LABEL.in_progress}`);
      }
      return () => {
        subtask.done = !done;
        Object.assign(task, before);
        if (start) activities.pop();
      };
    },
    async () => {
      await saveSubtaskChanges({ updated: [subtask] });
      if (start) await saveTaskPatch(task.id, { status: 'in_progress', progress: task.progress });
    },
  );
}

/** 세부 태스크 맨 아래에 추가 */
export async function addSubtask(taskId: ID, title: string): Promise<Subtask> {
  const [subtask] = await addSubtasks(taskId, [{ title }]);
  return subtask;
}

/** 세부 태스크 여러 개를 맨 아래에 한 번에 추가 (AI 추천). 한 번에 저장해서 중간에 일부만 들어가지 않아요 */
export async function addSubtasks(taskId: ID, items: { title: string; detail?: string | null }[]): Promise<Subtask[]> {
  const task = findTask(taskId);
  const list = getSubtasks(taskId);
  let position = list.length ? list[list.length - 1].position + 1 : 0;
  const added: Subtask[] = items.map((item) => ({
    id: crypto.randomUUID(),
    taskId,
    title: item.title.trim(),
    detail: item.detail?.trim() || null,
    position: position++,
    done: false,
    createdAt: stamp(),
  }));
  await saveSubtaskChanges({ added });
  subtasks.push(...added);
  refreshProgress(task);
  return added;
}

/** 댓글 달기. 수정 요청이면 담당자에게 수정 요청 알림이 가요 (DB 트리거) */
export async function addComment(taskId: ID, body: string, kind: CommentKind): Promise<TaskComment> {
  const task = findTask(taskId);
  const comment: TaskComment = {
    id: crypto.randomUUID(),
    taskId,
    authorId: CURRENT_USER_ID,
    kind,
    body: body.trim(),
    createdAt: stamp(),
  };
  await saveComment(comment);
  taskComments.push(comment);
  task.commentCount = (task.commentCount ?? 0) + 1;
  task.updatedAt = comment.createdAt;
  return comment;
}

/** 내가 쓴 댓글 지우기 */
export async function deleteComment(commentId: ID): Promise<void> {
  const index = taskComments.findIndex((c) => c.id === commentId);
  if (index < 0) return;
  const comment = taskComments[index];
  if (comment.authorId !== CURRENT_USER_ID) throw new Error('내가 쓴 댓글만 삭제할 수 있어요.');
  await removeComment(commentId);
  taskComments.splice(taskComments.indexOf(comment), 1);
  const task = findTask(comment.taskId);
  task.commentCount = Math.max((task.commentCount ?? 1) - 1, 0);
}

export type ReportInput = {
  taskId: ID;
  /** 이번에 완료한 세부 태스크 */
  subtaskIds: ID[];
  link: string;
  memo: string;
};

/**
 * 진행 상황 보고. 체크한 세부 태스크를 완료하고, 링크는 첨부에 넣고, 진행 기록 · 히스토리에 남겨요.
 * 시작 전 태스크면 진행 중으로 바뀌어요. 보고 직후 진행률을 돌려줘요.
 */
export async function reportProgress(input: ReportInput): Promise<number> {
  const task = findTask(input.taskId);
  const link = input.link.trim() || null;
  const memo = input.memo.trim() || null;
  if (input.subtaskIds.length === 0 && !link && !memo) throw new Error('완료한 세부 태스크, 링크, 메모 중 하나는 적어 주세요.');
  if (link && !isHttpUrl(link)) throw new Error('링크는 http:// 또는 https://로 시작해야 해요.');

  await saveReport({ taskId: task.id, subtaskIds: input.subtaskIds, link, memo });

  const completed = getSubtasks(task.id).filter((s) => input.subtaskIds.includes(s.id) && !s.done);
  for (const s of completed) s.done = true;
  if (task.status === 'todo') task.status = 'in_progress';
  refreshProgress(task);
  const now = stamp();
  if (link) {
    taskAttachments.push({ id: crypto.randomUUID(), taskId: task.id, addedBy: CURRENT_USER_ID, source: 'report', url: link, documentId: null, label: null, createdAt: now });
    task.fileCount = (task.fileCount ?? 0) + 1;
  }
  const parts = [
    completed.length > 0 && `${completed.map((s) => `‘${s.title}’`).join(' · ')} 완료`,
    link && `중간 결과물 링크 추가 ${shortLink(link)}`,
    memo,
  ].filter(Boolean);
  logActivity(task, 'task_reported', parts.join(' · '), task.progress);
  return task.progress;
}

/** 결과물: 외부 링크 또는 같은 팀 자료실 문서 */
export type SubmissionResult = { kind: 'link'; url: string } | { kind: 'document'; documentId: ID };

export type SubmissionInput = {
  taskId: ID;
  result: SubmissionResult;
  summary: string;
  aiUse: AiUseLevel;
  aiTools: string;
  sources: { url: string; ok: boolean }[];
};

/** 결과물 제출. 남은 세부 태스크를 함께 완료하고 태스크를 '완료'로 바꿔요 */
export async function submitResult(input: SubmissionInput): Promise<void> {
  const task = findTask(input.taskId);
  const url = input.result.kind === 'link' ? input.result.url.trim() : null;
  const doc = input.result.kind === 'document' ? input.result.documentId : null;
  const document = doc ? teamDocuments.find((d) => d.id === doc && d.teamId === task.teamId) : undefined;
  if (url !== null && !isHttpUrl(url)) throw new Error('결과물 링크를 확인해 주세요.');
  if (doc && !document) throw new Error('이 팀 자료실의 문서만 연결할 수 있어요.');
  await saveSubmission({
    taskId: task.id,
    resultUrl: url,
    documentId: doc,
    summary: input.summary.trim(),
    aiUse: input.aiUse,
    aiTools: input.aiTools.trim() || null,
    sources: input.sources,
  });
  for (const s of getSubtasks(task.id)) s.done = true;
  task.status = 'done';
  refreshProgress(task);
  task.submittedAt = stamp();
  taskAttachments.push({ id: crypto.randomUUID(), taskId: task.id, addedBy: CURRENT_USER_ID, source: 'submission', url, documentId: doc, label: document?.title.slice(0, 100) ?? null, createdAt: task.submittedAt });
  task.fileCount = (task.fileCount ?? 0) + 1;
  logActivity(task, 'task_submitted', `AI 활용도 ${AI_USE_LABEL[input.aiUse]}`, 100);
}

/** 태스크 지우기. 세부 태스크 · 댓글 · 첨부도 함께 지워지고, 히스토리에 '태스크 삭제'가 남아요 */
export async function deleteTask(taskId: ID): Promise<void> {
  const task = findTask(taskId);
  await saveTaskDelete(taskId);
  const remove = <T extends { taskId: ID | null }>(list: T[]) => {
    for (let i = list.length - 1; i >= 0; i -= 1) if (list[i].taskId === taskId) list.splice(i, 1);
  };
  remove(subtasks);
  remove(taskComments);
  remove(taskAttachments);
  for (const a of activities) if (a.taskId === taskId) a.taskId = null;
  tasks.splice(tasks.indexOf(task), 1);
  logActivity(task, 'task_deleted', null);
}

export type TaskEditInput = {
  taskId: ID;
  milestoneId: ID;
  assigneeId: ID | null;
  title: string;
  dueAt: string;
  core: boolean;
  description: string;
  /** 위에서부터 순서대로. id가 있으면 원래 있던 세부 태스크예요 */
  subtasks: { id?: ID; title: string; detail: string | null }[];
};

/** 태스크 수정 (새 태스크 팝업의 수정 모드). 팀은 바꿀 수 없어요 */
export async function updateTask(input: TaskEditInput): Promise<Task> {
  const task = findTask(input.taskId);
  const patch = {
    title: input.title,
    milestoneId: input.milestoneId,
    assigneeId: input.assigneeId,
    dueAt: input.dueAt,
    core: input.core,
    description: input.description,
  };
  const before = getSubtasks(task.id);
  const kept = new Set(input.subtasks.map((s) => s.id).filter(Boolean));
  const removed = before.filter((s) => !kept.has(s.id));
  const now = stamp();
  const next: Subtask[] = input.subtasks.map((s, position) => {
    const old = s.id ? before.find((b) => b.id === s.id) : undefined;
    return old
      ? { ...old, title: s.title, detail: s.detail, position }
      : { id: crypto.randomUUID(), taskId: task.id, title: s.title, detail: s.detail, position, done: false, createdAt: now };
  });
  const updated = next.filter((s) => {
    const old = before.find((b) => b.id === s.id);
    return old && (old.title !== s.title || old.detail !== s.detail || old.position !== s.position);
  });
  const added = next.filter((s) => !before.some((b) => b.id === s.id));

  // 세부 태스크를 먼저 바꿔서 진행률이 맞춰진 뒤 태스크 칸을 저장해요
  await saveSubtaskChanges({ removed: removed.map((s) => s.id), updated, added });
  await saveTaskPatch(task.id, patch);

  // 바뀐 칸 (DB log_task_updated와 같은 문구)
  const changed = [
    task.title !== patch.title && '제목',
    task.dueAt !== patch.dueAt && '마감일',
    task.assigneeId !== patch.assigneeId && '담당자',
    task.milestoneId !== patch.milestoneId && '마일스톤',
    (task.description ?? '') !== patch.description && '설명',
    !!task.core !== patch.core && '핵심',
  ].filter((c): c is string => !!c);

  for (const s of removed) subtasks.splice(subtasks.indexOf(s), 1);
  for (const s of next) {
    const index = subtasks.findIndex((row) => row.id === s.id);
    if (index >= 0) subtasks[index] = s;
    else subtasks.push(s);
  }
  Object.assign(task, patch);
  refreshProgress(task);
  if (changed.length > 0) {
    const due = new Date(Date.parse(patch.dueAt) + 9 * 3_600_000);
    const detail =
      changed.length === 1 && changed[0] === '마감일'
        ? `마감일을 ${due.getUTCMonth() + 1}월 ${due.getUTCDate()}일로 수정`
        : changed.length === 1 && changed[0] === '핵심'
          ? patch.core ? '핵심 태스크로 지정' : '핵심 태스크에서 해제'
          : `${changed.join(' · ')} 수정`;
    logActivity(task, 'task_updated', detail);
  }
  return { ...task };
}
