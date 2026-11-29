// 새 태스크 팝업의 AI 생성 (설명 · 세부 태스크)과 태스크 상세 댓글의 말투 다듬기 (comment).
// 브라우저 → 이 함수 → Claude Haiku 5.5. 생성한 글자를 오는 대로 흘려보내요 (text/plain 스트림).
//
// 필요한 비밀값: ANTHROPIC_API_KEY (대시보드 → Edge Functions → Secrets)
// 배포: supabase functions deploy ai-task --project-ref rqflitlhnhuwchiranwr --no-verify-jwt
//   (앱에 아직 로그인이 없어서 토큰 확인을 꺼요. 대신 아래 하루 호출 제한이 막아 줘요)
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-haiku-5-5';
/** 전체(모든 사용자 합계) 하루 호출 한도. 한국 시간 자정에 다시 세요 */
const DAILY_LIMIT = 200;

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
// SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY는 Supabase가 Edge Function에 기본으로 넣어 줘요
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const SYSTEM = {
  description: [
    '대학생 팀 프로젝트 관리 서비스에서 태스크 설명 초안을 씁니다.',
    '사용자가 태스크 제목과 함께 팀·담당자·마일스톤·마감일·핵심 태스크 여부를 줍니다. 팀·담당자·마일스톤은 어떤 일인지 짐작하는 데만 쓰고, 팀 이름·사람 이름·마일스톤 이름은 글에 쓰지 않습니다.',
    '마감일이 있으면 "11/19 18:00까지"처럼 한 번만 자연스럽게 넣습니다. 핵심 태스크면 프로젝트의 핵심 태스크라는 점을 짧게 드러냅니다. 마감일이 없거나 핵심 태스크가 아니면 그 내용은 쓰지 않습니다.',
    '주어 없이 이 태스크에서 하는 일을 1~2문장으로 씁니다. 한 문장은 짧게 쓰고, 모든 문장은 "-습니다"로 끝냅니다.',
    '"목적입니다", "활용됩니다", "기여합니다" 같은 보고서 말투는 쓰지 않습니다.',
    '목록, 머리말, 따옴표, 마크다운 없이 본문만 씁니다. 주어진 정보에 없는 날짜·숫자는 지어내지 않습니다.',
    '',
    '예시)',
    '제목: 와이어프레임 작성 / 마일스톤: 리서치 · 사용자 인터뷰 / 마감일: 11/19 (목) 18:00 / 핵심 태스크: 예',
    '설명: 인터뷰에서 나온 사용자 니즈를 바탕으로 앱 홈 화면의 와이어프레임을 11/19 18:00까지 그립니다. 프로젝트의 핵심 태스크로, 주요 정보의 배치와 화면 흐름을 정리합니다.',
  ].join('\n'),
  subtasks: [
    '대학생 팀 프로젝트 관리 서비스에서 태스크를 세부 태스크로 나눕니다.',
    '사용자가 태스크 제목과 함께 팀·담당자·마일스톤을 줍니다. 이 정보는 어떤 일인지 짐작하는 데만 쓰고, 이름을 그대로 쓰지 않습니다.',
    '실제로 해야 할 일을 순서대로 3~5개 씁니다. 한 줄에 하나씩 "이름 | 설명" 모양으로 씁니다.',
    '이름은 2~8글자의 짧은 명사형입니다. 설명은 그 세부 태스크에서 할 일을 주어 없이 한 문장(40자 안쪽)으로 쓰고 "-습니다"로 끝냅니다.',
    '번호, 기호, 머리말, 따옴표, 마크다운 없이 씁니다. 주어진 정보에 없는 날짜·숫자는 지어내지 않습니다.',
    '',
    '예시)',
    '제목: 와이어프레임 작성',
    '세부 태스크:',
    '인터뷰 니즈 정리 | 인터뷰에서 나온 불편과 요구를 화면별로 묶습니다.',
    '화면 구성 스케치 | 홈 화면에 들어갈 정보와 배치를 손으로 그려 봅니다.',
    '와이어프레임 작성 | 스케치를 바탕으로 주요 화면의 와이어프레임을 만듭니다.',
    '팀 피드백 반영 | 팀원 의견을 모아 와이어프레임을 다듬습니다.',
  ].join('\n'),
  comment: [
    '대학생 팀 프로젝트 관리 서비스에서 팀원에게 남길 태스크 댓글의 말투를 다듬습니다.',
    '사용자가 태스크 제목과 댓글 원문을 줍니다. 원문의 뜻과 요청 내용은 그대로 두고, 상대가 기분 상하지 않으면서 무엇을 하면 되는지 분명하게 고쳐 씁니다.',
    '"-요"로 끝나는 부드러운 존댓말로 씁니다. 원문보다 크게 길어지지 않게 1~3문장으로 씁니다.',
    '원문에 없는 내용·날짜·칭찬은 지어내지 않습니다. 원문이 이미 충분히 부드러우면 거의 그대로 둡니다.',
    '따옴표, 머리말, 마크다운 없이 고친 댓글만 씁니다.',
    '',
    '예시)',
    '원문: 버튼 위치 IA랑 다름 고쳐',
    '고친 댓글: 버튼 위치가 IA 문서와 달라요. IA에 맞춰 수정해 주세요.',
  ].join('\n'),
} as const;
type Kind = keyof typeof SYSTEM;

