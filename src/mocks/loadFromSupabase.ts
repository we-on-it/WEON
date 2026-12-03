// Supabase에서 테이블들을 한 번에 받아와 db.ts의 배열을 갈아끼운다.
// 화면은 지금처럼 queries.ts의 동기 함수를 그대로 쓰고, 페이지 진입점(main.tsx)에서 이 함수를 먼저 기다린 뒤 그린다.
// 받아오기에 실패하면 db.ts의 로컬 더미 데이터를 그대로 쓴다. Storybook은 이 함수를 부르지 않아 항상 로컬 데이터.
import { supabase } from '../lib/supabase';
import {
  activities,
  currentEmail,
  DEMO_AVATARS,
  CURRENT_USER_ID,
  events,
  milestones,
  notifications,
  setCurrentUserId,
  setNow,
  subtasks,
  taskAttachments,
  taskComments,
  tasks,
  teamDocuments,
  teamMembers,
  teams,
  users,
} from './db';
import type {
  Activity,
  AiUseLevel,
  Milestone,
  Notification,
  ScheduleEvent,
  Subtask,
  Task,
  TaskAttachment,
  TaskComment,
  Team,
  TeamDocument,
  TeamMember,
  User,
} from './types';

/** 시연용: 로그인 없이 이 유저로 본다 (seed.sql의 u1 이시은). 예전 이메일(seoyun@)도 currentEmail로 같은 사람 */
const DEMO_USER_EMAIL = 'sieun@weon.test';

/** DB는 UTC로 돌려주므로, 화면이 기대하는 KST 문자열('2026-11-11T09:00:00+09:00')로 바꾼다 */
const KST_MS = 9 * 60 * 60 * 1000;
function kst(iso: string): string;
function kst(iso: string | null): string | null;
function kst(iso: string | null) {
  if (iso === null) return null;
  return new Date(Date.parse(iso) + KST_MS).toISOString().slice(0, 19) + '+09:00';
}

type Row = Record<string, any>;

/** Supabase에서 받아온 데이터로 보고 있는지. 아니면(로컬 더미 · Storybook) DB에 쓰지 않는다 */
let loadedFromSupabase = false;

/** Supabase 데이터로 보고 있으면 true. 이때만 화면의 저장이 DB에 들어가요 */
export const isLoadedFromSupabase = () => loadedFromSupabase;

/** 알림을 읽음으로 DB에 저장한다. 로컬 더미 데이터로 보고 있으면 아무것도 안 한다 */
export async function saveNotificationsRead(ids: string[]): Promise<void> {
  if (!loadedFromSupabase || ids.length === 0) return;
  const { error } = await supabase.from('notifications').update({ read: true }).in('id', ids);
  if (error) console.error('[WEON] 알림 읽음 표시를 저장하지 못했어요.', error);
}

/**
 * 새 태스크와 세부 태스크를 DB에 저장한다. 로컬 더미 데이터로 보고 있으면 아무것도 안 한다.
 * 실패하면 팝업에 보여 줄 문구를 담은 Error를 던져요. 세부 태스크만 실패하면 방금 넣은 태스크를 지워
 * 다시 저장해도 태스크가 두 개 생기지 않게 해요.
 */
export async function saveNewTask(task: Task, subtasks: Omit<Subtask, 'taskId'>[]): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('tasks').insert({
    id: task.id, team_id: task.teamId, milestone_id: task.milestoneId, title: task.title,
    status: task.status, progress: task.progress, siren: task.siren, is_core: task.core ?? false,
    assignee_id: task.assigneeId, due_at: task.dueAt, created_by: task.createdBy,
    description: task.description ?? '',
  });
  if (error) fail('태스크를 저장하지 못했어요.', error);
  if (subtasks.length === 0) return;
  const { error: subError } = await supabase.from('subtasks').insert(subtasks.map((s) => ({
    id: s.id, task_id: task.id, title: s.title, detail: s.detail, position: s.position, done: s.done,
  })));
  if (subError) {
    await supabase.from('tasks').delete().eq('id', task.id);
    fail('세부 태스크를 저장하지 못했어요.', subError);
  }
}

