import { useCallback, useState, type ReactNode } from 'react';
import { milestoneLabel } from '../../components/MilestoneChip/MilestoneChip';
import type { EventInput } from '../../mocks/queries';
import type { ProjectEvent } from './projectData';
import { ScheduleDeletePopup } from './ScheduleDeletePopup';
import { ScheduleEventModal, type ScheduleEventValues } from './ScheduleEventModal';
import { ScheduleEventPopover } from './ScheduleEventPopover';

export type ScheduleTeam = { id: string; name: string; accent?: string };

export type ScheduleOverlayOptions = {
  /** 오늘 (한국 날짜 'YYYY-MM-DD') */
  today: string;
  /** 일정 추가 팝업의 팀 칩. 팀 프로젝트 안에서는 그 팀 하나 */
  teams: ScheduleTeam[];
  /** 그 일정 · 마일스톤의 팀 (팝오버의 팀 배지 · 수정 팝업의 팀) */
  teamOf: (event: ProjectEvent) => ScheduleTeam | undefined;
  /** 마일스톤에 연결된 태스크 "이름 · 담당자". 있으면 삭제를 막아요 */
  milestoneTasks: (milestoneId: string) => string[];
  onAdd: (teamId: string, input: EventInput) => Promise<void>;
  onUpdate: (event: ProjectEvent, input: EventInput) => Promise<void>;
  onDelete: (event: ProjectEvent) => Promise<void>;
};

type Popover = { event: ProjectEvent; anchor: HTMLElement; point?: { x: number; y: number } };
type Modal = { mode: 'add'; date: string; teamId?: string; key: number } | { mode: 'edit'; event: ProjectEvent; key: number };

/** ProjectEvent(일정) → 수정 팝업 처음 값 */
const toValues = (event: ProjectEvent, teamId?: string): Partial<ScheduleEventValues> & { date: string } => ({
  teamId,
  title: event.title,
  date: event.startAt.slice(0, 10),
  time: event.allDay || !event.startAt.includes('T') ? null : event.startAt.slice(11, 16),
  memo: event.memo ?? '',
});

/**
 * 캘린더 · 타임라인에서 쓰는 일정 팝업 3종 (Figma Calendar Popup 1179:44966)을 한곳에서 관리해요.
 * - openItem(event, 막대): 일정 팝오버 → 연필 = 일정 수정 팝업, 휴지통 = 삭제 확인 (마일스톤은 연결된 태스크가 있으면 삭제 불가)
 * - openAdd(날짜): 일정 추가 팝업
 * overlays를 화면 어딘가에 그려 주세요
 */
export function useScheduleOverlays(options: ScheduleOverlayOptions) {
  const { today, teams, teamOf, milestoneTasks, onAdd, onUpdate, onDelete } = options;
  const [popover, setPopover] = useState<Popover | null>(null);
  const [modal, setModal] = useState<Modal | null>(null);
  const [deleting, setDeleting] = useState<ProjectEvent | null>(null);

  /** 일정 팝오버. point(누른 자리)를 넘기면 그 옆에 떠요 */
  const openItem = useCallback((event: ProjectEvent, anchor: HTMLElement, point?: { x: number; y: number }) => {
    if (event.id) setPopover({ event, anchor, point });
  }, []);
  /** 일정 추가 팝업. teamId를 넘기면 그 팀 칩이 골라져 있어요 (나의 일정에서 프로젝트 필터로 한 팀만 볼 때) */
  const openAdd = useCallback((date: string, teamId?: string) => {
    setPopover(null);
    setModal({ mode: 'add', date, teamId, key: Date.now() });
  }, []);
  const closePopover = useCallback(() => setPopover(null), []);

  const nameOf = (event: ProjectEvent) =>
    event.kind === 'milestone' && event.milestoneType ? milestoneLabel({ type: event.milestoneType, name: event.title }) : event.title;

  const overlays: ReactNode = (
    <>
      {popover && !modal && !deleting && (
        <ScheduleEventPopover
          event={popover.event}
          anchor={popover.anchor}
          point={popover.point}
          teamName={teamOf(popover.event)?.name}
          teamAccent={teamOf(popover.event)?.accent}
          onClose={closePopover}
          // 마일스톤 수정 팝업은 Figma에 없어요. 마일스톤 기간은 타임라인에서 끌어 바꿔요
          onEdit={popover.event.kind === 'milestone' ? undefined : () => {
            setModal({ mode: 'edit', event: popover.event, key: Date.now() });
            setPopover(null);
          }}
          onDelete={() => {
            setDeleting(popover.event);
            setPopover(null);
          }}
        />
      )}
      {modal?.mode === 'add' && (
        <ScheduleEventModal
          key={modal.key}
          mode="add"
          teams={teams}
          initial={{ date: modal.date, teamId: modal.teamId ?? (teams.length === 1 ? teams[0].id : undefined) }}
          today={today}
          onClose={() => setModal(null)}
          onSubmit={({ teamId, ...input }) => onAdd(teamId, input)}
        />
      )}
      {modal?.mode === 'edit' && (
        <ScheduleEventModal
          key={modal.key}
          mode="edit"
          teams={teamOf(modal.event) ? [teamOf(modal.event)!] : teams}
          initial={toValues(modal.event, teamOf(modal.event)?.id)}
          today={today}
          onClose={() => setModal(null)}
          onSubmit={({ teamId: _teamId, ...input }) => onUpdate(modal.event, input)}
          onDelete={() => {
            setDeleting(modal.event);
            setModal(null);
          }}
        />
      )}
      {deleting && (
        <ScheduleDeletePopup
          name={nameOf(deleting)}
          kind={deleting.kind === 'milestone' ? 'milestone' : 'event'}
          blockedBy={deleting.kind === 'milestone' && deleting.id ? milestoneTasks(deleting.id) : []}
          onClose={() => setDeleting(null)}
          onConfirm={() => onDelete(deleting)}
        />
      )}
    </>
  );

  return { openItem, openAdd, overlays };
}
