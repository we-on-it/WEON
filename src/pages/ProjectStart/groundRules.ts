/*
 * 시작하기 02 그라운드 룰. 추천 룰 문구는 여기서만 바꾸면 돼요.
 * 문장 = before + (선택값) + after. 선택지가 없는 룰은 before만 써요.
 */

export type RecommendedRule = {
  id: string;
  /** 선택값 앞 문장 (선택지가 없으면 문장 전체) */
  before: string;
  /** 문장 중간 드롭다운 선택지. 기본값은 첫 번째 */
  options?: readonly string[];
  /** 선택값 뒤 문장 */
  after?: string;
};

export const RECOMMENDED_GROUND_RULES: readonly RecommendedRule[] = [
  {
    id: 'reply',
    before: '연락은 ',
    options: ['6시간', '12시간', '24시간'],
    after: ' 안에 답장해요. 답장하지 않으면 동의한 것으로 간주해요.',
  },
  {
    id: 'progress',
    before: '마감 ',
    options: ['1시간', '6시간', '12시간', '24시간'],
    after: ' 전까지 중간 진행 상태를 업데이트해요.',
  },
  {
    id: 'absence',
    before: '회의에 오지 않을 경우, ',
    options: ['2시간', '12시간', '24시간', '48시간'],
    after: ' 전까지 연락해요.',
  },
  { id: 'respect', before: '타인의 의견을 존중하면서 말해요. 의견이 있다면 그 이유나 대안을 함께 제시해요.' },
  { id: 'calm', before: '감정적으로 대응하지 않고, 건설적인 대안을 제시해요.' },
  {
    id: 'deadline',
    before: '맡은 일은 기한 내에 해요. 기간 내에 제출이 어렵다면 ',
    options: ['2시간', '12시간', '24시간', '48시간'],
    after: ' 전까지 연락해요.',
  },
];

/** 직접 추가하는 룰 최대 글자 수 */
export const CUSTOM_RULE_MAX_LENGTH = 50;

/** 화면에서 고르는 룰 하나의 상태 (임시 저장에도 그대로 들어가요) */
export type GroundRuleState =
  | { kind: 'recommended'; id: string; checked: boolean; /** 고른 선택값 (선택지가 있는 룰만) */ value?: string }
  | { kind: 'custom'; id: string; checked: boolean; text: string };

/** 처음 상태: 추천 룰 전부 체크, 선택값은 첫 번째 */
export const initialGroundRules = (): GroundRuleState[] =>
  RECOMMENDED_GROUND_RULES.map((r) => ({ kind: 'recommended', id: r.id, checked: true, value: r.options?.[0] }));

export const findRecommended = (id: string) => RECOMMENDED_GROUND_RULES.find((r) => r.id === id);

/** 완성된 문장 (선택값 포함) */
export function ruleSentence(rule: GroundRuleState): string {
  if (rule.kind === 'custom') return rule.text;
  const base = findRecommended(rule.id);
  if (!base) return '';
  return base.options ? `${base.before}${rule.value ?? base.options[0]}${base.after ?? ''}` : base.before;
}

/** [완료]로 넘기는 룰: 체크된 것만, 완성된 문장으로 */
export const checkedRuleSentences = (rules: GroundRuleState[]) =>
  rules
    .filter((r) => r.checked)
    .map(ruleSentence)
    .filter(Boolean);