/** 로컬 개발 서버와 서비스 주소만 허용 */
function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && (/^http:\/\/localhost(:\d+)?$/.test(origin) || /^https:\/\/(www\.)?weonit\.kr$/.test(origin));
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://weonit.kr',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

const field = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return new Response('POST만 받아요', { status: 405, headers: cors });

  const body = await req.json().catch(() => ({}));
  const kind = body.kind as Kind;
  const title = field(body.title, 100);
  const text = field(body.text, 1000);
  if (!(kind in SYSTEM) || !title) return new Response('태스크 제목이 필요해요', { status: 400, headers: cors });
  if (kind === 'comment' && !text) return new Response('댓글 내용이 필요해요', { status: 400, headers: cors });

  const { data: allowed, error } = await db.rpc('ai_usage_take', { max_per_day: DAILY_LIMIT });
  if (error) return new Response('호출 횟수를 확인하지 못했어요', { status: 500, headers: cors });
  if (!allowed) return new Response('오늘 AI 생성 횟수를 모두 썼어요', { status: 429, headers: cors });

  const prompt = kind === 'comment' ? [
    `태스크 제목: ${title}`,
    `댓글 원문: ${text}`,
  ].join('\n') : [
    `태스크 제목: ${title}`,
    `팀: ${field(body.team, 50) || '(없음)'}`,
    `담당자: ${field(body.assignee, 50) || '(없음)'}`,
    `마일스톤: ${field(body.milestone, 100) || '(없음)'}`,
    `마감일: ${field(body.due, 30) || '(없음)'}`,
    `핵심 태스크: ${body.core === true ? '예' : '아니요'}`,
  ].join('\n');

  const stream = anthropic.messages.stream({
    model: MODEL,
    // 세부 태스크는 설명까지 붙어서 더 길어요
    max_tokens: kind === 'subtasks' ? 700 : 400,
    // 짧은 글이라 생각 단계를 꺼서 첫 글자가 빨리 오게 해요
    thinking: { type: 'disabled' },
    system: SYSTEM[kind],
    messages: [{ role: 'user', content: prompt }],
  });

  const encoder = new TextEncoder();
  const out = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        // 안전 필터가 막았으면 실패로 끝내요 (Haiku 5.5는 다른 모델로 자동으로 넘기는 기능이 없어요)
        if (final.stop_reason === 'refusal') controller.error(new Error('refusal'));
        else controller.close();
      } catch (err) {
        console.error(err);
        controller.error(err);
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(out, { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
});
