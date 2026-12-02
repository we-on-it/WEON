import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase';

/** Edge Function `ai-task`가 만드는 것 (supabase/functions/ai-task). 새 태스크 팝업의 두 칸 */
export type AiTaskKind = 'description' | 'subtasks';

/** ai-task가 만드는 것 전체. comment는 태스크 상세 댓글의 말투 다듬기, milestones는 프로젝트 시작하기의 단계 목록 */
export type AiKind = AiTaskKind | 'comment' | 'milestones';

export type AiTaskInput = {
  title: string;
  team?: string;
  assignee?: string;
  milestone?: string;
  /** 마감일 (예: '11/19 (목) 18:00'). 안 골랐으면 비워요 */
  due?: string;
  /** 프로젝트 핵심 태스크인지 */
  core?: boolean;
  /** 다듬을 댓글 원문 (comment) · 프로젝트 개요 (milestones) */
  text?: string;
  /** 프로젝트 기간 'YYYY-MM-DD' (milestones일 때만. title은 최종 결과물) */
  start?: string;
  end?: string;
};

/**
 * AI로 설명·세부 태스크를 만들어요. 글자가 올 때마다 지금까지 받은 전체 글을 onText로 넘겨요.
 * 실패하면 사용자에게 보여 줄 문구를 담은 Error를 던져요. signal로 중간에 멈출 수 있어요.
 */
export async function streamAiTask(
  kind: AiKind,
  input: AiTaskInput,
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/ai-task`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ kind, ...input }),
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(res.status === 429 ? '오늘 AI 생성 횟수를 모두 썼어요. 내일 다시 시도해 주세요.' : 'AI로 만들지 못했어요. 다시 시도해 주세요.');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      onText(text);
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('AI로 만들지 못했어요. 다시 시도해 주세요.');
  }
  return text;
}

export type AiSubtask = { title: string; detail: string };

/**
 * AI가 한 줄에 하나씩 쓴 세부 태스크 → 이름·설명 목록 (최대 6개). 앞에 붙은 번호·기호는 떼요.
 * 한 줄은 '이름 | 설명' 모양이에요. '|'가 없으면(예전 함수) 설명은 비워요.
 * 글자가 오는 중이라 설명이 덜 왔으면 온 만큼만 보여요
 */
export function parseSubtaskLines(text: string): AiSubtask[] {
  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 6)
    .map((line) => {
      const bar = line.indexOf('|');
      if (bar < 0) return { title: line, detail: '' };
      return { title: line.slice(0, bar).trim(), detail: line.slice(bar + 1).trim() };
    })
    .filter((s) => s.title);
}

/**
 * AI가 고친 댓글 대신 사용자에게 말을 건 글인지 (예: "댓글 원문이 'ㅇㅇ'뿐이라 어떤 요청인지 알 수 없어요…").
 * 이런 글은 팀원에게 보내면 안 되니 다듬기 결과로 쓰지 않아요
 */
export function isAiMetaReply(text: string): boolean {
  return /원문|다듬어 ?(드릴|드려)|적어 ?주시면|알려 ?주시면|말씀해 ?주시면|요청인지|고쳐 ?드릴/.test(text);
}
