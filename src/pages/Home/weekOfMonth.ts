// "N월 M주차" 계산. 날짜는 KST 기준으로 봐요.
//
// 규칙: 주는 일요일 시작. 그 주의 "수요일"이 속한 달과, 그 수요일이 그 달의 몇 번째 수요일인지로 표시해요.
//   - 11/29(일) ~ 12/5(토) → 수요일 12/2 → "12월 1주차"
//   - 12/6 ~ 12/12         → 수요일 12/9 → "12월 2주차"
//   - 11/8 ~ 11/14         → 수요일 11/11 → "11월 2주차"
// 그래서 달이 바뀌는 주도 빠지거나 겹치지 않고, 한 주는 늘 한 달에만 속해요.

const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;

export type WeekOfMonth = {
  year: number;
  /** 1 ~ 12 */
  month: number;
  /** 1부터 */
  week: number;
};

/** iso 날짜가 든 주(일~토)의 연·월·주차 */
export function getWeekOfMonth(iso: string): WeekOfMonth {
  // KST 기준 날짜 번호 (1970-01-01 = 0)와 요일 (0 = 일요일, 1970-01-01은 목요일)
  const day = Math.floor((Date.parse(iso) + KST_OFFSET_MS) / DAY_MS);
  const weekday = (((day + 4) % 7) + 7) % 7;
  const wednesday = new Date((day - weekday + 3) * DAY_MS);
  return {
    year: wednesday.getUTCFullYear(),
    month: wednesday.getUTCMonth() + 1,
    week: Math.floor((wednesday.getUTCDate() - 1) / 7) + 1,
  };
}

/** "2026년 12월 1주차" */
export function formatWeekOfMonth(iso: string): string {
  const { year, month, week } = getWeekOfMonth(iso);
  return `${year}년 ${month}월 ${week}주차`;
}
