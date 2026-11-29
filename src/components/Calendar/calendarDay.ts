/**
 * 캘린더 공통 날짜 번호. 1970-01-01부터 센 날 수이고, new Date(day * DAY_MS)를 getUTC*로 읽으면 그 날짜예요.
 * (홈 homeData · 나의 태스크 kstDay · 팀 프로젝트 일정이 모두 같은 번호를 써요)
 */
export const DAY_MS = 86_400_000;

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 날짜 번호 → Date (getUTC*로 읽어요) */
export const dayToDate = (day: number) => new Date(day * DAY_MS);
/** 'YYYY-MM-DD…' → 날짜 번호 */
export const isoToDay = (iso: string) => Date.parse(iso.slice(0, 10)) / DAY_MS;
/** 날짜 번호 → 'YYYY-MM-DD' */
export const dayToIso = (day: number) => dayToDate(day).toISOString().slice(0, 10);
/** 일요일 = 0 (1970-01-01은 목요일) */
export const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7;
/** day가 속한 달(+offset)의 1일 날짜 번호 */
export const monthStart = (day: number, offset = 0) => {
  const d = dayToDate(day);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1) / DAY_MS;
};
/** "2026년 11월" */
export const formatYearMonth = (day: number) => {
  const d = dayToDate(day);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`;
};
