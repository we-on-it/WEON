import type { EventInput } from '../../mocks/queries';
import type { ProjectEvent } from './projectData';

/* 화면에 보이는 일정에 수정 · 옮기기를 반영하는 규칙. 가짜 DB(queries.updateEvent · moveEvent)와 같아요 */

const DAY_MS = 86400000;
/** ISO 시각(또는 'YYYY-MM-DD')을 하루 단위로 옮겨요 (시각 · 시간대 표기는 그대로) */
export const shiftIso = (iso: string, days: number) =>
  new Date(Date.parse(iso.slice(0, 10) + 'T00:00:00Z') + days * DAY_MS).toISOString().slice(0, 10) + iso.slice(10);

/** 일정 수정 팝업 값 → 바뀐 일정. 여러 날에 걸친 일정은 길이를 그대로 두고 함께 옮겨요 */
export function editedEvent(event: ProjectEvent, input: EventInput): Partial<ProjectEvent> {
  const shift = Math.round((Date.parse(input.date) - Date.parse(event.startAt.slice(0, 10))) / DAY_MS);
  return {
    title: input.title,
    memo: input.memo?.trim() || null,
    allDay: input.time === null,
    startAt: `${input.date}T${input.time ?? '00:00'}:00+09:00`,
    endAt: event.endAt ? shiftIso(event.endAt, shift) : event.endAt,
  };
}

/** 끌어서 며칠 옮긴 일정 (시각과 길이는 그대로) */
export const movedEvent = (event: ProjectEvent, days: number): Partial<ProjectEvent> => ({
  startAt: shiftIso(event.startAt, days),
  endAt: event.endAt ? shiftIso(event.endAt, days) : event.endAt,
});
