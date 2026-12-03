import { useCallback, useMemo, useReducer, useState, type ReactNode } from 'react';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Sidebar, type SidebarMenu } from '../../components/Sidebar/Sidebar';
import type { TaskStatusValue } from '../../components/StatusMenu/StatusMenu';
import { setTaskStatus } from '../../mocks/taskDetailQueries';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { NOW, getCurrentUser, getMyTeams } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
import {
  ALL_TEAMS,
  countTodayEvents,
  getRequests,
  getTeamFilters,
  getTeamTaskRows,
  getTodos,
  greetingMessage,
  type CalendarView,
} from './homeData';
import { useTeamCreate } from '../TeamCreate/useTeamCreate';
import { CalendarSection } from './CalendarSection';
import { RequestRow } from './RequestRow';
import { TaskRow, TaskRowItem, TaskRowList } from './TaskRow';
import { TodoRow, TodoRowItem, TodoRowList } from './TodoRow';
import { useNudges } from './useNudges';
import styles from './Home.module.css';

export type HomeProps = {
  /**
   * 기준 시각 (인사말·캘린더 오늘·D-day). 기본은 진짜 지금 (화면을 연 시각).
   * Storybook은 스냅샷이 날마다 바뀌지 않게 2026-11-11 09:00으로 고정해요
   */
  now?: string;
  /** 캘린더 처음 보기 (기본 week) */
  initialCalendarView?: CalendarView;
  /** 사이드바 메뉴를 눌렀을 때 (화면 이동) */
  onProjectSelect?: (id: string) => void;
  onMenuSelect?: (menu: SidebarMenu) => void;
  /** '나에게 온 요청' ↗ */
  onOpenRequests?: () => void;
  /** '나의 할 일' ↗ */
  onOpenTodos?: () => void;
  /** '할 일' 표 ↗ */
  onOpenTasks?: () => void;
  /**
   * 할 일 표에서 완료된 태스크의 '확인하기'를 눌렀을 때. 실제 페이지(home/App.tsx)는 그 태스크 상세로 가요
   * (결과물 · 첨부는 태스크 상세에 있어요). 안 넘기면(스토리) "준비 중" 토스트
   */
  onConfirmTask?: (taskId: ID) => void;
};

/** 섹션 제목 줄: 제목(+ 앞에 붙는 것) · 오른쪽 ↗ 버튼 */
function SectionHeader({ id, title, before, openLabel, onOpen }: {
  id: string;
  title: string;
  before?: ReactNode;
  openLabel: string;
  onOpen?: () => void;
}) {
  return (
    <div className={styles.sectionHeader}>
      <h2 className={styles.sectionTitle} id={id}>
        {before}
        {title}
      </h2>
      <Button variant="neutral-ghost" size="medium" icon="arrow-up-right" aria-label={openLabel} onClick={onOpen} />
    </div>
  );
}

/**
 * 홈 화면. 공통 틀(AppLayout) 안에 Sidebar + 본문:
 * 인사말 → 캘린더(주간/월간) → [나에게 온 요청 | 나의 할 일] → 할 일 표.
 * 데이터는 src/mocks를 읽어요.
 */
