import { useMemo, useState } from 'react';
import { Avatar } from '../../../components/Avatar/Avatar';
import { Badge, type BadgeType } from '../../../components/Badge/Badge';
import { Button } from '../../../components/Button/Button';
import { Chip } from '../../../components/Chip/Chip';
import { getMyRequests, getTeam, getUser } from '../../../mocks/queries';
import type { ID, Notification, NotificationType } from '../../../mocks/types';
import { TeamBadge } from '../TeamBadge';
import { formatRequestTime } from '../myTasksOverview';
import styles from './RequestsTab.module.css';
import { track } from '../../../lib/analytics';

type RequestType = Extract<
  NotificationType,
  'revision_request' | 'report_request' | 'nudge' | 'deadline_reminder' | 'deadline_extension' | 'comment'
>;

/** 오른쪽 버튼이 하는 일 */
type ActionKind = 'resubmit' | 'report' | 'view' | 'reply';

/** 종류별 라벨 배지 색 · 오른쪽 버튼 (Figma 454:18667) */
const REQUEST_META: Record<
  RequestType,
  { label: string; badge: BadgeType; action: string; actionKind: ActionKind; primary: boolean }
> = {
  revision_request: { label: '수정 요청', badge: 'critical-weak', action: '재제출', actionKind: 'resubmit', primary: true },
  report_request: { label: '보고 요청', badge: 'brand-weak', action: '진행 보고', actionKind: 'report', primary: true },
  nudge: { label: '찌르기', badge: 'warning-weak', action: '진행 보고', actionKind: 'report', primary: false },
  deadline_reminder: { label: '리마인드', badge: 'neutral-weak', action: '태스크 보기', actionKind: 'view', primary: false },
  deadline_extension: { label: '마감 연기', badge: 'team-teal', action: '태스크 보기', actionKind: 'view', primary: false },
  comment: { label: '댓글', badge: 'neutral-weak', action: '답글', actionKind: 'reply', primary: false },
};

const FILTERS: { key: string; label: string; types: RequestType[] | null }[] = [
  { key: 'all', label: '전체', types: null },
  { key: 'revision', label: '피드백 · 수정 요청', types: ['revision_request'] },
  { key: 'report', label: '보고 요청', types: ['report_request'] },
  { key: 'nudge', label: '찌르기', types: ['nudge'] },
  { key: 'reminder', label: '리마인드', types: ['deadline_reminder'] },
  { key: 'extension', label: '마감 연기', types: ['deadline_extension'] },
  { key: 'comment', label: '댓글', types: ['comment'] },
];

const isRequestType = (t: NotificationType): t is RequestType => t in REQUEST_META;

/**
 * 왼쪽 아바타. 보낸 사람이 있으면 그 사람 첫 글자, 없으면 팀 첫 글자,
 * 마감 리마인드(시스템 알림)는 ⏰. 배경은 팀 색이에요.
 */
function RequestAvatar({ n, unread }: { n: Notification; unread: boolean }) {
  const team = n.teamId ? getTeam(n.teamId) : undefined;
  const actor = n.actorId ? getUser(n.actorId) : undefined;
  const system = n.type === 'deadline_reminder';
  const initial = system ? '⏰' : (actor?.name ?? team?.name ?? '?').slice(0, 1);
  return (
    <Avatar
      size="medium"
      initial={initial}
      src={!system ? (actor?.avatarUrl ?? undefined) : undefined}
      dot={unread}
      className={!system && team ? styles[team.accent] : undefined}
      aria-label={unread ? '안 읽음' : undefined}
    />
  );
}

/**
 * 요청 문구. ‘태스크 이름’ 부분을 누르면 그 태스크 상세로 가요.
 * 태스크가 없거나 문구에 ‘ ’가 없으면 그냥 글자로 보여줘요.
 */
