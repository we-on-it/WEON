// 새 태스크 팝업의 AI 생성 (설명 · 세부 태스크).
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
  description:
    '당신은 대학생 팀 프로젝트 관리 서비스에서 태스크 설명 초안을 씁니다. ' +
    '주어진 태스크 제목·팀·담당자·마일스톤을 보고, 이 태스크에서 무엇을 왜 하는지 2~3문장으로 씁니다. ' +
    '모든 문장은 "-습니다"체로 끝냅니다. 목록, 머리말, 따옴표, 마크다운 없이 본문만 씁니다. ' +
    '주어진 정보에 없는 날짜·숫자·사람 이름은 지어내지 않습니다.',
  subtasks:
    '당신은 대학생 팀 프로젝트 관리 서비스에서 태스크를 세부 태스크로 나눕니다. ' +
    '주어진 태스크 제목·팀·담당자·마일스톤을 보고, 실제로 해야 할 일을 순서대로 3~6개 씁니다. ' +
    '각 세부 태스크는 2~8글자의 짧은 명사형(예: 자료 조사, 초안 작성)으로 쓰고, 한 줄에 하나씩 씁니다. ' +
    '번호, 기호, 설명, 머리말 없이 세부 태스크 이름만 씁니다.',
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
  if (!(kind in SYSTEM) || !title) return new Response('태스크 제목이 필요해요', { status: 400, headers: cors });

  const { data: allowed, error } = await db.rpc('ai_usage_take', { max_per_day: DAILY_LIMIT });
  if (error) return new Response('호출 횟수를 확인하지 못했어요', { status: 500, headers: cors });
  if (!allowed) return new Response('오늘 AI 생성 횟수를 모두 썼어요', { status: 429, headers: cors });

  const prompt = [
    `태스크 제목: ${title}`,
    `팀: ${field(body.team, 50) || '(없음)'}`,
    `담당자: ${field(body.assignee, 50) || '(없음)'}`,
    `마일스톤: ${field(body.milestone, 100) || '(없음)'}`,
  ].join('\n');

  const stream = anthropic.messages.stream({
    model: MODEL,
    max_tokens: 400,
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
