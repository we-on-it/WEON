import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/Icon/Icon';
import { milestoneLabel } from '../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../lib/accentColor';
import type { ProjectEvent } from './projectData';
import styles from './ScheduleEventPopover.module.css';

const WIDTH = 360;
const GAP = 8;
const MARGIN = 16;

/** '2026-11-21…' → '11/21' */
const monthDay = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
/** 시각이 있는 일정이면 'HH:MM' (하루 종일 · 0시는 없음) */
const timeOf = (event: ProjectEvent) =>
  !event.allDay && event.startAt.includes('T') && event.startAt.slice(11, 16) !== '00:00' ? event.startAt.slice(11, 16) : '';

export type ScheduleEventPopoverProps = {
  event: ProjectEvent;
  /** 누른 막대. 이 옆에 붙여 띄우고, 닫히면 여기로 포커스를 돌려요 */
  anchor: HTMLElement;
  teamName?: string;
  teamAccent?: string;
  onClose: () => void;
  /** 연필. 없으면 숨겨요 (마일스톤은 타임라인에서 끌어 기간을 바꿔요) */
  onEdit?: () => void;
  /** 휴지통. 없으면 숨겨요 */
  onDelete?: () => void;
};

/**
 * Figma `Calendar / Event Popover` (1179:44724 일정 · 1179:44725 마일스톤).
 * 캘린더 · 타임라인 막대를 누르면 그 옆에 떠요. 바깥을 누르거나 Esc로 닫혀요
 */
export function ScheduleEventPopover({ event, anchor, teamName, teamAccent, onClose, onEdit, onDelete }: ScheduleEventPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const milestone = event.kind === 'milestone';
  const accent = accentStyle(teamAccent ?? event.color);
  const end = event.endAt ?? event.startAt;
  const time = timeOf(event);
  const when = milestone || end.slice(0, 10) !== event.startAt.slice(0, 10)
    ? `${monthDay(event.startAt)} – ${monthDay(end)}`
    : monthDay(event.startAt);

  // 막대 오른쪽에 (모자라면 왼쪽, 그래도 모자라면 아래) · 화면 밖으로 나가지 않게
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const h = ref.current?.offsetHeight ?? 220;
      let left = r.right + GAP;
      if (left + WIDTH > window.innerWidth - MARGIN) left = r.left - GAP - WIDTH;
      let top = r.top;
      if (left < MARGIN) {
        left = Math.min(Math.max(MARGIN, r.left), window.innerWidth - MARGIN - WIDTH);
        top = r.bottom + GAP;
      }
      top = Math.min(Math.max(MARGIN, top), window.innerHeight - MARGIN - h);
      setPos({ left, top });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor]);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const down = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !anchor.contains(target)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        anchor.focus();
      }
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [anchor, onClose]);

  const title = milestone && event.milestoneType ? milestoneLabel({ type: event.milestoneType, name: event.title }) : event.title;

  return createPortal(
    <div
      ref={ref}
      className={styles.popover}
      role="dialog"
      aria-label={`${title} ${milestone ? '마일스톤' : '일정'}`}
      style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}
    >
      <div className={styles.actions}>
        {onEdit && (
          <button type="button" className={styles.action} onClick={onEdit} aria-label="수정">
            <Icon name="edit" size={24} />
          </button>
        )}
        {onDelete && (
          <button type="button" className={styles.action} onClick={onDelete} aria-label="삭제">
            <Icon name="trash" size={24} />
          </button>
        )}
        <button type="button" className={styles.action} onClick={() => { onClose(); anchor.focus(); }} aria-label="닫기">
          <Icon name="close" size={24} />
        </button>
      </div>
      <div className={styles.content}>
        <div className={styles.titleRow}>
          {milestone ? (
            <Icon name="flag" size={20} fill className={styles.flag} />
          ) : (
            <span className={styles.swatch} style={{ background: accent.color }} aria-hidden />
          )}
          <h3 className={styles.title}>{title}</h3>
        </div>
        <p className={styles.when}>
          <Icon name={milestone ? 'calendar' : 'time'} size={16} />
          <span>{when}</span>
          {time && <span>{time}</span>}
        </p>
        {teamName && (
          <span className={styles.team} style={{ background: accent.background }}>
            {teamName}
          </span>
        )}
        {!milestone && event.memo && <p className={styles.memo}>{event.memo}</p>}
      </div>
    </div>,
    document.body,
  );
}

export default ScheduleEventPopover;