// ── 태스크 상세 (migrations/20261201000001) ──────────────
// 로컬 더미 데이터로 보고 있으면(Storybook 등) 아무것도 안 하고 'skipped'를 돌려줘요.
// 실패하면 화면에 보여 줄 문구를 담은 Error를 던져요.

type SaveResult = 'saved' | 'skipped';

const fail = (what: string, error: { message: string }): never => {
  console.error(`[WEON] ${what}`, error);
  throw new Error(`${what} 다시 시도해 주세요.`);
};

/** 아직 그 칸을 만드는 SQL을 실행하지 않은 DB인지 (그러면 그 칸만 빼고 다시 보내요) */
const isMissingColumn = (error: { code?: string; message: string } | null, column: string) =>
  error?.code === 'PGRST204' && error.message.includes(`'${column}'`);

/** 태스크 칸 고치기 (상태 · 핵심 · 수정 팝업). 바꾼 칸만 넘겨요 */
export async function saveTaskPatch(
  taskId: string,
  patch: Partial<Pick<Task, 'title' | 'status' | 'progress' | 'core' | 'assigneeId' | 'milestoneId' | 'dueAt' | 'description'>>,
): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  const row: Row = { updated_at: new Date().toISOString() };
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.progress !== undefined) row.progress = patch.progress;
  if (patch.core !== undefined) row.is_core = patch.core;
  if (patch.assigneeId !== undefined) row.assignee_id = patch.assigneeId;
  if (patch.milestoneId !== undefined) row.milestone_id = patch.milestoneId;
  if (patch.dueAt !== undefined) row.due_at = patch.dueAt;
  if (patch.description !== undefined) row.description = patch.description;
  // 히스토리에 고른 프로필 이름이 남게 고친 사람도 보내요 (migrations/20261201000010)
  row.updated_by = CURRENT_USER_ID;
  let { error } = await supabase.from('tasks').update(row).eq('id', taskId);
  if (isMissingColumn(error, 'updated_by')) {
    delete row.updated_by;
    ({ error } = await supabase.from('tasks').update(row).eq('id', taskId));
  }
  if (error) fail('태스크를 저장하지 못했어요.', error);
  return 'saved';
}

/** 세부 태스크 바꾸기: 지울 것 · 고칠 것 · 새로 넣을 것 */
export async function saveSubtaskChanges(changes: {
  removed?: string[];
  updated?: Pick<Subtask, 'id' | 'title' | 'detail' | 'position' | 'done'>[];
  added?: Subtask[];
}): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  if (changes.removed?.length) {
    const { error } = await supabase.from('subtasks').delete().in('id', changes.removed);
    if (error) fail('세부 태스크를 지우지 못했어요.', error);
  }
  for (const s of changes.updated ?? []) {
    const { error } = await supabase.from('subtasks')
      .update({ title: s.title, detail: s.detail, position: s.position, done: s.done }).eq('id', s.id);
    if (error) fail('세부 태스크를 저장하지 못했어요.', error);
  }
  if (changes.added?.length) {
    const { error } = await supabase.from('subtasks').insert(changes.added.map((s) => ({
      id: s.id, task_id: s.taskId, title: s.title, detail: s.detail, position: s.position, done: s.done,
    })));
    if (error) fail('세부 태스크를 추가하지 못했어요.', error);
  }
  return 'saved';
}

/** 댓글 달기. 담당자 알림은 DB 트리거가 보내요 */
export async function saveComment(comment: TaskComment): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  const { error } = await supabase.from('task_comments').insert({
    id: comment.id, task_id: comment.taskId, author_id: comment.authorId, kind: comment.kind, body: comment.body,
  });
  if (error) fail('댓글을 남기지 못했어요.', error);
  return 'saved';
}

/** 내가 쓴 댓글 지우기 (delete_comment_as_author). 댓글 수는 DB 트리거가 줄여요 */
export async function removeComment(id: string): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  const { data, error } = await supabase.rpc('delete_comment_as_author', { p_comment: id, p_profile: CURRENT_USER_ID });
  if (error) fail('댓글을 삭제하지 못했어요.', error);
  if (!data) throw new Error('내가 쓴 댓글만 삭제할 수 있어요.');
  return 'saved';
}

