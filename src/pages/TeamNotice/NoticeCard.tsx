import { useId } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import type { Notice, NoticeFile, NoticeMember } from './noticeData';
import { formatFileMeta, formatNoticeDateTime } from './noticeFormat';
import styles from './NoticeCard.module.css';

export type NoticeCardProps = {
  notice: Notice;
  /** 작성자·확인 현황에 쓰는 팀원 목록 */
  members: NoticeMember[];
  /** 지금 보는 사람 */
  currentUserId: string;
  /** 가장 최근 공지면 '최신' 뱃지 */
  latest?: boolean;
  /** 수정·고정·삭제 메뉴를 보여줄지 (작성자·팀장) */
  canManage?: boolean;
  onEdit?: (notice: Notice) => void;
  onTogglePin?: (notice: Notice) => void;
  onDelete?: (notice: Notice) => void;
  onConfirm?: (notice: Notice) => void;
};

/** Figma `Notice / Card` (node 1099:32073). 상단 고정이면 제목이 Heading1(28), 아니면 Heading4(20) */
export function NoticeCard({
  notice,
  members,
  currentUserId,
  latest = false,
  canManage = false,
  onEdit,
  onTogglePin,
  onDelete,
  onConfirm,
}: NoticeCardProps) {
  const titleId = useId();
  const author = members.find((m) => m.id === notice.authorId);
  const authorName = author?.name ?? '알 수 없음';

  return (
    <article className={styles.card} data-pinned={notice.pinned || undefined} aria-labelledby={titleId}>
      {(notice.pinned || latest || canManage) && (
        <div className={styles.top}>
          {notice.pinned && <Icon name="pin" fill size={24} className={styles.pin} aria-label="상단 고정" role="img" />}
          {latest && <Badge type="brand-weak">최신</Badge>}
          <span className={styles.spacer} />
          {canManage && (
            <DropdownMenu
              width={180}
              align="end"
              trigger={
                <button type="button" className={styles.more} aria-label={`'${notice.title}' 공지 더보기`}>
                  <Icon name="more" size={24} />
                </button>
              }
            >
              <MenuItem label="수정하기" onSelect={() => onEdit?.(notice)} />
              <MenuItem label={notice.pinned ? '상단 고정 해제' : '상단에 고정'} onSelect={() => onTogglePin?.(notice)} />
              <MenuItem label={<span className={styles.danger}>삭제하기</span>} onSelect={() => onDelete?.(notice)} />
            </DropdownMenu>
          )}
        </div>
      )}

      <h3 id={titleId} className={styles.title}>
        {notice.title}
      </h3>

      <div className={styles.meta}>
        <Avatar size="small" initial={authorName.charAt(0)} src={author?.avatarUrl ?? undefined} />
        <strong className={styles.author}>{authorName}</strong>
        <time className={styles.time} dateTime={notice.updatedAt ?? notice.createdAt}>
          {formatNoticeDateTime(notice.createdAt)}
          {notice.updatedAt && ' · 수정됨'}
        </time>
      </div>

      <hr className={styles.divider} />

      <p className={styles.body}>{notice.body}</p>

      {notice.files.length > 0 && (
        <ul className={styles.files}>
          {notice.files.map((file) => (
            <li key={file.id}>
              <NoticeFileRow file={file} />
            </li>
          ))}
        </ul>
      )}

      {notice.requestConfirm && (
        <ReadReceipt notice={notice} members={members} currentUserId={currentUserId} onConfirm={onConfirm} />
      )}
    </article>
  );
}

/** Figma `Notice / File Row` (node 1105:32662). onRemove가 있으면 ×(작성 팝업), 없으면 다운로드 */
export function NoticeFileRow({ file, onRemove }: { file: NoticeFile; onRemove?: () => void }) {
  // 받을 수 있는 파일은 줄 전체가 다운로드 링크예요 (오른쪽 아이콘은 표시만)
  if (!onRemove && file.url) {
    return (
      <a className={`${styles.file} ${styles.fileLink}`} href={file.url} download={file.name} aria-label={`${file.name} 다운로드`}>
        <span className={styles.fileIcon} aria-hidden>
          <Icon name="document" size={24} />
        </span>
        <span className={styles.fileInfo}>
          <strong>{file.name}</strong>
          <small>{formatFileMeta(file)}</small>
        </span>
        <span className={styles.fileAction} aria-hidden>
          <Icon name="download" size={16} />
        </span>
      </a>
    );
  }
  return (
    <div className={styles.file}>
      <span className={styles.fileIcon} aria-hidden>
        <Icon name="document" size={24} />
      </span>
      <span className={styles.fileInfo}>
        <strong>{file.name}</strong>
        <small>{formatFileMeta(file)}</small>
      </span>
      {onRemove ? (
        <button type="button" className={styles.fileAction} onClick={onRemove} aria-label={`${file.name} 삭제`}>
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </div>
  );
}

/** Figma `Notice / Read Receipt` (node 1099:30863). 확인 전 · 모두 확인 */
function ReadReceipt({
  notice,
  members,
  currentUserId,
  onConfirm,
}: {
  notice: Notice;
  members: NoticeMember[];
  currentUserId: string;
  onConfirm?: (notice: Notice) => void;
}) {
  const confirmed = new Set([notice.authorId, ...notice.confirmedBy]);
  const total = members.length;
  const count = members.filter((m) => confirmed.has(m.id)).length;
  const allDone = count === total;
  const iConfirmed = confirmed.has(currentUserId);
  const waiting = members.filter((m) => !confirmed.has(m.id)).map((m) => m.name);

  return (
    <div className={styles.receipt}>
      <hr className={styles.divider} />
      <div className={styles.receiptRow}>
        <div
          className={styles.receiptStatus}
          title={waiting.length ? `아직 확인 안 함: ${waiting.join(', ')}` : undefined}
        >
          <span className={styles.stack} aria-hidden>
            {members.map((m) => (
              <Avatar
                key={m.id}
                size="small"
                initial={m.name.charAt(0)}
                src={m.avatarUrl ?? undefined}
                className={styles.stackAvatar}
                data-waiting={!confirmed.has(m.id) || undefined}
              />
            ))}
          </span>
          {allDone ? (
            <span className={styles.receiptDone}>{total}명 모두 확인했어요</span>
          ) : (
            <strong className={styles.receiptCount}>
              {total}명 중 {count}명이 확인했어요
            </strong>
          )}
        </div>
        <span className={styles.spacer} />
        {iConfirmed ? (
          <span className={styles.confirmed}>
            <Icon name="check" size={16} />
            확인함
          </span>
        ) : (
          <span className={styles.confirmAction}>
            <span className={styles.hint}>확인하면 팀장에게 알림이 가요</span>
            <Button variant="brand-solid" size="small" onClick={() => onConfirm?.(notice)}>
              확인했어요
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}
