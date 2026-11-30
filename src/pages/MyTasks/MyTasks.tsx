import { useMemo, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { TabItem, Tabs } from '../../components/Tab/Tab';
import { markNotificationsRead } from '../../mocks/queries';
import type { ID } from '../../mocks/types';
import { getMyTasksOverview } from './myTasksOverview';
import styles from './MyTasks.module.css';
import { HomeTab } from './tabs/HomeTab';
import { RequestsTab } from './tabs/RequestsTab';
import { ScheduleTab } from './tabs/ScheduleTab';
import { TaskManageTab } from './tabs/TaskManageTab';

export const MY_TASKS_TABS = ['home', 'schedule', 'manage', 'requests'] as const;
export type MyTasksTab = (typeof MY_TASKS_TABS)[number];

const TAB_LABEL: Record<MyTasksTab, string> = {
  home: '홈',
  schedule: '나의 일정',
  manage: '태스크 관리',
  requests: '나에게 온 요청',
};

export type MyTasksProps = {
  /** 처음 열릴 탭 (기본 home) */
  defaultTab?: MyTasksTab;
  /** 지금 열린 탭. 넘기면 바깥(주소 등)이 탭을 정해요 */
  tab?: MyTasksTab;
  /** 탭을 눌렀을 때 */
  onTabChange?: (tab: MyTasksTab) => void;
  /** 태스크 줄을 눌렀을 때 (홈 탭) */
  onTaskSelect?: (taskId: ID) => void;
  /** 요청 줄을 눌렀을 때 (홈 탭) */
  onRequestSelect?: (notificationId: ID) => void;
  /** 태스크를 ‘완료’로 바꾸려 할 때 — 결과물 제출 화면으로 (태스크 관리 탭) */
  onRequestSubmit?: (taskId: ID) => void;
  /** 진행 보고 버튼을 눌렀을 때 — 보고 요청 · 찌르기 (나에게 온 요청 탭) */
  onReportProgress?: (taskId: ID) => void;
  /** 새 태스크(+) 버튼을 눌렀을 때 (나의 일정 · 태스크 관리 · 나에게 온 요청 탭) */
  onCreateTask?: () => void;
  className?: string;
};

/**
 * 나의 태스크 화면 (Figma 454:18251). 헤더 + 탭, 선택된 탭 내용을 아래에 보여줘요.
 * 사이드바는 앱 레이아웃이 그리고, 이 화면은 본문만 담당해요.
 */
export function MyTasks({
  defaultTab = 'home',
  tab: tabProp,
  onTabChange,
  onTaskSelect,
  onRequestSelect,
  onRequestSubmit,
  onReportProgress,
  onCreateTask,
  className,
}: MyTasksProps) {
  const [tabState, setTabState] = useState<MyTasksTab>(defaultTab);
  const tab = tabProp ?? tabState;
  const setTab = (next: MyTasksTab) => {
    setTabState(next);
    onTabChange?.(next);
  };
  const baseOverview = useMemo(() => getMyTasksOverview(), []);
  // 이 화면에서 읽음 처리한 요청. DB(Supabase)에 저장하고, 화면은 이 값으로 바로 다시 그려요
  const [readIds, setReadIds] = useState<ReadonlySet<ID>>(() => new Set());
  const markRead = (ids: ID[]) => {
    markNotificationsRead(ids);
    setReadIds((prev) => new Set([...prev, ...ids]));
  };
  const overview = useMemo(
    () => ({ ...baseOverview, unreadRequests: baseOverview.unreadRequests.filter((n) => !readIds.has(n.id)) }),
    [baseOverview, readIds],
  );
  const overdueCount = overview.overdue.length;

  return (
    <main className={[styles.page, className].filter(Boolean).join(' ')}>
      <header className={styles.header}>
        <h1 className={styles.title}>나의 태스크 관리</h1>
        <p className={styles.subtitle}>
          {overdueCount > 0 ? `마감이 지난 태스크가 ${overdueCount}개 있어요.` : '마감이 지난 태스크가 없어요.'}
        </p>
      </header>

      <div className={styles.tabRow}>
        <Tabs value={tab} onValueChange={(v) => setTab(v as MyTasksTab)} aria-label="나의 태스크 메뉴">
          {MY_TASKS_TABS.map((t) => (
            <TabItem key={t} value={t} count={t === 'requests' ? overview.unreadRequests.length : undefined}>
              {TAB_LABEL[t]}
            </TabItem>
          ))}
        </Tabs>
        {/* 시안: 홈을 뺀 탭에서 오른쪽에 새 태스크 버튼 */}
        {tab !== 'home' && (
          <Button className={styles.tabAction} icon="plus" onClick={onCreateTask}>
            새 태스크
          </Button>
        )}
      </div>

      <div role="tabpanel" aria-label={TAB_LABEL[tab]}>
        {tab === 'home' && (
          <HomeTab
            overview={overview}
            onTaskSelect={onTaskSelect}
            // 요청을 눌러 열면 읽음으로 바꿔요
            onRequestSelect={onRequestSelect && ((id) => { markRead([id]); onRequestSelect(id); })}
          />
        )}
        {tab === 'schedule' && <ScheduleTab />}
        {tab === 'manage' && <TaskManageTab onTaskSelect={onTaskSelect} onRequestSubmit={onRequestSubmit} />}
        {tab === 'requests' && (
          <RequestsTab
            readIds={readIds}
            onMarkRead={markRead}
            onTaskSelect={onTaskSelect}
            onRequestSubmit={onRequestSubmit}
            onReportProgress={onReportProgress}
          />
        )}
      </div>
    </main>
  );
}

export default MyTasks;
