import { useMemo, useState } from 'react';
import { Calendar, MonthGrid, type MonthGridBar } from '../../../components/Calendar/Calendar';
import { dayToIso, formatYearMonth, monthStart } from '../../../components/Calendar/calendarDay';
import { CheckboxIcon, DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../../components/Dropdown/Dropdown';
import { FilterButton } from '../../../components/FilterButton/FilterButton';
import { milestoneLabel } from '../../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../../lib/accentColor';
import { NOW, createLocalEvent, createMilestones, getMyMilestones, getMyTeams } from '../../../mocks/queries';
import { guessMilestoneType } from '../../ProjectStart/generateMilestones';
import { ScheduleCreatePopup } from '../../TeamProjectHome/ScheduleCreatePopup';
import { ToastBar } from '../../../components/ToastBar/ToastBar';
import { kstDay } from '../myTasksOverview';
import styles from './ScheduleTab.module.css';

export type ScheduleTabProps = {
  /** 오늘 기준 시각 (기본 NOW) */
  now?: string;
};

/**
 * 나의 태스크 > 나의 일정 탭 (Figma 454:18407).
 * 내 팀들의 마일스톤을 월간 캘린더에 기간 막대로 보여줘요. 막대에 팀 이름을 붙이고, 색은 팀 accent 색이에요.
 */
export function ScheduleTab({ now = NOW }: ScheduleTabProps) {
  const today = kstDay(now);
  const [month, setMonth] = useState(() => monthStart(today));
  const [project, setProject] = useState('all');
  const [showMilestones, setShowMilestones] = useState(true);

  const teams = useMemo(() => getMyTeams(), []);
  /** 칸의 '+'로 연 새로 만들기 팝업 (day = 시작일 처음 값). key는 열 때마다 새로 */
  const [editor, setEditor] = useState<{ day: number; key: number } | null>(null);
  /** 새로 만든 마일스톤 · 일정이 생기면 다시 그려요 */
  const [version, setVersion] = useState(0);
  /** 새로 만든 일정(화면에만 있는). 막대로 같이 보여줘요 */
  const [added, setAdded] = useState<MonthGridBar[]>([]);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const bars = useMemo<MonthGridBar[]>(() => {
    const events = added.filter((bar) => project === 'all' || bar.id.startsWith(project + ':'));
    if (!showMilestones) return events;
    return [...getMyMilestones().flatMap((milestone) => {
      const team = teams.find((t) => t.id === milestone.teamId);
      if (!team || (project !== 'all' && project !== team.id)) return [];
      // 여러 팀이 섞이니 "팀이름 / 유형 / 이름"으로 팀 이름까지 보여줘요 (막대 색도 팀 accent)
      return [{
        id: milestone.id, start: kstDay(milestone.startAt), end: kstDay(milestone.endAt),
        label: milestoneLabel(milestone), team: team.name, flag: true, style: accentStyle(team.accent),
      }];
    }), ...events];
    // version: 새 마일스톤을 만들면 getMyMilestones()를 다시 읽어요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teams, project, showMilestones, added, version]);

  const projectLabel = project === 'all' ? '프로젝트 전체' : (teams.find((t) => t.id === project)?.name ?? '프로젝트 전체');

  return (
    <Calendar
      aria-label="나의 일정"
      title={formatYearMonth(month)}
      onPrev={() => setMonth((m) => monthStart(m, -1))}
      onNext={() => setMonth((m) => monthStart(m, 1))}
      onToday={() => setMonth(monthStart(today))}
      actions={
        <>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              className={styles.checkboxInput}
              checked={showMilestones}
              onChange={(e) => setShowMilestones(e.target.checked)}
            />
            <CheckboxIcon checked={showMilestones} size={20} className={styles.checkboxIcon} />
            마일스톤 표시
          </label>
          <DropdownMenu trigger={<FilterButton>{projectLabel}</FilterButton>} align="end" width={200}>
            <MenuRadioGroup value={project} onValueChange={setProject}>
              <MenuRadioItem value="all" label="프로젝트 전체" />
              {teams.map((t) => (
                <MenuRadioItem key={t.id} value={t.id} label={t.name} />
              ))}
            </MenuRadioGroup>
          </DropdownMenu>
        </>
      }
    >
      <MonthGrid month={month} today={today} bars={bars} onAddDay={(day) => setEditor({ day, key: Date.now() })} />
      {editor && (
        <ScheduleCreatePopup
          key={editor.key}
          today={dayToIso(today)}
          initialDate={dayToIso(editor.day)}
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          // 프로젝트 필터로 한 팀만 보고 있으면 그 팀을 먼저 골라 둬요
          initialTeamId={project !== 'all' ? project : undefined}
          onClose={() => setEditor(null)}
          onSave={async (event, teamId) => {
            const team = teams.find((t) => t.id === teamId);
            if (!team) return;
            if (event.kind === 'milestone') {
              // 마일스톤은 DB에 저장 (팀 프로젝트 화면에도 보여요)
              await createMilestones(team.id, [{ type: event.milestoneType ?? guessMilestoneType(event.title), name: event.title,
                startDate: event.startAt, endDate: event.endAt ?? event.startAt }]);
              if (!showMilestones) setShowMilestones(true);
              setVersion((v) => v + 1);
            } else {
              const created = createLocalEvent(team.id, { title: event.title, startDate: event.startAt, endDate: event.endAt ?? event.startAt });
              setAdded((list) => [...list, { id: `${team.id}:${created.id}`, start: kstDay(created.startAt), end: kstDay(created.endAt ?? created.startAt),
                label: created.title, team: team.name, style: accentStyle(team.accent) }]);
            }
            setMonth(monthStart(kstDay(event.startAt + 'T00:00:00+09:00')));
            setToast({ message: `${team.name}에 ${event.kind === 'milestone' ? '마일스톤' : '일정'}을 추가했어요`, key: Date.now() });
          }}
        />
      )}
      <ToastBar key={toast?.key} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </Calendar>
  );
}

export default ScheduleTab;