function RequestMessage({ n, onTaskOpen }: { n: Notification; onTaskOpen: () => void }) {
  const match = n.taskId ? /‘([^’]+)’/.exec(n.message) : null;
  if (!match) return <>{n.message}</>;
  const before = n.message.slice(0, match.index);
  const after = n.message.slice(match.index + match[0].length);
  return (
    <>
      {before}‘
      <button type="button" className={styles.taskLink} onClick={onTaskOpen}>
        {match[1]}
      </button>
      ’{after}
    </>
  );
}

export type RequestsTabProps = {
  /** 이 화면에서 읽음 처리한 알림 id. 처음 받아온 read 값과 합쳐서 봐요 */
  readIds: ReadonlySet<ID>;
  /** 알림을 읽음으로 바꿀 때 */
  onMarkRead: (ids: ID[]) => void;
  /** 태스크 보기 · 답글 */
  onTaskSelect?: (taskId: ID) => void;
  /** 재제출 — 결과물 제출 화면으로 */
  onRequestSubmit?: (taskId: ID) => void;
  /** 진행 보고 (보고 요청 · 찌르기) */
  onReportProgress?: (taskId: ID) => void;
};

/** 나의 태스크 > 나에게 온 요청 탭 (Figma 454:18667) */
export function RequestsTab({ readIds, onMarkRead, onTaskSelect, onRequestSubmit, onReportProgress }: RequestsTabProps) {
  const [filter, setFilter] = useState('all');
  const requests = useMemo(() => getMyRequests(), []);

  const isUnread = (n: Notification) => !n.read && !readIds.has(n.id);
  const unreadIds = requests.filter(isUnread).map((n) => n.id);
  const types = FILTERS.find((f) => f.key === filter)?.types;
  const visible = requests.filter((n) => isRequestType(n.type) && (!types || types.includes(n.type)));

  const handleAction = (n: Notification, kind: ActionKind) => {
    track('request_action', { kind, type: n.type, was_unread: isUnread(n) });
    if (isUnread(n)) onMarkRead([n.id]);
    if (!n.taskId) return;
    if (kind === 'resubmit') onRequestSubmit?.(n.taskId);
    else if (kind === 'report') onReportProgress?.(n.taskId);
    else onTaskSelect?.(n.taskId);
  };

  return (
    <section className={styles.card} aria-label="나에게 온 요청">
      <div className={styles.top}>
        <div className={styles.filters} role="group" aria-label="요청 종류">
          {FILTERS.map((f) => (
            <Chip key={f.key} size="large" selected={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <Button
          variant="neutral-ghost"
          size="xsmall"
          className={styles.markAll}
          disabled={unreadIds.length === 0}
          onClick={() => onMarkRead(unreadIds)}
        >
          모두 읽음
        </Button>
      </div>

      {visible.length === 0 ? (
        <p className={styles.empty}>받은 요청이 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {visible.map((n) => {
            const meta = REQUEST_META[n.type as RequestType];
            const unread = isUnread(n);
            return (
              <li key={n.id} className={[styles.item, !unread && styles.read].filter(Boolean).join(' ')}>
                <RequestAvatar n={n} unread={unread} />
                <div className={styles.body}>
                  <div className={styles.badges}>
                    <Badge size="large" type={meta.badge}>
                      {meta.label}
                    </Badge>
                    <TeamBadge teamId={n.teamId} />
                  </div>
                  <p className={styles.message}>
                    <RequestMessage n={n} onTaskOpen={() => handleAction(n, 'view')} />
                  </p>
                  {n.detail && <p className={styles.detail}>{n.detail}</p>}
                </div>
                <div className={styles.side}>
                  <time className={styles.time} dateTime={n.createdAt}>
                    {formatRequestTime(n.createdAt)}
                  </time>
                  {n.taskId && (
                    <Button
                      variant={meta.primary ? 'neutral-solid' : 'neutral-weak'}
                      onClick={() => handleAction(n, meta.actionKind)}
                    >
                      {meta.action}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default RequestsTab;
