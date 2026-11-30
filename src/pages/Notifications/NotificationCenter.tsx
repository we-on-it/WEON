import { useMemo, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { Chip } from '../../components/Chip/Chip';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { Icon } from '../../components/Icon/Icon';
import { TabItem, Tabs, formatCount } from '../../components/Tab/Tab';
import {
  DEMO_NOW,
  NOTIFICATION_TAB_LABEL,
  NOTIFICATION_TABS,
  RECENT_DAYS,
  daysAgo,
  getDemoEntries,
  getDemoProjects,
  groupByDay,
  timeLabel,
  type NotificationEntry,
  type NotificationTab,
  type ProjectOption,
} from './notificationData';
import styles from './NotificationCenter.module.css';

const ALL = 'all';

export type NotificationCenterProps = {
  /** 알림 목록 (최신순). 없으면 시연용 더미 */
  items?: NotificationEntry[];
  /** 프로젝트 필터 선택지 */
  projects?: ProjectOption[];
  /** '오늘 · 어제'를 정하는 기준 시각 (ISO). 없으면 시연용 기준 시각 */
  now?: string;
  /** 지금 탭. 넘기지 않으면 안에서 기억해요 (주소에 남기려면 tab + onTabChange) */
  tab?: NotificationTab;
  onTabChange?: (tab: NotificationTab) => void;
  /** 알림을 눌렀을 때. 누르면 읽음으로 바뀌어요 */
  onOpen?: (item: NotificationEntry) => void;
  /** 읽음으로 바뀐 알림들 (한 개 누름 · 모두 읽음). DB 저장 연결용 */
  onMarkRead?: (ids: string[]) => void;
  /** 오른쪽 위 알림 설정 버튼 */
  onOpenSettings?: () => void;
};

/**
 * 왼쪽 아바타. 보낸 사람이 있으면 그 사람 사진(없으면 첫 글자, 배경은 팀 색),
 * 보낸 사람이 없으면 팀 첫 글자, 마감 리마인드(시스템 알림)는 ⏰ (내 태스크 > 요청 탭과 같은 규칙)
 */
function ItemAvatar({ item }: { item: NotificationEntry }) {
  // 보낸 사람 없는 리마인드 = 시스템이 보낸 마감 알림
  const system = !item.actor && item.category === 'reminder';
  const initial = system ? '⏰' : (item.actor?.name ?? item.team?.name ?? '?').slice(0, 1);
  return (
    <Avatar
      size="medium"
      initial={initial}
      src={!system ? (item.actor?.avatarUrl ?? undefined) : undefined}
      className={!system && item.team ? styles[item.team.accent] : undefined}
    />
  );
}

function Item({ item, onOpen }: { item: NotificationEntry; onOpen: () => void }) {
  return (
    <li>
      <button type="button" className={styles.item} data-read={item.read || undefined} onClick={onOpen}>
        <ItemAvatar item={item} />
        <span className={styles.itemBody}>
          <span className={styles.meta}>
            {item.team && (
              <>
                <Badge size="small" type={`team-${item.team.accent}`}>
                  {item.team.name}
                </Badge>
                <Icon name="chevron-right" size={16} className={styles.metaChevron} />
              </>
            )}
            <span>{NOTIFICATION_TAB_LABEL[item.category]}</span>
          </span>
          <span className={styles.message}>{item.message}</span>
        </span>
        <time className={styles.time} dateTime={item.createdAt}>
          {timeLabel(item.createdAt)}
        </time>
        {!item.read && (
          <span className={styles.dot}>
            <span className={styles.srOnly}>안 읽음</span>
          </span>
        )}
      </button>
    </li>
  );
}

/**
 * 알림센터 콘텐츠 영역 (Figma `알림센터` node 895:18176 · 빈 화면 895:19089).
 * 사이드바는 바깥(AppLayout)이 그려요. 목록은 지난 7일만 먼저 보여주고, 그 전 알림은 '지난 7일 이전 알림 보기'로 펼쳐요.
 */
export function NotificationCenter({
  items: itemsProp,
  projects = getDemoProjects(),
  now: nowProp = DEMO_NOW,
  tab: tabProp,
  onTabChange,
  onOpen,
  onMarkRead,
  onOpenSettings,
}: NotificationCenterProps) {
  const [items, setItems] = useState(() => itemsProp ?? getDemoEntries());
  const [tabState, setTabState] = useState<NotificationTab>('all');
  const tab = tabProp ?? tabState;
  const [project, setProject] = useState(ALL);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showOlder, setShowOlder] = useState(false);
  const now = Date.parse(nowProp);

  const markRead = (ids: string[]) => {
    const targets = ids.filter((id) => items.some((n) => n.id === id && !n.read));
    if (targets.length === 0) return;
    setItems((list) => list.map((n) => (targets.includes(n.id) ? { ...n, read: true } : n)));
    onMarkRead?.(targets);
  };

  // 프로젝트 필터는 탭 숫자에도 반영돼요
  const inProject = useMemo(() => items.filter((n) => project === ALL || n.team?.id === project), [items, project]);
  const unreadCount = (t: NotificationTab) => inProject.filter((n) => !n.read && (t === 'all' || n.category === t)).length;
  const totalUnread = items.filter((n) => !n.read).length;

  const visible = inProject.filter((n) => (tab === 'all' || n.category === tab) && (!unreadOnly || !n.read));
  const recent = visible.filter((n) => daysAgo(n.createdAt, now) < RECENT_DAYS);
  const older = visible.filter((n) => daysAgo(n.createdAt, now) >= RECENT_DAYS);
  const shown = showOlder ? visible : recent;
  const groups = groupByDay(shown, now);
  const projectName = project === ALL ? '모든 프로젝트' : (projects.find((p) => p.id === project)?.name ?? '모든 프로젝트');

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>알림</h1>
          <p className={styles.subtitle} role="status">
            {totalUnread > 0 ? `읽지 않은 알림이 ${totalUnread}개 있어요` : '모든 알림을 읽었어요'}
          </p>
        </div>
        <Button
          variant="neutral-outlined"
          size="small"
          disabled={totalUnread === 0}
          onClick={() => markRead(items.filter((n) => !n.read).map((n) => n.id))}
        >
          모두 읽음
        </Button>
        <Button variant="neutral-outlined" size="small" icon="bell-settings" aria-label="알림 설정" onClick={onOpenSettings} />
      </header>

      <div className={styles.toolbar}>
        <div className={styles.tabs}>
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTabState(v as NotificationTab);
              onTabChange?.(v as NotificationTab);
            }}
            aria-label="알림 종류"
          >
            {NOTIFICATION_TABS.map((t) => (
              <TabItem key={t} value={t}>
                {NOTIFICATION_TAB_LABEL[t]}
                {/* 지금 탭은 빨간 배지, 나머지는 회색 배지. 안 읽은 알림이 없으면(0) 숨겨요 (다른 화면 탭과 같게 · Figma는 0도 표시) */}
                {unreadCount(t) > 0 && (
                  <Badge size="small" shape="pill" type={t === tab ? 'critical-solid' : 'neutral-weak'}>
                    {formatCount(unreadCount(t))}
                  </Badge>
                )}
              </TabItem>
            ))}
          </Tabs>
        </div>
        <DropdownMenu
          align="end"
          width={195}
          trigger={
            <FilterButton applied={project !== ALL} aria-label={`프로젝트: ${projectName}`}>
              {projectName}
            </FilterButton>
          }
        >
          <MenuRadioGroup value={project} onValueChange={setProject}>
            <MenuRadioItem value={ALL} label="모든 프로젝트" />
            {projects.map((p) => (
              <MenuRadioItem key={p.id} value={p.id} label={p.name} />
            ))}
          </MenuRadioGroup>
        </DropdownMenu>
        <Chip size="large" selected={unreadOnly} aria-pressed={unreadOnly} onClick={() => setUnreadOnly((v) => !v)}>
          안 읽은 알람만 표시
        </Chip>
      </div>

      <section className={styles.list} aria-label="알림 목록">
        {groups.length === 0 ? (
          <div className={styles.empty}>
            <Icon name="bell" size={36} />
            <h2>
              {items.length === 0 ? '새 알림이 없어요' : older.length > 0 ? '지난 7일 동안 온 알림이 없어요' : '조건에 맞는 알림이 없어요'}
            </h2>
            <p>
              {items.length === 0
                ? '팀원의 요청이나 마감 리마인드가 오면 여기에 모여요.'
                : older.length > 0
                  ? '그 전 알림은 아래에서 볼 수 있어요.'
                  : '다른 탭이나 프로젝트를 골라 보세요.'}
            </p>
          </div>
        ) : (
          groups.map((g) => (
            <div key={g.label} className={styles.group}>
              <h2 className={styles.day}>{g.label}</h2>
              <ul className={styles.items}>
                {g.items.map((n) => (
                  <Item
                    key={n.id}
                    item={n}
                    onOpen={() => {
                      markRead([n.id]);
                      onOpen?.({ ...n, read: true });
                    }}
                  />
                ))}
              </ul>
            </div>
          ))
        )}
        {!showOlder && older.length > 0 && (
          <button type="button" className={styles.older} onClick={() => setShowOlder(true)}>
            지난 7일 이전 알림 보기
          </button>
        )}
      </section>
    </div>
  );
}

export default NotificationCenter;