/** 진행 상황 보고 (submit_task_report). 보고 직후 진행률을 돌려줘요 */
export async function saveReport(input: {
  taskId: string;
  subtaskIds: string[];
  link: string | null;
  memo: string | null;
}): Promise<number | 'skipped'> {
  if (!loadedFromSupabase) return 'skipped';
  const { data, error } = await supabase.rpc('submit_task_report', {
    p_task_id: input.taskId, p_subtask_ids: input.subtaskIds, p_link: input.link, p_memo: input.memo,
    p_actor: CURRENT_USER_ID,
  });
  if (error) fail('보고하지 못했어요.', error);
  return data as number;
}

/** 결과물 제출 (submit_task_result) */
export async function saveSubmission(input: {
  taskId: string;
  /** 외부 링크로 낼 때. 자료실 문서로 내면 null */
  resultUrl: string | null;
  /** 자료실 문서로 낼 때. 외부 링크로 내면 null */
  documentId: string | null;
  summary: string;
  aiUse: AiUseLevel;
  aiTools: string | null;
  sources: { url: string; ok: boolean }[];
}): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  const base = {
    p_task_id: input.taskId, p_result_url: input.resultUrl, p_summary: input.summary, p_ai_use: input.aiUse,
    p_ai_tools: input.aiTools, p_sources: input.sources, p_actor: CURRENT_USER_ID,
  };
  // 자료실 문서로 낼 때만 문서 칸을 보내요. 링크 제출은 문서 칸 없이 보내서,
  // 문서 연결 SQL(migrations/20261201000015_submission_document)을 아직 실행하지 않은 DB에서도 돼요
  const { error } = await supabase.rpc('submit_task_result', input.documentId ? { ...base, p_document_id: input.documentId } : base);
  if (error?.code === 'PGRST202' && input.documentId) {
    console.error('[WEON] 자료실 문서 제출 함수가 DB에 없어요 (submission_document SQL 미실행)', error);
    throw new Error('자료실 문서 제출은 아직 준비 중이에요. 지금은 링크로 제출해 주세요.');
  }
  if (error) fail('제출하지 못했어요.', error);
  return 'saved';
}

/** 태스크 지우기. 세부 태스크 · 댓글 · 첨부도 함께 지워져요 */
export async function saveTaskDelete(taskId: string): Promise<SaveResult> {
  if (!loadedFromSupabase) return 'skipped';
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) fail('태스크를 삭제하지 못했어요.', error);
  return 'saved';
}

/**
 * 새 마일스톤을 DB에 저장한다 (시작하기 결과 · 전체 일정 '새로 만들기').
 * 로컬 더미 데이터로 보고 있으면 아무것도 안 한다. 실패하면 에러를 던져 화면이 알 수 있게 해요.
 */
export async function saveNewMilestones(items: Milestone[]): Promise<void> {
  if (!loadedFromSupabase || items.length === 0) return;
  // 히스토리에 고른 프로필 이름이 남게 만든 사람도 보내요 (migrations/20261201000010)
  const rows: Row[] = items.map((m) => ({
    id: m.id, team_id: m.teamId, type: m.type, name: m.name,
    start_at: m.startAt, end_at: m.endAt, progress: m.progress, created_by: CURRENT_USER_ID,
  }));
  let { error } = await supabase.from('milestones').insert(rows);
  if (isMissingColumn(error, 'created_by')) {
    ({ error } = await supabase.from('milestones').insert(rows.map(({ created_by: _, ...r }) => r)));
  }
  if (error) {
    console.error('[WEON] 마일스톤을 저장하지 못했어요.', error);
    throw new Error(`마일스톤을 저장하지 못했어요: ${error.message}`);
  }
}

/** 마일스톤 기간을 DB에 저장한다 (전체 일정 타임라인에서 끌어 옮겼을 때). 로컬 더미 데이터면 아무것도 안 해요 */
export async function saveMilestoneDates(id: string, startAt: string, endAt: string): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('milestones').update({ start_at: startAt, end_at: endAt }).eq('id', id);
  if (error) {
    console.error('[WEON] 마일스톤 기간을 저장하지 못했어요.', error);
    throw new Error(`마일스톤 기간을 저장하지 못했어요: ${error.message}`);
  }
}

