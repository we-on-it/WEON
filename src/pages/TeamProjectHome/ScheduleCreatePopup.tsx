import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { DateField } from '../../components/DateField/DateField';
import { parseIsoDate, toIsoDate } from '../../components/DateField/dateUtils';
import { MILESTONE_TYPES, MILESTONE_TYPE_LABEL, type MilestoneTypeValue } from '../../components/MilestoneChip/MilestoneChip';
import { Popup } from '../../components/Popup/Popup';
import { Select, SelectItem } from '../../components/Select/Select';
import type { ProjectEvent } from './projectData';
import styles from './ProjectSchedule.module.css';

export type ScheduleCreatePopupProps = {
  /** 오늘 (한국 날짜 'YYYY-MM-DD'). 날짜 고르기 달력의 오늘 표시 */
  today: string;
  /** 시작일 · 종료일 처음 값 (한국 날짜). 캘린더에서 고른 날 또는 지금 보고 있는 날 */
  initialDate: string;
  /**
   * 넘기면 맨 위에 '팀 프로젝트' 칸이 생겨요 (나의 태스크 > 나의 일정처럼 여러 팀이 섞인 곳).
   * 팀 프로젝트 안에서는 넘기지 않아요 (그 팀으로 정해져 있어요)
   */
  teams?: { id: string; name: string }[];
  /** 팀 프로젝트 칸의 처음 값 (없으면 첫 팀) */
  initialTeamId?: string;
  onClose: () => void;
  /** [저장]. teams를 넘겼으면 고른 팀 id도 같이 줘요. 실패하면 Promise를 실패시켜 주세요 (팝업에 알려요) */
  onSave: (event: ProjectEvent, teamId?: string) => void | Promise<void>;
};

/**
 * 일정 · 마일스톤 새로 만들기 팝업. 팀 프로젝트 > 전체 일정(타임라인 · 캘린더)과 나의 태스크 > 나의 일정에서 같이 써요.
 * 저장에 성공하면 onClose까지 불러요. 쓰는 쪽에서 열 때마다 key를 바꿔 주면 입력값이 처음 값으로 돌아가요
 */
export function ScheduleCreatePopup({ today, initialDate, teams, initialTeamId, onClose, onSave }: ScheduleCreatePopupProps) {
  const [teamId, setTeamId] = useState(initialTeamId ?? teams?.[0]?.id ?? '');
  const [kind, setKind] = useState<'event' | 'milestone'>('event');
  const [type, setType] = useState<MilestoneTypeValue>('production');
  const [start, setStart] = useState<Date | null>(parseIsoDate(initialDate));
  const [end, setEnd] = useState<Date | null>(parseIsoDate(initialDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const todayDate = parseIsoDate(today) ?? undefined;

  return (
    <Popup open title="새로 만들기" onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving || !start || !end || (teams && !teamId)) return;
          const title = String(new FormData(e.currentTarget).get('title')).trim();
          const startAt = toIsoDate(start), endAt = toIsoDate(end);
          if (!title || endAt < startAt) return;
          setSaving(true);
          setError('');
          try {
            await onSave({ title, kind, startAt, endAt, allDay: true, milestoneType: kind === 'milestone' ? type : undefined },
              teams ? teamId : undefined);
          } catch {
            setError('저장하지 못했어요. 다시 시도해 주세요.');
            return;
          } finally {
            setSaving(false);
          }
          onClose();
        }}
      >
        {teams && (
          <div className={styles.selectField}>
            <span id="schedule-new-team">팀 프로젝트</span>
            <Select className={styles.select} aria-labelledby="schedule-new-team" value={teamId} onValueChange={setTeamId}
              placeholder="팀 프로젝트를 골라 주세요">
              {teams.map((team) => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}
            </Select>
          </div>
        )}
        <div className={styles.selectField}>
          <span id="schedule-new-kind">종류</span>
          <Select className={styles.select} aria-labelledby="schedule-new-kind" value={kind}
            onValueChange={(v) => setKind(v === 'milestone' ? 'milestone' : 'event')}>
            <SelectItem value="event">일정</SelectItem>
            <SelectItem value="milestone">마일스톤</SelectItem>
          </Select>
        </div>
        {kind === 'milestone' && (
          <div className={styles.selectField}>
            <span id="schedule-new-type">유형</span>
            <Select className={styles.select} aria-labelledby="schedule-new-type" value={type}
              onValueChange={(v) => setType(v as MilestoneTypeValue)}>
              {MILESTONE_TYPES.map((t) => <SelectItem key={t} value={t}>{MILESTONE_TYPE_LABEL[t]}</SelectItem>)}
            </Select>
          </div>
        )}
        <label>이름<input name="title" required pattern=".*\S.*" /></label>
        <DateField label="시작일" value={start} today={todayDate} onChange={(d) => {
          setStart(d);
          if (end && end < d) setEnd(d);
        }} />
        <DateField label="종료일" value={end} minDate={start} today={todayDate} onChange={setEnd} />
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <Button type="submit" disabled={saving || (!!teams && !teamId)}>저장</Button>
      </form>
    </Popup>
  );
}

export default ScheduleCreatePopup;
