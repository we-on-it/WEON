// Supabase에서 7개 테이블을 한 번에 받아와 db.ts의 배열을 갈아끼운다.
// 화면은 지금처럼 queries.ts의 동기 함수를 그대로 쓰고, 페이지 진입점(main.tsx)에서 이 함수를 먼저 기다린 뒤 그린다.
// 받아오기에 실패하면 db.ts의 로컬 더미 데이터를 그대로 쓴다. Storybook은 이 함수를 부르지 않아 항상 로컬 데이터.
import { supabase } from '../lib/supabase';
import {
  events,
  milestones,
  notifications,
  setCurrentUserId,
  tasks,
  teamMembers,
  teams,
  users,
} from './db';
import type { Milestone, Notification, ScheduleEvent, Task, Team, TeamMember, User } from './types';

/** 시연용: 로그인 없이 이 유저로 본다 (seed.sql의 u1 한서윤) */
const DEMO_USER_EMAIL = 'seoyun@weon.test';

/** DB는 UTC로 돌려주므로, 화면이 기대하는 KST 문자열('2026-11-11T09:00:00+09:00')로 바꾼다 */
const KST_MS = 9 * 60 * 60 * 1000;
function kst(iso: string): string;
function kst(iso: string | null): string | null;
function kst(iso: string | null) {
  if (iso === null) return null;
  return new Date(Date.parse(iso) + KST_MS).toISOString().slice(0, 19) + '+09:00';
}

type Row = Record<string, any>;

async function fetchAll(table: string): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw new Error(`${table}: ${error.message}`);
  return data ?? [];
}

const replace = <T>(target: T[], rows: T[]) => {
  target.splice(0, target.length, ...rows);
};

export async function loadFromSupabase(): Promise<boolean> {
  try {
    const [p, t, tm, e, m, k, n] = await Promise.all(
      ['profiles', 'teams', 'team_members', 'events', 'milestones', 'tasks', 'notifications'].map(fetchAll),
    );

    const me = p.find((r) => r.email === DEMO_USER_EMAIL);
    if (!me) throw new Error(`profiles에 ${DEMO_USER_EMAIL} 유저가 없어요`);

    replace<User>(users, p.map((r) => ({
      id: r.id, name: r.name, email: r.email, avatarUrl: r.avatar_url, createdAt: kst(r.created_at),
    })));
    replace<Team>(teams, t.map((r) => ({
      id: r.id, name: r.name, description: r.description, color: r.color, accent: r.accent, createdAt: kst(r.created_at),
    })));
    replace<TeamMember>(teamMembers, tm.map((r) => ({
      teamId: r.team_id, userId: r.user_id, role: r.role, joinedAt: kst(r.joined_at),
    })));
    // 일정·할 일은 모두 팀 소속이라(types.ts) 팀이 없는 줄은 건너뛰어요.
    // TODO(DB): events·tasks의 team_id를 not null로 바꾸면 이 filter는 지워도 돼요
    replace<ScheduleEvent>(events, e.filter((r) => r.team_id !== null).map((r) => ({
      id: r.id, teamId: r.team_id, title: r.title, startAt: kst(r.start_at), endAt: kst(r.end_at),
      allDay: r.all_day, createdBy: r.created_by,
    })));
    replace<Milestone>(milestones, m.map((r) => ({
      id: r.id, teamId: r.team_id, type: r.type, name: r.name, startAt: kst(r.start_at), endAt: kst(r.end_at),
      progress: r.progress,
    })));
    replace<Task>(tasks, k.filter((r) => r.team_id !== null).map((r) => ({
      id: r.id, teamId: r.team_id, milestoneId: r.milestone_id, title: r.title, status: r.status,
      progress: r.progress, siren: r.siren, assigneeId: r.assignee_id, dueAt: kst(r.due_at),
      createdBy: r.created_by, createdAt: kst(r.created_at),
      // 태스크 활동 정보 (migrations/20261129000002). 컬럼이 아직 없으면 비워 둬요
      subtasks: r.subtask_total != null ? { done: r.subtask_done ?? 0, total: r.subtask_total } : undefined,
      commentCount: r.comment_count ?? undefined,
      fileCount: r.file_count ?? undefined,
      updatedAt: r.updated_at ? kst(r.updated_at) : undefined,
      submittedAt: r.submitted_at ? kst(r.submitted_at) : undefined,
    })));
    replace<Notification>(notifications, n.map((r) => ({
      id: r.id, userId: r.user_id, teamId: r.team_id, taskId: r.task_id, type: r.type, message: r.message,
      read: r.read, createdAt: kst(r.created_at),
    })));
    setCurrentUserId(me.id);
    return true;
  } catch (err) {
    console.error('[WEON] Supabase에서 데이터를 못 받아와서 로컬 더미 데이터로 보여줘요.', err);
    return false;
  }
}
