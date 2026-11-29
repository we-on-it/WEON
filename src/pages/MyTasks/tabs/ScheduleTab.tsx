import { useMemo, useState, type CSSProperties } from 'react';
import { Button } from '../../../components/Button/Button';
import { CheckboxIcon, DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../../components/Dropdown/Dropdown';
import { FilterButton } from '../../../components/FilterButton/FilterButton';
import { Icon } from '../../../components/Icon/Icon';
import { milestoneLabel } from '../../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../../lib/accentColor';
import { NOW, getMyMilestones, getMyTeams } from '../../../mocks/queries';
import type { Milestone, Team } from '../../../mocks/types';
import { kstDay } from '../myTasksOverview';
import styles from './ScheduleTab.module.css';

const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 날짜 번호 → Date (getUTC*로 읽으면 KST 날짜) */
const toDate = (day: number) => new Date(day * DAY_MS);
/** day가 속한 달(+offset)의 1일 날짜 번호 */
const monthStart = (day: number, offset = 0) => {
  const d = toDate(day);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1) / DAY_MS;
};
/** 일요일 = 0 (1970-01-01은 목요일) */
const weekdayOf = (day: number) => (day + 4) % 7;
const isoDate = (day: number) => toDate(day).toISOString().slice(0, 10);

/* 막대 배치: 날짜 줄(top 7 + 20) 아래 34부터 20px 막대를 24 간격으로 쌓아요 */
const BAR_TOP = 34;
const BAR_STEP = 24;
const WEEK_MIN_HEIGHT = 128;

type Bar = { milestone: Milestone; team: Team; start: number; end: number };
/** fromPrev: 지난주에서 이어짐 · toNext: 다음 주로 이어짐 */
type Segment = { bar: Bar; col: number; span: number; lane: number; fromPrev: boolean; toNext: boolean };

/** 한 주(first ~ first+6)에 걸치는 막대 조각. 먼저 시작하고 긴 것부터 빈 줄(lane)에 넣어요 */
function layoutWeek(bars: Bar[], first: number): { segments: Segment[]; lanes: number } {
  const last = first + 6;
  const pieces = bars
    .filter((b) => b.end >= first && b.start <= last)
    .map((bar) => {
      const from = Math.max(bar.start, first);
      const to = Math.min(bar.end, last);
      return { bar, col: from - first, span: to - from + 1, fromPrev: bar.start < first, toNext: bar.end > last };
    })
    .sort((a, b) => a.col - b.col || b.span - a.span);

  const laneEnds: number[] = []; // 줄마다 마지막으로 찬 칸
  const segments = pieces.map((p) => {
    let lane = laneEnds.findIndex((endCol) => endCol < p.col);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = p.col + p.span - 1;
    return { ...p, lane };
  });
  return { segments, lanes: laneEnds.length };
}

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
  const bars = useMemo<Bar[]>(() => {
    if (!showMilestones) return [];
    return getMyMilestones().flatMap((milestone) => {
      const team = teams.find((t) => t.id === milestone.teamId);
      if (!team || (project !== 'all' && project !== team.id)) return [];
      return [{ milestone, team, start: kstDay(milestone.startAt), end: kstDay(milestone.endAt) }];
    });
  }, [teams, project, showMilestones]);

  const first = month - weekdayOf(month);
  const weekCount = Math.ceil((monthStart(month, 1) - first) / 7);
  const monthDate = toDate(month);
  const projectLabel = project === 'all' ? '프로젝트 전체' : (teams.find((t) => t.id === project)?.name ?? '프로젝트 전체');

  return (
    <section className={styles.panel} aria-label="나의 일정">
      <div className={styles.toolbar}>
        <h2 className={styles.month}>
          {monthDate.getUTCFullYear()}년 {monthDate.getUTCMonth() + 1}월
        </h2>
        <div className={styles.nav}>
          <Button variant="neutral-ghost" size="xsmall" icon="chevron-left" aria-label="이전 달" onClick={() => setMonth((m) => monthStart(m, -1))} />
          <Button variant="neutral-ghost" size="xsmall" icon="chevron-right" aria-label="다음 달" onClick={() => setMonth((m) => monthStart(m, 1))} />
        </div>
        <Button variant="neutral-weak" size="xsmall" onClick={() => setMonth(monthStart(today))}>
          오늘
        </Button>

        <div className={styles.filters}>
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
        </div>
      </div>

      <div className={styles.weekdays} aria-hidden>
        {WEEKDAYS.map((w, i) => (
          <span key={w} data-weekday={i}>
            {w}
          </span>
        ))}
      </div>

      <div className={styles.grid} role="grid" aria-label={`${monthDate.getUTCMonth() + 1}월 캘린더`}>
        {Array.from({ length: weekCount }, (_, week) => {
          const start = first + week * 7;
          const { segments, lanes } = layoutWeek(bars, start);
          const height = Math.max(WEEK_MIN_HEIGHT, BAR_TOP + lanes * BAR_STEP + 4);
          return (
            <div key={start} className={styles.week} role="row" style={{ height }}>
              {WEEKDAYS.map((_, col) => {
                const day = start + col;
                const isToday = day === today;
                const outside = monthStart(day) !== month;
                return (
                  <div
                    key={day}
                    role="gridcell"
                    className={styles.cell}
                    data-today={isToday || undefined}
                    data-outside={outside || undefined}
                    data-sunday={col === 0 || undefined}
                  >
                    <time dateTime={isoDate(day)} className={styles.date} aria-current={isToday ? 'date' : undefined}>
                      {isToday && '오늘 '}
                      {toDate(day).getUTCDate()}
                    </time>
                  </div>
                );
              })}
              {segments.map(({ bar, col, span, lane, fromPrev, toNext }) => {
                const { milestone, team } = bar;
                // 표기는 모든 화면 공통 "유형 / 이름". 팀은 막대 색(팀 accent)과 툴팁으로 구분해요
                const label = milestoneLabel(milestone);
                const style = {
                  '--col': col,
                  '--span': span,
                  top: BAR_TOP + lane * BAR_STEP,
                  ...accentStyle(team.accent),
                } as CSSProperties;
                return (
                  <div
                    key={milestone.id}
                    className={styles.bar}
                    style={style}
                    title={`${team.name} · ${label}`}
                    data-from-prev={fromPrev || undefined}
                    data-to-next={toNext || undefined}
                  >
                    {/* 깃발 = 마일스톤 표시. 지난주에서 이어진 막대에는 다시 붙이지 않아요 (이름만) */}
                    {!fromPrev && <Icon name="flag" fill size={12} className={styles.flag} />}
                    <span className={styles.barLabel}>{label}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default ScheduleTab;
