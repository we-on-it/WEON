import { formatMonthDay, formatTime } from '../MyTasks/myTasksOverview';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** '11/12 14:20' */
export const formatStamp = (iso: string): string => `${formatMonthDay(iso)} ${formatTime(iso)}`;

/** 마감일: '11/16 (월) 18:00' (새 태스크 팝업 마감일 칸과 같은 모양) */
export const formatDue = (iso: string): string => {
  const d = new Date(Date.parse(iso) + 9 * 3_600_000);
  return `${formatMonthDay(iso)} (${WEEKDAYS[d.getUTCDay()]}) ${formatTime(iso)}`;
};
