// AI가 쓴 마일스톤 줄을 단계 목록으로 바꿔요. 테스트에서 바로 불러오게 타입 말고는 다른 파일을 불러오지 않아요.
import type { MilestoneType } from '../../mocks/types';
import type { GeneratedMilestone } from './generateMilestones';

/** 유형이 없는 단계(직접 추가)는 이름으로 짐작해요. 조사·리서치·인터뷰 → 리서치, 발표 → 발표, 나머지 → 제작 */
export function guessMilestoneType(title: string): MilestoneType {
  if (/조사|리서치|인터뷰|research/i.test(title)) return 'research';
  if (/발표|presentation/i.test(title)) return 'presentation';
  return 'production';
}

const TYPES: readonly string[] = ['research', 'production', 'presentation'] satisfies MilestoneType[];
/** 단계는 많아도 이만큼만 */
const MAX_STEPS = 8;

/** 'YYYY-MM-DD' → 그날 0시 (로컬). 형식이 틀리면 null */
function parseDay(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

/**
 * AI가 한 줄에 하나씩 쓴 '이름 | 유형 | 시작일 | 마감일' → 단계 목록.
 * 앞에 붙은 번호·기호는 떼고, 날짜는 프로젝트 기간 안으로 맞추고, 시작일이 마감일보다 늦으면 바꿔요.
 * 이름이나 날짜를 읽을 수 없는 줄은 버려요. 유형이 틀리면 이름으로 짐작해요.
 */
export function parseMilestoneLines(text: string, startDate: Date, endDate: Date): GeneratedMilestone[] {
  const first = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const last = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  const clamp = (d: Date) => (d < first ? first : d > last ? last : d);
  const steps: GeneratedMilestone[] = [];
  for (const raw of text.split('\n')) {
    const parts = raw.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, '').split('|').map((part) => part.trim());
    if (parts.length < 4 || !parts[0]) continue;
    const [title, type, from, to] = parts;
    const s = parseDay(from);
    const e = parseDay(to);
    if (!s || !e) continue;
    const [a, b] = s <= e ? [clamp(s), clamp(e)] : [clamp(e), clamp(s)];
    steps.push({
      id: `ai-${steps.length + 1}`,
      title,
      type: TYPES.includes(type.toLowerCase()) ? (type.toLowerCase() as MilestoneType) : guessMilestoneType(title),
      startDate: a,
      endDate: b,
    });
    if (steps.length === MAX_STEPS) break;
  }
  return steps;
}
