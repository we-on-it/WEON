import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import { TextArea } from '../../components/TextArea/TextArea';
import { track } from '../../lib/analytics';
import { isAiMetaReply, streamAiTask } from '../../lib/aiTask';
import { CURRENT_USER_ID } from '../../mocks/db';
import { getUser } from '../../mocks/queries';
import type { CommentKind, TaskComment } from '../../mocks/types';
import aiIconUrl from '../../assets/icons/16/ai.svg?url';
import { formatUpdatedAgo } from '../MyTasks/myTasksOverview';
import { Checkbox } from '../Settings/controls';
import styles from './TaskDetail.module.css';

export type CommentPanelProps = {
  /** 최신 순 */
  comments: TaskComment[];
  /** AI가 말투를 다듬을 때 함께 넘기는 태스크 제목 */
  taskTitle: string;
  now: string;
  /** 댓글 달기. 실패하면 Error를 던져 주세요 (쓴 글을 남겨 둬요) */
  onSend: (body: string, kind: CommentKind) => Promise<void>;
  /** 내가 쓴 댓글 지우기. 실패하면 Error를 던져 주세요 */
  onDelete: (commentId: string) => Promise<void>;
};

/** 다듬기 상태. waiting은 첫 글자가 오기 전 (그동안 스켈레톤) */
type Polish =
  | { state: 'idle' }
  | { state: 'loading'; text: string; waiting: boolean }
  | { state: 'ready'; text: string };

/** 다듬을 게 없거나(failed=false) 다듬지 못했을 때 입력 버튼 아래에 띄우는 안내 */
type PolishNotice = { message: string; failed: boolean } | null;

/**
 * 댓글 패널 (Figma 893:23192). 최신 댓글이 위. '수정 요청'으로 보내면 담당자에게 수정 요청 알림이 가요.
 * '보내기'는 쓴 글을 바로 보내요. 'AI로 다듬기'를 누르면 AI(ai-task의 comment)가 말투를 다듬은 글을 보여 주고,
 * 그 글로 보낼지 원문 그대로 보낼지 골라요.
 */
