import { useMemo, useState } from 'react';
import { Calendar, MonthGrid, type MonthGridBar } from '../../../components/Calendar/Calendar';
import { dayToIso, formatYearMonth, monthStart } from '../../../components/Calendar/calendarDay';
import { CheckboxIcon, DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../../components/Dropdown/Dropdown';
import { FilterButton } from '../../../components/FilterButton/FilterButton';
import { milestoneLabel } from '../../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../../lib/accentColor';
import { NOW, createEvent, deleteEvent, deleteMilestone, getMilestoneTasks, getMyTeams, getTeamEvents, getTeamMilestones, getUser, kstDateString, moveEvent, updateEvent, updateMilestoneDates } from '../../../mocks/queries';
import type { ProjectEvent } from '../../TeamProjectHome/projectData';
import { useScheduleOverlays } from '../../TeamProjectHome/useScheduleOverlays';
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
  /** 추가 · 수정 · 옮기기 · 삭제 뒤 다시 그려요 (가짜 DB 배열을 다시 읽어요) */
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  /** 여기서 새로 만든 일정 id. 나의 일정은 원래 마일스톤만 보여서, 새로 만든 일정만 같이 보여줘요 */
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const notify = (message: string) => setToast({ message, key: Date.now() });

  /** 캘린더 막대 + 팝오버에 넘길 일정 (막대 id로 찾아요) */
  const items = useMemo(() => {
    const list: { bar: MonthGridBar; event: ProjectEvent; teamId: string }[] = [];
    for (const team of teams) {
      if (project !== 'all' && project !== team.id) continue;
      if (showMilestones) {
        for (const m of getTeamMilestones(team.id)) {
          // 여러 팀이 섞이니 "팀이름 / 유형 / 이름"으로 팀 이름까지 보여줘요 (막대 색도 팀 accent)
          list.push({ teamId: team.id,
            bar: { id: m.id, start: kstDay(m.startAt), end: kstDay(m.endAt), label: milestoneLabel(m), team: team.name, flag: true, style: accentStyle(team.accent), movable: true },
            event: { id: m.id, kind: 'milestone', title: m.name, milestoneType: m.type, startAt: kstDateString(m.startAt), endAt: kstDateString(m.endAt), allDay: true, color: team.accent } });
        }
      }
      for (const e of getTeamEvents(team.id).filter((x) => addedIds.includes(x.id))) {
        list.push({ teamId: team.id,
          bar: { id: e.id, start: kstDay(e.startAt), end: kstDay(e.endAt ?? e.startAt), label: e.title, team: team.name, style: accentStyle(team.accent), movable: true },
          event: { ...e, kind: 'event', color: team.accent } });
      }
    }
    return list;
    // version: 추가 · 수정 · 옮기기 · 삭제 뒤 가짜 DB를 다시 읽어요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teams, project, showMilestones, addedIds, version]);
  const bars = useMemo(() => items.map((item) => item.bar), [items]);
  const teamInfo = (teamId: string) => {
    const t = teams.find((x) => x.id === teamId);
    return t && { id: t.id, name: t.name, accent: t.accent };
  };
  const kindName = (event: ProjectEvent) => (event.kind === 'milestone' ? '마일스톤' : '일정');

  /** 일정 팝오버 · 일정 추가 / 수정 팝업 · 삭제 확인 (Figma Calendar Popup) */
  const { openItem, openAdd, overlays } = useScheduleOverlays({
    today: dayToIso(today),
    teams: teams.map((t) => ({ id: t.id, name: t.name, accent: t.accent })),
    teamOf: (event) => teamInfo(items.find((item) => item.event.id === event.id)?.teamId ?? ''),
    milestoneTasks: (id) => getMilestoneTasks(id).map((t) => `${t.title} · ${getUser(t.assigneeId)?.name ?? '담당자 없음'}`),
    onAdd: async (teamId, input) => {
      const created = await createEvent(teamId, input);
      setAddedIds((ids) => [...ids, created.id]);
      setMonth(monthStart(kstDay(created.startAt)));
      notify(`${teamInfo(teamId)?.name ?? ''}에 일정을 추가했어요`);
    },
    onUpdate: async (event, input) => {
      if (!event.id) return;
      await updateEvent(event.id, input);
      refresh();
      notify('일정을 수정했어요');
    },
    onDelete: async (event) => {
      if (!event.id) return;
      if (event.kind === 'milestone') await deleteMilestone(event.id);
      else await deleteEvent(event.id);
      refresh();
      notify(`${kindName(event)}을 삭제했어요`);
    },
  });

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
      <MonthGrid
        month={month}
        today={today}
        bars={bars}
        onAddDay={(day) => openAdd(dayToIso(day), project !== 'all' ? project : undefined)}
        onBarClick={(id, element, point) => {
          const item = items.find((x) => x.bar.id === id);
          if (item) openItem(item.event, element, point);
        }}
        onBarMove={async (id, days) => {
          const item = items.find((x) => x.bar.id === id);
          try {
            if (item?.event.kind === 'milestone') {
              // 마일스톤은 시작 · 끝을 같은 날 수만큼 (타임라인에서 끈 것과 같아요)
              const shift = (iso: string) => dayToIso(kstDay(iso + 'T12:00:00+09:00') + days);
              const pending = updateMilestoneDates(id, shift(item.event.startAt), shift(item.event.endAt ?? item.event.startAt));
              refresh();
              await pending;
            } else {
              const pending = moveEvent(id, days);
              refresh();
              await pending;
            }
          } catch {
            notify(item?.event.kind === 'milestone' ? '마일스톤 기간을 저장하지 못했어요. 다시 시도해 주세요.' : '일정을 옮기지 못했어요. 다시 시도해 주세요.');
          }
          refresh();
        }}
      />
      {overlays}
      <ToastBar key={toast?.key} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </Calendar>
  );
}

export default ScheduleTab;
