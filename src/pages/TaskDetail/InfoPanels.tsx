import { useState } from 'react';
import { Icon } from '../../components/Icon/Icon';
import { MILESTONE_TYPE_LABEL } from '../../components/MilestoneChip/MilestoneChip';
import { StatusChip, type TaskStatusValue } from '../../components/StatusChip/StatusChip';
import { shortLink } from '../../mocks/taskDetailQueries';
import type { Activity, AttachmentSource, ID, Milestone, TaskAttachment, TeamDocument } from '../../mocks/types';
import { DocumentViewPopup } from './DocumentViewPopup';
import { formatMonthDay } from '../MyTasks/myTasksOverview';
import { formatStamp } from './format';
import styles from './TaskDetail.module.css';

/** 진행 기록 한 줄 문구 */
function historyText(a: Activity): string {
  switch (a.kind) {
    case 'task_created':
      return '태스크 생성';
    case 'task_status_changed':
      return `상태 ${a.detail ?? '변경'}`;
    case 'task_submitted':
      return a.detail ? `결과물 제출 · ${a.detail}` : '결과물 제출';
    case 'document_uploaded':
      return `‘${a.title}’ 문서 등록`;
    default:
      return a.detail ?? '태스크 수정';
  }
}

/** 점 색: 맨 위(최신)는 brand, 상태 · 수정은 warning, 나머지는 회색 */
const dotTone = (a: Activity, index: number) =>
  index === 0 ? 'brand' : a.kind === 'task_status_changed' || a.kind === 'task_updated' ? 'warning' : undefined;

/** 진행 기록 패널 (Figma 893:23164). 이 태스크의 활동 기록, 최신 순 */
export function HistoryPanel({ history }: { history: Activity[] }) {
  return (
    <section className={styles.panel} aria-labelledby="history-title">
      <div className={styles.panelHead}>
        <h2 id="history-title" className={styles.panelTitle}>
          진행 기록
        </h2>
      </div>
      {history.length === 0 ? (
        <p className={styles.empty}>아직 기록이 없어요.</p>
      ) : (
        <ol className={styles.historyList}>
          {history.map((a, index) => (
            <li key={a.id} className={styles.historyRow}>
              <span className={styles.dot} data-tone={dotTone(a, index)} aria-hidden />
              <time className={styles.historyTime} dateTime={a.createdAt}>
                {formatStamp(a.createdAt)}
              </time>
              <span className={styles.historyProgress}>{a.progress == null ? '—' : `${a.progress}%`}</span>
              <span className={styles.historyText} title={historyText(a)}>
                {historyText(a)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const SOURCE_LABEL: Record<AttachmentSource, string> = {
  report: '중간 결과물',
  submission: '결과물',
  request: '요청자 첨부',
};

/**
 * 첨부 파일 패널 (Figma 893:23220). 파일 업로드는 없어요.
 * 외부 링크는 새 탭으로, 자료실 문서는 이 화면에서 읽기 전용으로 열려요.
 */
export function AttachmentPanel({ attachments, documents }: { attachments: TaskAttachment[]; documents: TeamDocument[] }) {
  const [viewing, setViewing] = useState<TeamDocument | null>(null);
  return (
    <section className={styles.panel} aria-labelledby="attachment-title">
      <div className={styles.panelHead}>
        <h2 id="attachment-title" className={styles.panelTitle}>
          첨부 파일
        </h2>
      </div>
      {attachments.length === 0 ? (
        <p className={styles.empty}>진행 상황을 보고할 때 링크를 넣으면 여기에 모여요.</p>
      ) : (
        <ul className={styles.links}>
          {attachments.map((f) => {
            const source = <span className={styles.linkSource}>({SOURCE_LABEL[f.source]})</span>;
            if (f.url !== null)
              return (
                <li key={f.id}>
                  <a className={styles.link} href={f.url} target="_blank" rel="noreferrer noopener">
                    <Icon name="arrow-up-right" size={16} />
                    <span className={styles.linkText}>{f.label ?? shortLink(f.url)}</span>
                    {source}
                  </a>
                </li>
              );
            const doc = documents.find((d) => d.id === f.documentId);
            return (
              <li key={f.id}>
                <button
                  type="button"
                  className={`${styles.link} ${styles.docLink}`}
                  onClick={() => doc && setViewing(doc)}
                  disabled={!doc}
                  title={doc ? undefined : '자료실에서 찾을 수 없는 문서예요'}
                >
                  <Icon name="document" size={16} />
                  <span className={styles.linkText}>{doc?.title ?? f.label ?? '자료실 문서'}</span>
                  {source}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <DocumentViewPopup document={viewing} onClose={() => setViewing(null)} />
    </section>
  );
}

/** 마일스톤 기간으로 본 진행 단계 (시작 전 · 진행 중 · 완료) */
function milestonePhase(m: Milestone, now: string): TaskStatusValue {
  const t = Date.parse(now);
  if (t < Date.parse(m.startAt)) return 'todo';
  if (t > Date.parse(m.endAt)) return 'done';
  return 'in_progress';
}

/**
 * 마일스톤 정보 패널 (Figma 893:23226). 팀 마일스톤을 시작 순으로 보여 주고,
 * 이 태스크가 속한 마일스톤은 크게 · 진행 단계 칩과 함께 보여줘요.
 */
export function MilestonePanel({ milestones, currentId, now }: { milestones: Milestone[]; currentId: ID; now: string }) {
  return (
    <section className={styles.panel} aria-labelledby="milestone-title">
      <div className={styles.panelIntro}>
        <h2 id="milestone-title" className={styles.panelTitle}>
          마일스톤 정보
        </h2>
        <p className={styles.intro}>일정과 태스크 단계를 바탕으로 추천된 마일스톤이에요.</p>
      </div>
      <ol className={styles.milestones}>
        {milestones.map((m) => {
          const current = m.id === currentId;
          return (
            <li key={m.id} className={styles.milestone} data-current={current || undefined} aria-current={current || undefined}>
              <div className={styles.milestoneHead}>
                <span className={styles.dot} aria-hidden />
                <span className={styles.milestoneType}>{MILESTONE_TYPE_LABEL[m.type]}</span>
                {current && <StatusChip status={milestonePhase(m, now)} />}
              </div>
              <div className={styles.milestoneDetail}>
                <span className={styles.milestoneDates}>
                  {formatMonthDay(m.startAt)} — {formatMonthDay(m.endAt)}
                </span>
                <span>{m.name}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
