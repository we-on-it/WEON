import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase';

/**
 * 링크가 열리는지 Edge Function `check-link`로 확인해요 (supabase/functions/check-link).
 * 로그인 화면으로 넘어가거나 응답이 없으면 false. 확인 자체가 실패하면 Error를 던져요.
 */
export async function checkLinks(urls: string[], signal?: AbortSignal): Promise<Record<string, boolean>> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/check-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ urls }),
    signal,
  });
  if (!res.ok) throw new Error('링크를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  const { results } = (await res.json()) as { results: { url: string; ok: boolean }[] };
  return Object.fromEntries(results.map((r) => [r.url, r.ok]));
}
