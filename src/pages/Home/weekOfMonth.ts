// "N월 M주차" 계산. 날짜는 KST 기준으로 봐요.
//
// 규칙: 주는 일요일 시작. 날짜가 속한 달에서, 그 달 1일이 든 주를 1주차로 셌을 때 몇 번째 주인지.
// 홈 주간 캘린더는 "가운데 날짜"를 넣어 제목을 만들어요.
//   - 11/11 → "11월 2주차" (11/1이 일요일이라 11/1~7이 1주차)
//   - 12/2  → "12월 1주차" (12/1이 화요일이라 11/29~12/5가 1주차)
// 테스트: weekOfMonth.test.mjs (npm test)

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;

export type WeekOfMonth = {
  year: number;
  /** 1 ~ 12 */
  month: number;
  /** 1부터 */
  week: number;
};

/** iso 날짜가 속한 달에서 몇 번째 주인지 (일요일 시작, 1일이 든 주 = 1주차) */
export function getWeekOfMonth(iso: string): WeekOfMonth {
  // KST 기준 날짜 (getUTC*로 읽으면 한국 날짜)
  const d = new Date(Math.floor((Date.parse(iso) + KST_OFFSET_MS) / DAY_MS) * DAY_MS);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  // 그 달 1일의 요일 (0 = 일요일)
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return {
    year,
    month: month + 1,
    week: Math.floor((d.getUTCDate() - 1 + firstWeekday) / 7) + 1,
  };
}

/** "2026년 12월 1주차" */
export function formatWeekOfMonth(iso: string): string {
  const { year, month, week } = getWeekOfMonth(iso);
  return `${year}년 ${month}월 ${week}주차`;
}
