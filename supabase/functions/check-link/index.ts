// 결과물 제출 팝업의 출처 링크 확인 ('✓ 확인됨' · '⚠ 열 수 없는 링크').
// 브라우저는 CORS 때문에 다른 사이트를 직접 열어 볼 수 없어서, 이 함수가 대신 열어 보고 결과만 돌려줘요.
// 열리는지(응답 200~399)와 로그인 화면으로 넘어가지 않는지만 봐요. 내용은 읽지 않아요.
// 한계: 로그인 없이도 200을 주고 화면에서만 막는 사이트(피그마 · 노션 일부)는 '확인됨'으로 나와요.
//
// 배포: supabase functions deploy check-link --project-ref rqflitlhnhuwchiranwr --no-verify-jwt
//   (앱에 아직 로그인이 없어서 토큰 확인을 꺼요. 한 번에 5개까지만 확인해요)

/** 한 번에 확인하는 링크 수 */
const MAX_URLS = 5;
/** 링크 하나를 기다리는 시간(ms) */
const TIMEOUT_MS = 6000;

/** 로컬 개발 서버와 서비스 주소만 허용 (ai-task와 같음) */
function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && (/^http:\/\/localhost(:\d+)?$/.test(origin) || /^https:\/\/(www\.)?weonit\.kr$/.test(origin));
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://weonit.kr',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

/** 내부망 · 로컬 주소는 열지 않아요 */
function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  // IPv6: 루프백 · 내부망
  if (h.includes(':')) return h === '::1' || /^(fc|fd|fe80)/.test(h);
  return false;
}

/** 로그인 화면으로 넘어갔는지 (구글 문서 비공개 · 노션 로그인 등) */
function isLoginPage(url: URL): boolean {
  if (url.hostname === 'accounts.google.com') return true;
  return /\/(login|signin|sign-in|sign_in|auth)(\/|$|\?)/i.test(url.pathname);
}

async function check(raw: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WEON-LinkCheck/1.0)', Accept: 'text/html,*/*' },
    });
    await res.body?.cancel();
    const final = new URL(res.url || url);
    return res.status >= 200 && res.status < 400 && !isPrivateHost(final.hostname) && !isLoginPage(final);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return new Response('POST만 받아요', { status: 405, headers: cors });

  const body = await req.json().catch(() => ({}));
  const urls = Array.isArray(body.urls)
    ? body.urls.filter((u: unknown): u is string => typeof u === 'string').map((u: string) => u.trim().slice(0, 2000))
    : [];
  if (urls.length === 0 || urls.length > MAX_URLS) {
    return new Response(`링크를 1~${MAX_URLS}개 보내 주세요`, { status: 400, headers: cors });
  }

  const results = await Promise.all(urls.map(async (url: string) => ({ url, ok: await check(url) })));
  return new Response(JSON.stringify({ results }), {
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
});
