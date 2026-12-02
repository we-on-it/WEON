import { useId, useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { DatePicker } from '../../components/DateField/DatePicker';
import { parseIsoDate, startOfDay, toIsoDate } from '../../components/DateField/dateUtils';
import { FieldHeader } from '../../components/Field/Field';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { Select, SelectItem } from '../../components/Select/Select';
import { TextInput } from '../../components/TextInput/TextInput';
import { accentStyle } from '../../lib/accentColor';
import type { EventInput } from '../../mocks/queries';
import styles from './ScheduleEventModal.module.css';

/** 30분 간격 + 23:59. 맨 위 '하루 종일'은 시각 없는 일정 */
const ALL_DAY = 'all-day';
const TIMES = [
  ...Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`),
  '23:59',
];
/** '2026-11-21' → '11/21' (Figma 표기) */
const monthDay = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${m}/${d}`;
};

export type ScheduleEventValues = EventInput & { teamId: string };

export type ScheduleEventModalProps = {
  /** add = '일정 추가'(취소 · 추가), edit = '일정 수정'(삭제하기 · 취소 · 저장하기) */
  mode: 'add' | 'edit';
  /** 팀 칩. 팀 프로젝트 안에서는 그 팀 하나만 넘겨요 (골라져 있어요). 수정할 때는 팀을 바꿀 수 없어요 */
  teams: { id: string; name: string; accent?: string }[];
  /** 처음 값. 캘린더에서 고른 날 · 수정할 일정 */
  initial: Partial<ScheduleEventValues> & { date: string };
  /** 오늘 (한국 날짜). 날짜 고르기 달력의 오늘 표시 */
  today: string;
  onClose: () => void;
  /** [추가] · [저장하기]. 실패하면 Promise를 실패시켜 주세요 (팝업에 알려요). 성공하면 팝업을 닫아요 */
  onSubmit: (values: ScheduleEventValues) => Promise<void>;
  /** [삭제하기] (수정일 때). 확인 팝업은 쓰는 쪽이 띄워요 */
  onDelete?: () => void;
};

/**
 * Figma `Calendar / Event Modal` (1179:44726 추가 · 1179:44727 수정).
 * 팀 · 제목 · 날짜 · 시간 · 메모. 쓰는 곳: 전체 일정 · 나의 일정의 일정 추가(+ · 새로 만들기)와 일정 팝오버 > 수정
 */
export function ScheduleEventModal({ mode, teams, initial, today, onClose, onSubmit, onDelete }: ScheduleEventModalProps) {
  const ids = { team: useId(), title: useId(), date: useId(), time: useId(), memo: useId() };
  const [teamId, setTeamId] = useState(initial.teamId ?? (teams.length === 1 ? teams[0].id : ''));
  const [title, setTitle] = useState(initial.title ?? '');
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time === undefined ? '11:00' : (initial.time ?? ALL_DAY));
  const [memo, setMemo] = useState(initial.memo ?? '');
  const [dateOpen, setDateOpen] = useState(false);
  const dateRef = useRef<HTMLButtonElement>(null);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = mode === 'edit';
  const shownTeams = editing ? teams.filter((t) => t.id === teamId) : teams;
  const missing = { team: !teamId, title: !title.trim() };
  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify([teamId, title, date, time, memo]);
  const [initialSnapshot] = useState(snapshot);
  const timeOptions = time === ALL_DAY || TIMES.includes(time) ? TIMES : [...TIMES, time].sort();

  const submit = async () => {
    setTried(true);
    if (saving || missing.team || missing.title) return;
    setSaving(true);
    setError('');
    try {
      await onSubmit({ teamId, title: title.trim(), date, time: time === ALL_DAY ? null : time, memo: memo.trim() || null });
      onClose();
    } catch {
      setError(editing ? '일정을 저장하지 못했어요. 다시 시도해 주세요.' : '일정을 추가하지 못했어요. 다시 시도해 주세요.');
      setSaving(false);
    }
  };

  return (
    <Popup
      open
      className={styles.popup}
      title={editing ? '일정 수정' : '일정 추가'}
      onClose={onClose}
      closeOnDimClick={snapshot === initialSnapshot}
      dimClickMessage="작성 중인 일정이 있어요. 닫으려면 취소를 눌러 주세요."
    >
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className={styles.fields}>
          <div className={styles.field}>
            <FieldHeader label="팀" htmlFor={ids.team} indicator="required" />
            <div className={styles.teams} role="radiogroup" id={ids.team} aria-label="팀">
              {shownTeams.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  role="radio"
                  aria-checked={team.id === teamId}
                  className={styles.team}
                  style={{ background: accentStyle(team.accent).background, ['--team-ring' as string]: accentStyle(team.accent).color }}
                  onClick={() => !editing && setTeamId(team.id)}
                  disabled={editing}
                >
                  {team.name}
                </button>
              ))}
            </div>
            {tried && missing.team && <p className={styles.error}>팀을 골라 주세요.</p>}
          </div>

          <div className={styles.field}>
            <FieldHeader label="제목" htmlFor={ids.title} indicator="required" />
            <TextInput
              id={ids.title}
              className={styles.filled}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 팀 회의, 중간 점검"
              maxLength={50}
              invalid={tried && missing.title}
              autoFocus={!editing}
            />
            {tried && missing.title && <p className={styles.error}>제목을 입력해 주세요.</p>}
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <FieldHeader label="날짜" htmlFor={ids.date} indicator="required" />
              <button
                type="button"
                ref={dateRef}
                id={ids.date}
                className={`${styles.filled} ${styles.box}`}
                aria-haspopup="dialog"
                aria-expanded={dateOpen}
                onClick={() => setDateOpen((o) => !o)}
              >
                <span>{monthDay(date)}</span>
                <Icon name="chevron-down" size={16} />
              </button>
              {dateOpen && (
                <DatePicker
                  aria-label="날짜 선택"
                  anchorRef={dateRef}
                  value={parseIsoDate(date)}
                  today={startOfDay(parseIsoDate(today) ?? new Date())}
                  onSelect={(d) => {
                    setDate(toIsoDate(d));
                    setDateOpen(false);
                    dateRef.current?.focus();
                  }}
                  onClose={(reason) => {
                    setDateOpen(false);
                    if (reason === 'escape') dateRef.current?.focus();
                  }}
                />
              )}
            </div>
            <div className={styles.field}>
              <FieldHeader label="시간" htmlFor={ids.time} indicator="required" />
              <Select id={ids.time} className={`${styles.filled} ${styles.select}`} value={time} onValueChange={setTime}>
                <SelectItem value={ALL_DAY}>하루 종일</SelectItem>
                {timeOptions.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>

          <div className={styles.field}>
            <FieldHeader label="메모" htmlFor={ids.memo} />
            <TextInput
              id={ids.memo}
              className={styles.filled}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="간략한 메모를 작성해주세요"
              maxLength={100}
            />
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>

        <div className={styles.footer}>
          {editing && onDelete && (
            <Button type="button" variant="critical-weak" onClick={onDelete} disabled={saving}>
              삭제하기
            </Button>
          )}
          <span className={styles.spacer} />
          <Button type="button" variant="neutral-outlined" className={styles.cancel} onClick={onClose} disabled={saving}>
            취소
          </Button>
          <Button type="submit" disabled={saving}>
            {editing ? '저장하기' : '추가'}
          </Button>
        </div>
      </form>
    </Popup>
  );
}

export default ScheduleEventModal;
