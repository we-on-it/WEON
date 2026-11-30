import type { ComponentType } from 'react';
import type { Root } from 'react-dom/client';
import { loadFromSupabase } from '../../mocks/loadFromSupabase';
import { chooseProfile } from '../ProfileSelect/chooseProfile';
import { PageLoadError } from './PageLoadError';

// 각 화면 진입점(main.tsx)이 스켈레톤을 그린 뒤 부르는 공통 순서:
// Supabase에서 데이터 받기(10초 넘으면 더미 데이터) → 누구로 들어갈지 고르기 → 화면 파일 불러와 그리기.
// 화면 파일을 못 불러오면(배포 직후 옛 파일 이름을 찾는 경우 등) 한 번만 새로고침해 보고,
// 그래도 안 되면 스켈레톤이 끝없이 떠 있지 않게 안내 화면을 보여 줘요.

const RELOADED_KEY = 'weon:page-load-reloaded';

const session = {
  get: () => { try { return sessionStorage.getItem(RELOADED_KEY); } catch { return null; } },
  set: () => { try { sessionStorage.setItem(RELOADED_KEY, '1'); return true; } catch { return false; } },
  clear: () => { try { sessionStorage.removeItem(RELOADED_KEY); } catch { /* 저장소를 못 쓰면 무시 */ } },
};

export function startPage(root: Root, loadApp: () => Promise<{ App: ComponentType }>) {
  loadFromSupabase()
    .then(() => chooseProfile(root))
    .then(loadApp)
    .then(({ App }) => {
      session.clear();
      root.render(<App />);
    })
    .catch((error) => {
      console.error('[WEON] 화면을 불러오지 못했어요.', error);
      // 이번 탭에서 아직 새로고침해 보지 않았으면 한 번만
      if (!session.get() && session.set()) {
        window.location.reload();
        return;
      }
      session.clear();
      root.render(<PageLoadError onRetry={() => window.location.reload()} />);
    });
}
