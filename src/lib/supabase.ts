import { createClient } from '@supabase/supabase-js';

// publishable 키는 브라우저에 공개돼도 되는 키라 코드에 그대로 둔다.
// 실제로 무엇을 읽고 쓸 수 있는지는 DB의 RLS(supabase/migrations)가 정한다.
// service_role / sb_secret_ 키는 절대 여기에 넣지 않는다.
export const SUPABASE_URL = 'https://rqflitlhnhuwchiranwr.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_hZP36PE0N4QyGLPelKureg_R3rw9sJP';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