export function Home({
  now: nowProp,
  initialCalendarView,
  onMenuSelect,
  onProjectSelect,
  onOpenRequests,
  onOpenTodos,
  onOpenTasks,
  onConfirmTask,
}: HomeProps) {
  // now를 안 넘기면 NOW(페이지를 연 시각)를 써요. 나의 태스크·팀 프로젝트와 같은 기준이에요
  const teamCreate = useTeamCreate();
  const now = nowProp ?? NOW;
  const user = getCurrentUser();
  /** 오늘 일정 수. 0이면 인사말을 '오늘은 일정이 없어요.'로 */
  const todayEvents = countTodayEvents(now);
  const projects = useMemo(() => getMyTeams().map((t) => ({ id: t.id, name: t.name, color: t.accent })), []);

  const requests = useMemo(() => getRequests(), []);

  // 나의 할 일: 상태 칩 메뉴로 바꾼 값 (저장 중 바로 보이게. 저장은 setTaskStatus)
  const [statusOverrides, setStatusOverrides] = useState<Record<ID, TaskStatusValue>>({});
  // 결과물을 제출하면 가짜 DB가 바뀌어요. 할 일 · 팀 할 일 표를 다시 읽어요
  const [version, refresh] = useReducer((v: number) => v + 1, 0);
  const todos = useMemo(
    () => getTodos(4).map((t) => ({ ...t, status: statusOverrides[t.id] ?? t.status })),
    [statusOverrides, version],
  );

  const teamFilters = useMemo(() => getTeamFilters(), []);
  const [teamFilter, setTeamFilter] = useState(ALL_TEAMS);
  const taskRows = useMemo(() => getTeamTaskRows(teamFilter), [teamFilter, version]);

  const { isNudged, nudge } = useNudges();

  // ToastBar (홈은 되돌리기 없음). id가 바뀌면 같은 문구라도 3초를 새로 세요
  const [toast, setToast] = useState<{ id: number; message: string; open: boolean }>({ id: 0, message: '', open: false });
  const showToast = useCallback(
    (message: string) => setToast((prev) => ({ id: prev.id + 1, message, open: true })),
    [],
  );

  return (
    <AppLayout
      className={styles.page}
      sidebar={
        <Sidebar
          activeMenu="home"
          projects={projects}
          userName={user.name}
          avatar={<Avatar size="medium" initial={user.name.charAt(0)} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={onMenuSelect} onProjectSelect={onProjectSelect}
          onProjectCreate={teamCreate.open}
        />
      }
    >

      <main className={styles.main}>
        <header className={styles.greeting}>
          <h1 className="typo-heading1">
            {greetingMessage(user.name, now)}
          </h1>
          <p className={['typo-title', styles.subtitle].join(' ')}>
            {todayEvents > 0 ? `오늘 ${todayEvents}개의 일정이 있으시네요.` : '오늘은 일정이 없어요.'}
          </p>
        </header>

        <div className={styles.sections}>
          <CalendarSection now={now} initialView={initialCalendarView} />

          <div className={styles.pair}>
            <section className={styles.section} aria-labelledby="home-requests">
              <SectionHeader id="home-requests" title="나에게 온 요청" openLabel="나에게 온 요청 전체 보기" onOpen={onOpenRequests} />
              <div className={styles.card}>
                {requests.length === 0 ? (
                  <p className={styles.empty}>새로 온 요청이 없어요</p>
                ) : (
                  <ul className={[styles.list, styles.requestList].join(' ')}>
                    {requests.map((r) => (
                      <li key={r.id}>
                        <RequestRow request={r} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className={styles.section} aria-labelledby="home-todos">
              <SectionHeader id="home-todos" title="나의 할 일" openLabel="나의 할 일 전체 보기" onOpen={onOpenTodos} />
              <div className={styles.card}>
                {todos.length === 0 ? (
                  <p className={styles.empty}>이번 주 할 일이 없어요</p>
                ) : (
                  <TodoRowList>
                    {todos.map((t) => (
                      <TodoRowItem key={t.id}>
                        <TodoRow
                          task={t}
                          now={now}
                          onStatusChange={(status) => {
                            // 화면은 바로 바꾸고 DB에 저장해요. 실패하면 원래 상태로 (나의 태스크 · 팀 칸반과 같은 데이터)
                            setStatusOverrides((prev) => ({ ...prev, [t.id]: status }));
                            setTaskStatus(t.id, status).catch((error: Error) => {
                              setStatusOverrides(({ [t.id]: _, ...rest }) => rest);
                              showToast(error.message || '상태를 바꾸지 못했어요.');
                            });
                          }}
                          onSubmitted={() => {
                            setStatusOverrides(({ [t.id]: _, ...rest }) => rest);
                            refresh();
                            showToast('결과물을 제출했어요.');
                          }}
                        />
                      </TodoRowItem>
                    ))}
                  </TodoRowList>
                )}
              </div>
            </section>
          </div>

          <section className={styles.section} aria-labelledby="home-tasks">
            <SectionHeader
              id="home-tasks"
              title="할 일"
              openLabel="할 일 전체 보기"
              onOpen={onOpenTasks}
              before={
                <DropdownMenu
                  trigger={
                    <FilterButton size="large" aria-label={`팀 고르기: ${teamFilters.find((f) => f.id === teamFilter)?.name}`}>
                      {teamFilters.find((f) => f.id === teamFilter)?.name ?? '전체'}
                    </FilterButton>
                  }
                >
                  <MenuRadioGroup value={teamFilter} onValueChange={setTeamFilter}>
                    {teamFilters.map((f) => (
                      <MenuRadioItem key={f.id} value={f.id} label={f.name} />
                    ))}
                  </MenuRadioGroup>
                </DropdownMenu>
              }
            />
            <div className={styles.card}>
              {taskRows.length === 0 ? (
                <p className={styles.empty}>팀원의 할 일이 없어요</p>
              ) : (
                <TaskRowList>
                  {taskRows.map((t) => (
                    <TaskRowItem key={t.id}>
                      <TaskRow
                        task={t}
                        now={now}
                        nudged={isNudged(t.id)}
                        onNudge={() => {
                          nudge(t.id);
                          showToast(`${t.assignee?.name ?? '담당자'}님을 콕 찔렀어요! 1시간 뒤에 다시 찌를 수 있어요`);
                        }}
                        onConfirm={() =>
                          onConfirmTask ? onConfirmTask(t.id) : showToast('결과물 확인 화면은 준비 중이에요')
                        }
                      />
                    </TaskRowItem>
                  ))}
                </TaskRowList>
              )}
            </div>
          </section>
        </div>
      </main>

      <ToastBar
        key={toast.id}
        open={toast.open}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />
      {teamCreate.modal}
    </AppLayout>
  );
}

export default Home;
