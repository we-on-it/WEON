import { useMemo, useState } from 'react';
import { Calendar, MonthGrid, type MonthGridBar } from '../../../components/Calendar/Calendar';
import { formatYearMonth, monthStart } from '../../../components/Calendar/calendarDay';
import { CheckboxIcon, DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../../components/Dropdown/Dropdown';
import { FilterButton } from '../../../components/FilterButton/FilterButton';
import { milestoneLabel } from '../../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../../lib/accentColor';
import { NOW, getMyMilestones, getMyTeams } from '../../../mocks/queries';
import { kstDay } from '../myTasksOverview';
import styles from './ScheduleTab.module.css';

export type ScheduleTabProps = {
  /** 오늘 기준 시각 (기본 NOW) */
  now?: string;
};

/**
 * 나의 태스크 > 나의 일정 탭 (Figma 454:18407).
 * 내 팀들의 마일스톤을 월간 캘린더에 기간 막대로 보여줘요. 막대 색은 팀 accent 색이에요.
 */
export function ScheduleTab({ now = NOW }: ScheduleTabProps) {
  const today = kstDay(now);
  const [month, setMonth] = useState(() => monthStart(today));
  const [project, setProject] = useState('all');
  const [showMilestones, setShowMilestones] = useState(true);

  const teams = useMemo(() => getMyTeams(), []);
  const bars = useMemo<MonthGridBar[]>(() => {
    if (!showMilestones) return [];
    return getMyMilestones().flatMap((milestone) => {
      const team = teams.find((t) => t.id === milestone.teamId);
      if (!team || (project !== 'all' && project !== team.id)) return [];
      // 표기는 모든 화면 공통 "유형 / 이름". 팀은 막대 색(팀 accent)과 툴팁으로 구분해요
      const label = milestoneLabel(milestone);
      return [{
        id: milestone.id, start: kstDay(milestone.startAt), end: kstDay(milestone.endAt),
        label, flag: true, title: `${team.name} · ${label}`, style: accentStyle(team.accent),
      }];
    });
  }, [teams, project, showMilestones]);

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
      <MonthGrid month={month} today={today} bars={bars} />
    </Calendar>
  );
}

export default ScheduleTab;