/**
 * 새 일정을 DB에 저장한다 (전체 일정 · 나의 일정 '새로 만들기'). 로컬 더미 데이터면 아무것도 안 해요.
 * 실패하면 에러를 던져 화면이 알 수 있게 해요
 */
export async function saveNewEvent(e: ScheduleEvent): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('events').insert({
    id: e.id, team_id: e.teamId, title: e.title, start_at: e.startAt, end_at: e.endAt, all_day: e.allDay, created_by: e.createdBy,
    // 메모 칸(migrations/20261201000006)이 아직 없는 DB에도 넣을 수 있게, 메모가 있을 때만 보내요
    ...(e.memo ? { memo: e.memo } : {}),
  });
  if (error) {
    console.error('[WEON] 일정을 저장하지 못했어요.', error);
    throw new Error(`일정을 저장하지 못했어요: ${error.message}`);
  }
}

/** DB 쓰기 결과 확인 (실패하면 콘솔에 남기고 화면에 보여 줄 에러를 던져요) */
function check(error: { message: string } | null, message: string) {
  if (!error) return;
  console.error(`[WEON] ${message}`, error);
  throw new Error(`${message}: ${error.message}`);
}

/** 일정 고치기 (일정 수정 팝업 · 캘린더에서 끌어 옮기기). 로컬 더미 데이터면 아무것도 안 해요 */
export async function saveEventPatch(id: string, patch: Pick<ScheduleEvent, 'title' | 'startAt' | 'endAt' | 'allDay' | 'memo'>): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('events').update({
    title: patch.title, start_at: patch.startAt, end_at: patch.endAt, all_day: patch.allDay, memo: patch.memo ?? null,
  }).eq('id', id);
  check(error, '일정을 저장하지 못했어요.');
}

/** 일정 지우기 */
export async function deleteEventRow(id: string): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('events').delete().eq('id', id);
  check(error, '일정을 삭제하지 못했어요.');
}

/** 마일스톤 지우기 (연결된 태스크가 없을 때만 불러요. DB 정책도 같은 조건이에요) */
export async function deleteMilestoneRow(id: string): Promise<void> {
  if (!loadedFromSupabase) return;
  const { error } = await supabase.from('milestones').delete().eq('id', id);
  check(error, '마일스톤을 삭제하지 못했어요.');
}

/** 문서 편집기에서 DB로 보낼 문서 한 건 (migrations/20261129000011 documents) */
export type DocumentSave = {
  /** 편집기가 미리 만든 id. 같은 id로 다시 보내면 그 행을 덮어써요 */
  id: string;
  teamId: string;
  title: string;
  templateName?: string;
  html: string;
  /** 자료실에 올릴 때만. 안 넘기면 자동 저장(임시 문서)이에요 */
  library?: { format: 'docx' | 'pdf' | 'online' };
};

export type TemplateSave = { teamId: string; name: string; description: string; html: string };

/**
 * 문서를 DB에 저장한다 (자동 저장 · 자료실에 저장하기).
 * 로컬 더미 데이터로 보고 있으면(Storybook 등) 아무것도 안 하고 'skipped'를 돌려준다.
 * 자료실에 한 번 올린 문서는 자동 저장으로 다시 임시 문서가 되지 않는다.
 */
export async function saveDocument(doc: DocumentSave): Promise<'saved' | 'skipped'> {
  if (!loadedFromSupabase) return 'skipped';
  const row: Row = {
    id: doc.id,
    team_id: doc.teamId,
    title: doc.title.trim() || '제목 없는 문서',
    template_name: doc.templateName || null,
    content_html: doc.html,
    created_by: CURRENT_USER_ID,
  };
  if (doc.library) {
    row.in_library = true;
    row.format = doc.library.format;
  }
  const { error } = await supabase.from('documents').upsert(row, { onConflict: 'id' });
  if (error) throw new Error(`문서를 저장하지 못했어요: ${error.message}`);
  return 'saved';
}

