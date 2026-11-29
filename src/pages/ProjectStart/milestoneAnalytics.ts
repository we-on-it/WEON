import type { GeneratedMilestone } from './generateMilestones';
import { RECOMMENDED_GROUND_RULES, type GroundRuleState } from './groundRules';

/**
 * AI가 만든 단계 목록과 사용자가 [다음]을 누를 때의 단계 목록을 비교해요.
 * 많이 고칠수록 AI 결과가 마음에 덜 들었다고 볼 수 있어요 (GA ai_milestone_accept 이벤트에 실어 보내요).
 * 제목 · 날짜 같은 내용은 보내지 않고 개수만 세요.
 */
export function diffMilestones(ai: GeneratedMilestone[], final: GeneratedMilestone[]) {
  const aiById = new Map(ai.map((m) => [m.id, m]));
  const finalIds = new Set(final.map((m) => m.id));
  let renamed = 0;
  let dateChanged = 0;
  let added = 0;
  for (const m of final) {
    const original = aiById.get(m.id);
    if (!original) {
      added += 1;
      continue;
    }
    if (original.title.trim() !== m.title.trim()) renamed += 1;
    if (
      original.startDate.getTime() !== m.startDate.getTime() ||
      original.endDate.getTime() !== m.endDate.getTime()
    )
      dateChanged += 1;
  }
  const removed = ai.filter((m) => !finalIds.has(m.id)).length;
  const reordered =
    ai.filter((m) => finalIds.has(m.id)).map((m) => m.id).join() !==
    final.filter((m) => aiById.has(m.id)).map((m) => m.id).join();
  return {
    ai_count: ai.length,
    final_count: final.length,
    renamed,
    date_changed: dateChanged,
    added,
    removed,
    reordered,
    /** 하나도 안 고치고 그대로 썼는지 */
    kept_as_is: renamed + dateChanged + added + removed === 0 && !reordered,
  };
}

/** 02 그라운드 룰 [완료] 때 추천 룰을 얼마나 그대로 받아들였는지 */
export function summarizeGroundRules(rules: GroundRuleState[]) {
  const recommended = rules.filter((r) => r.kind === 'recommended');
  const optionChanged = recommended.filter((r) => {
    const def = RECOMMENDED_GROUND_RULES.find((d) => d.id === r.id)?.options?.[0];
    return r.checked && r.kind === 'recommended' && def !== undefined && r.value !== def;
  }).length;
  return {
    recommended_total: recommended.length,
    recommended_kept: recommended.filter((r) => r.checked).length,
    option_changed: optionChanged,
    custom_count: rules.filter((r) => r.kind === 'custom' && r.checked).length,
  };
}