export function CommentPanel({ comments, taskTitle, now, onSend, onDelete }: CommentPanelProps) {
  const [body, setBody] = useState('');
  const [revision, setRevision] = useState(false);
  const [polish, setPolish] = useState<Polish>({ state: 'idle' });
  const [notice, setNotice] = useState<PolishNotice>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  /** 삭제를 확인하는 댓글 */
  const [deleting, setDeleting] = useState<TaskComment | null>(null);
  const [removing, setRemoving] = useState(false);
  const abort = useRef<AbortController | null>(null);

  // 패널이 사라지면 다듬던 것을 멈춰요
  useEffect(() => () => abort.current?.abort(), []);

  const reset = () => {
    abort.current?.abort();
    abort.current = null;
    setPolish({ state: 'idle' });
    setNotice(null);
  };

  const send = async (text: string, polished: boolean) => {
    setSending(true);
    setError('');
    try {
      await onSend(text, revision ? 'revision_request' : 'comment');
      track('task_comment_send', { revision, polished });
      setBody('');
      setRevision(false);
      reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : '댓글을 남기지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSending(false);
    }
  };

  /** AI로 다듬기 → AI가 다듬은 글 받기 */
  const startPolish = async () => {
    const original = body.trim();
    if (!original || polish.state === 'loading') return;
    const controller = new AbortController();
    abort.current = controller;
    setError('');
    setNotice(null);
    setPolish({ state: 'loading', text: '', waiting: true });
    try {
      const text = (
        await streamAiTask(
          'comment',
          { title: taskTitle, text: original },
          (partial) => setPolish({ state: 'loading', text: partial.trimStart(), waiting: false }),
          controller.signal,
        )
      ).trim();
      if (controller.signal.aborted) return;
      if (!text || text === original || isAiMetaReply(text)) {
        // 다듬을 게 없거나 AI가 댓글 대신 되묻는 글을 쓰면 제안 상자 없이 평소 입력으로 돌아가요
        setPolish({ state: 'idle' });
        setNotice({ message: 'AI가 다듬을 부분을 찾지 못했어요.', failed: false });
        return;
      }
      setPolish({ state: 'ready', text });
    } catch {
      if (controller.signal.aborted) return;
      setPolish({ state: 'idle' });
      setNotice({ message: '말투를 다듬지 못했어요. 잠시 후 다시 시도해 주세요.', failed: true });
    } finally {
      if (abort.current === controller) abort.current = null;
    }
  };

  return (
    <section id="comments" className={styles.panel} aria-labelledby="comment-title">
      <div className={styles.panelHead}>
        <h2 id="comment-title" className={styles.panelTitle}>
          댓글
        </h2>
        <Badge type="neutral-weak" size="small">
          {comments.length}
        </Badge>
      </div>

      {comments.map((c) => {
        const author = c.authorId ? getUser(c.authorId) : undefined;
        const name = author?.name ?? '팀원';
        return (
          <article key={c.id} className={styles.comment}>
            <div className={styles.commentHead}>
              <Avatar size="small" initial={name.charAt(0)} src={author?.avatarUrl ?? undefined} />
              <span className={styles.commentAuthor}>{name}</span>
              <span className={styles.caption}>{formatUpdatedAgo(c.createdAt, now)}</span>
              {c.kind === 'revision_request' && (
                <Badge type="critical-weak" size="small">
                  수정 요청
                </Badge>
              )}
              {c.authorId === CURRENT_USER_ID && (
                <button type="button" className={styles.commentDelete} onClick={() => setDeleting(c)} aria-label="댓글 삭제">
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
            <p className={styles.commentBody}>{c.body}</p>
          </article>
        );
      })}

      <div className={styles.composer}>
        <TextArea
          value={body}
          onChange={(event) => {
            setBody(event.target.value);
            if (polish.state !== 'idle' || notice) reset();
          }}
          placeholder="댓글 남기기"
          aria-label="댓글"
          maxLength={1000}
          readOnly={sending}
        />
        {polish.state === 'idle' && (
          <div className={styles.composerActions}>
            <label className={styles.revisionCheck}>
              <Checkbox checked={revision} onCheckedChange={setRevision} label="수정 요청" />
              <span>수정 요청</span>
            </label>
            <div className={styles.composerButtons}>
              <Button
                size="small"
                variant="neutral-weak"
                className={styles.aiButton}
                icon={<span className={styles.aiIcon} style={{ ['--ai-icon' as string]: `url("${aiIconUrl}")` }} aria-hidden />}
                disabled={!body.trim() || sending || (notice !== null && !notice.failed)}
                onClick={startPolish}
                aria-label="댓글 말투 AI로 다듬기"
              >
                <span className={styles.aiLabel}>AI로 다듬기</span>
              </Button>
              <Button size="small" disabled={!body.trim() || sending} onClick={() => send(body.trim(), false)}>
                보내기
              </Button>
            </div>
          </div>
        )}
        {polish.state !== 'idle' && (
          <div className={styles.suggestion} aria-live="polite">
            <Badge type="ai" size="small" className={styles.suggestionBadge}>
              AI 제안
            </Badge>
            {polish.state === 'loading' && polish.waiting && (
              <SkeletonGroup label="말투를 다듬는 중">
                <Skeleton height={14} />
                <Skeleton width="60%" height={14} />
              </SkeletonGroup>
            )}
            {(polish.state === 'ready' || (polish.state === 'loading' && !polish.waiting)) && (
              <TextArea
                value={polish.text}
                onChange={(event) => setPolish({ state: 'ready', text: event.target.value })}
                placeholder="AI 제안"
                aria-label="AI 제안 고치기"
                maxLength={1000}
                readOnly={polish.state === 'loading' || sending}
              />
            )}
            <div className={styles.suggestionActions}>
              <Button
                size="small"
                variant="neutral-weak"
                disabled={sending}
                onClick={() => {
                  abort.current?.abort();
                  send(body.trim(), false);
                }}
              >
                원문 그대로 보내기
              </Button>
              <Button
                size="small"
                disabled={polish.state !== 'ready' || !polish.text.trim() || sending}
                onClick={() => polish.state === 'ready' && send(polish.text.trim(), true)}
              >
                이대로 보내기
              </Button>
            </div>
          </div>
        )}
        {notice && polish.state === 'idle' && (
          <p className={notice.failed ? styles.formError : styles.caption} aria-live="polite">
            {notice.message}
          </p>
        )}
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
      </div>

      <Popup
        open={deleting !== null}
        size="small"
        title="댓글 삭제"
        onClose={() => !removing && setDeleting(null)}
        actions={
          <>
            <Button variant="neutral-weak" disabled={removing} onClick={() => setDeleting(null)}>
              취소
            </Button>
            <Button
              variant="critical-solid"
              disabled={removing}
              onClick={async () => {
                if (!deleting) return;
                setRemoving(true);
                setError('');
                try {
                  await onDelete(deleting.id);
                  track('task_comment_delete', { revision: deleting.kind === 'revision_request' });
                } catch (e) {
                  setError(e instanceof Error ? e.message : '댓글을 삭제하지 못했어요. 다시 시도해 주세요.');
                } finally {
                  setRemoving(false);
                  setDeleting(null);
                }
              }}
            >
              삭제하기
            </Button>
          </>
        }
      >
        댓글을 삭제할까요? 삭제한 댓글은 되돌릴 수 없어요.
      </Popup>
    </section>
  );
}

export default CommentPanel;