/** 팀 양식을 DB에 추가한다 (양식으로 저장하기). 로컬 더미 데이터면 'skipped' */
export async function saveDocTemplate(t: TemplateSave): Promise<'saved' | 'skipped'> {
  if (!loadedFromSupabase) return 'skipped';
  const { error } = await supabase.from('doc_templates').insert({
    team_id: t.teamId,
    name: t.name.trim(),
    description: t.description.trim(),
    content_html: t.html,
    created_by: CURRENT_USER_ID,
  });
  if (error) throw new Error(`양식을 저장하지 못했어요: ${error.message}`);
  return 'saved';
}

/** 처음 받아오기를 기다리는 최대 시간. 넘으면 멈추고 로컬 더미 데이터로 보여줘요 (스켈레톤이 끝없이 떠 있지 않게) */
const LOAD_TIMEOUT_MS = 10_000;

async function fetchAll(table: string, signal: AbortSignal): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select('*').abortSignal(signal);
  if (error) throw new Error(`${table}: ${error.message}`);
  return data ?? [];
}

const replace = <T>(target: T[], rows: T[]) => {
  target.splice(0, target.length, ...rows);
};

export async function loadFromSupabase(): Promise<boolean> {
  // 실제 페이지는 '오늘'을 페이지를 연 시각(KST)으로 써요. 받아오기에 실패해 더미 데이터를 보여줘도 마찬가지예요
  setNow(kst(new Date().toISOString()));
  const signal = AbortSignal.timeout(LOAD_TIMEOUT_MS);
  const fetchTable = (table: string) => fetchAll(table, signal);
  try {
    // 아직 없을 수 있는 테이블은 없으면 null (시간 초과는 삼키지 않고 실패로 넘겨요)
    const optional = (table: string) => fetchTable(table).catch((err) => {
      if (signal.aborted) throw err;
      return null;
    });
    // 모두 받은 다음에 한꺼번에 갈아끼워요. 중간에 시간이 넘으면 아무것도 안 바뀐 채로 더미 데이터를 써요
    const [[p, t, tm, e, m, k, n], [subtaskRows, activityRows, commentRows, attachmentRows, documentRows]] = await Promise.all([
      Promise.all(['profiles', 'teams', 'team_members', 'events', 'milestones', 'tasks', 'notifications'].map(fetchTable)),
      Promise.all(['subtasks', 'activities', 'task_comments', 'task_attachments', 'documents'].map(optional)),
    ]);
    const me = p.find((r) => currentEmail(r.email) === DEMO_USER_EMAIL);
    if (!me) throw new Error(`profiles에 ${DEMO_USER_EMAIL} 유저가 없어요`);
    // 세부 태스크 (migrations/20261129000007). 테이블이 아직 없으면 예전 개수 칸(subtask_done·subtask_total)을 써요
    const subtaskCount = new Map<string, { done: number; total: number }>();
    const hasSubtaskTable = subtaskRows !== null;
    if (subtaskRows) {
      replace<Subtask>(subtasks, subtaskRows.map((r) => ({
        id: r.id, taskId: r.task_id, title: r.title, detail: r.detail, position: r.position, done: r.done,
        createdAt: kst(r.created_at),
      })));
      for (const r of subtaskRows) {
        const c = subtaskCount.get(r.task_id) ?? { done: 0, total: 0 };
        c.total += 1;
        if (r.done) c.done += 1;
        subtaskCount.set(r.task_id, c);
      }
    }

    replace<User>(users, p.map((r) => ({
      id: r.id, name: r.name, email: currentEmail(r.email), avatarUrl: r.avatar_url ?? DEMO_AVATARS[currentEmail(r.email)] ?? null, createdAt: kst(r.created_at),
    })));
    replace<Team>(teams, t.map((r) => ({
      // slug 칸이 아직 없는 DB(migrations/20261129000006 적용 전)면 id를 주소에 써요
      // 한 줄 소개: 새 팀 모달의 수업/소속(course)이 있으면 그걸, 없으면 기존 데모 description
      id: r.id, slug: r.slug ?? r.id, name: r.name, description: r.course || r.description,
      course: r.course ?? '', color: r.color, accent: r.accent,
      startDate: r.start_date ?? undefined, endDate: r.end_date ?? undefined,
      createdAt: kst(r.created_at),
    })));
    replace<TeamMember>(teamMembers, tm.map((r) => ({
      teamId: r.team_id, userId: r.user_id, role: r.role, joinedAt: kst(r.joined_at),
    })));
    // 일정·할 일은 모두 팀 소속 (migrations/20261129000003에서 team_id not null)
    replace<ScheduleEvent>(events, e.map((r) => ({
      id: r.id, teamId: r.team_id, title: r.title, startAt: kst(r.start_at), endAt: kst(r.end_at),
      allDay: r.all_day, createdBy: r.created_by, memo: r.memo ?? null,
    })));
    replace<Milestone>(milestones, m.map((r) => ({
      id: r.id, teamId: r.team_id, type: r.type, name: r.name, startAt: kst(r.start_at), endAt: kst(r.end_at),
      progress: r.progress,
    })));
    replace<Task>(tasks, k.map((r) => ({
      id: r.id, teamId: r.team_id, milestoneId: r.milestone_id, title: r.title, status: r.status,
      progress: r.progress, siren: r.siren, core: r.is_core ?? undefined, assigneeId: r.assignee_id, dueAt: kst(r.due_at),
      createdBy: r.created_by, createdAt: kst(r.created_at), description: r.description ?? undefined,
      subtasks: hasSubtaskTable
        ? subtaskCount.get(r.id)
        : r.subtask_total != null ? { done: r.subtask_done ?? 0, total: r.subtask_total } : undefined,
      // 태스크 활동 정보 (migrations/20261129000002). 컬럼이 아직 없으면 비워 둬요
      commentCount: r.comment_count ?? undefined,
      fileCount: r.file_count ?? undefined,
      updatedAt: r.updated_at ? kst(r.updated_at) : undefined,
      submittedAt: r.submitted_at ? kst(r.submitted_at) : undefined,
    })));
    replace<Notification>(notifications, n.map((r) => ({
      id: r.id, userId: r.user_id, teamId: r.team_id, taskId: r.task_id, type: r.type, actorId: r.actor_id ?? null,
      message: r.message, detail: r.detail ?? null, read: r.read, createdAt: kst(r.created_at),
    })));
    // 히스토리 활동 기록 (migrations/20261129000010). 테이블이 아직 없으면 태스크마다 '태스크 추가'만 만들어요
    replace<Activity>(activities, activityRows
      ? activityRows.map((r) => ({
        id: r.id, teamId: r.team_id, actorId: r.actor_id, taskId: r.task_id, kind: r.kind,
        title: r.title, detail: r.detail, progress: r.progress ?? null, createdAt: kst(r.created_at),
      }))
      : tasks.map((task) => ({
        id: 'created-' + task.id, teamId: task.teamId, actorId: task.createdBy, taskId: task.id,
        kind: 'task_created', title: task.title, detail: null, createdAt: task.createdAt,
      })));
    // 태스크 상세의 댓글 · 첨부 링크 (migrations/20261201000001). 테이블이 아직 없으면 비워 둬요
    replace<TaskComment>(taskComments, (commentRows ?? []).map((r) => ({
      id: r.id, taskId: r.task_id, authorId: r.author_id, kind: r.kind, body: r.body, createdAt: kst(r.created_at),
    })));
    replace<TaskAttachment>(taskAttachments, (attachmentRows ?? []).map((r) => ({
      id: r.id, taskId: r.task_id, addedBy: r.added_by, source: r.source, url: r.url, documentId: r.document_id ?? null,
      label: r.label, createdAt: kst(r.created_at),
    })));
    // 자료실 문서 (migrations/20261129000011). 자동 저장된 임시 문서는 빼요
    replace<TeamDocument>(teamDocuments, (documentRows ?? []).filter((r) => r.in_library).map((r) => ({
      id: r.id, teamId: r.team_id, title: r.title, format: r.format, contentHtml: r.content_html, createdBy: r.created_by,
      updatedAt: kst(r.updated_at),
    })));
    setCurrentUserId(me.id);
    loadedFromSupabase = true;
    return true;
  } catch (err) {
    console.error('[WEON] Supabase에서 데이터를 못 받아와서 로컬 더미 데이터로 보여줘요.', err);
    return false;
  }
}
