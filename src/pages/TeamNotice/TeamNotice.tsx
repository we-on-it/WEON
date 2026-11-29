import { useId, useState } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import {
  demoNoticeMembers,
  demoNoticeNow,
  demoNotices,
  demoNoticeUserId,
  type Notice,
  type NoticeMember,
} from './noticeData';
import { NoticeCard } from './NoticeCard';
import { NoticeEditor, type NoticeDraft } from './NoticeEditor';
import { formatTimelineDate } from './noticeFormat';
import styles from './TeamNotice.module.css';

export type TeamNoticeProps = {
  /** 공지 목록. 넘기면 바깥이 상태를 가져요 (controlled) */
  notices?: Notice[];
  /** notices를 안 넘길 때 처음 보여줄 목록. 기본: 시연용 데이터 */
  defaultNotices?: Notice[];
  /** 공지가 바뀔 때 (작성·수정·고정·삭제·확인). 저장 연결은 여기에 */
  onNoticesChange?: (next: Notice[]) => void;
  /** 팀원 목록 (작성자 표시 · 확인 현황) */
  members?: NoticeMember[];
  /** 지금 보는 사람 */
  currentUserId?: string;
  /** 공지 쓰기·수정·고정·삭제 권한. 기본: 팀장만 */
  canManage?: boolean;
  /** 기준 시각 ('최신' 뱃지 계산). 기본: 시연용 현재 시각 */
  now?: string;
  /** '‹ 홈으로 돌아가기'를 눌렀을 때. 생략하면 그 줄을 숨겨요 */
  onBack?: () => void;
  className?: string;
};

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** 고정 먼저, 그다음 최신 순 */
const sortNotices = (list: Notice[]) =>
  [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.createdAt) - Date.parse(a.createdAt));

/**
 * 팀 공지 콘텐츠 영역 (Figma `팀 공지` 섹션 node 895:20254).
 * 사이드바·프로젝트 탭은 바깥 화면(TeamProjectHome)이 그리고, 이 컴포넌트는 그 안의 내용만 그려요.
 */
export function TeamNotice({
  notices: noticesProp,
  defaultNotices = demoNotices,
  onNoticesChange,
  members = demoNoticeMembers,
  currentUserId = demoNoticeUserId,
  canManage,
  now = demoNoticeNow,
  onBack,
  className,
}: TeamNoticeProps) {
  const titleId = useId();
  const [noticesState, setNoticesState] = useState<Notice[]>(defaultNotices);
  const notices = noticesProp ?? noticesState;
  const [editing, setEditing] = useState<Notice | 'new' | null>(null);
  const [deleted, setDeleted] = useState<{ notice: Notice; key: number } | null>(null);

  const manage = canManage ?? members.find((m) => m.id === currentUserId)?.role === 'leader';

  const commit = (next: Notice[]) => {
    if (noticesProp === undefined) setNoticesState(next);
    onNoticesChange?.(next);
  };
  const update = (id: string, patch: Partial<Notice>) => commit(notices.map((n) => (n.id === id ? { ...n, ...patch } : n)));

  const sorted = sortNotices(notices);
  // 가장 최근에 올라온 공지 하나가 일주일 안이면 '최신'
  const newest = [...notices].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  const latestId = newest && Date.parse(now) - Date.parse(newest.createdAt) < WEEK ? newest.id : undefined;

  const save = (draft: NoticeDraft) => {
    const stamp = new Date(Date.parse(now) + (Date.now() - openedAt)).toISOString();
    if (editing === 'new') {
      commit([{ id: crypto.randomUUID(), authorId: currentUserId, createdAt: stamp, confirmedBy: [], ...draft }, ...notices]);
    } else if (editing) {
      update(editing.id, { ...draft, updatedAt: stamp });
    }
    setEditing(null);
  };

  const remove = (notice: Notice) => {
    commit(notices.filter((n) => n.id !== notice.id));
    setDeleted({ notice, key: Date.now() });
  };

  const undoRemove = () => {
    if (!deleted) return;
    commit([...notices, deleted.notice]);
    setDeleted(null);
  };

  return (
    <section className={[styles.view, className].filter(Boolean).join(' ')} aria-labelledby={titleId}>
      {onBack && (
        <button type="button" className={styles.back} onClick={onBack}>
          <Icon name="chevron-left" size={24} />
          홈으로 돌아가기
        </button>
      )}

      <div className={styles.content}>
        <div className={styles.titleRow}>
          <h2 id={titleId} className={styles.title}>
            전체 공지
          </h2>
          {notices.length > 0 && (
            <Badge type="neutral-solid" shape="pill">
              {notices.length}
            </Badge>
          )}
          <span className={styles.spacer} />
          {manage && (
            <Button variant="neutral-solid" size="small" onClick={() => setEditing('new')}>
              + 공지 쓰기
            </Button>
          )}
        </div>

        {sorted.length === 0 ? (
          <div className={styles.empty}>
            <Icon name="document" fill size={36} />
            <p className={styles.emptyTitle}>아직 등록된 공지가 없어요.</p>
            <p className={styles.emptyText}>팀원 모두가 알아야 할 일정이나 규칙을 공지로 남겨 보세요.</p>
          </div>
        ) : (
          <ol className={styles.timeline}>
            {sorted.map((notice, index) => (
              <li key={notice.id} className={styles.item} data-latest={index === 0 || undefined}>
                <div className={styles.rail} aria-hidden>
                  <span className={styles.dot} />
                  <span className={styles.date}>{formatTimelineDate(notice.createdAt)}</span>
                  {index < sorted.length - 1 && <span className={styles.line} />}
                </div>
                <div className={styles.cardSlot}>
                  <NoticeCard
                    notice={notice}
                    members={members}
                    currentUserId={currentUserId}
                    latest={notice.id === latestId}
                    canManage={manage}
                    onEdit={setEditing}
                    onTogglePin={(n) => update(n.id, { pinned: !n.pinned })}
                    onDelete={remove}
                    onConfirm={(n) => update(n.id, { confirmedBy: [...new Set([...n.confirmedBy, currentUserId])] })}
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      <NoticeEditor
        open={editing !== null}
        notice={editing === 'new' || editing === null ? undefined : editing}
        onClose={() => setEditing(null)}
        onSubmit={save}
      />

      <ToastBar
        key={deleted?.key}
        open={deleted !== null}
        message="공지를 삭제했어요"
        undo
        onUndo={undoRemove}
        onClose={() => setDeleted(null)}
      />
    </section>
  );
}

// 시연용 시각이 흐르도록: 화면을 연 뒤 지난 시간만큼 기준 시각에 더해요
const openedAt = Date.now();

export default TeamNotice;
