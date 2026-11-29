import { createRoot } from 'react-dom/client';
import '../src/styles/global.css';
import { loadFromSupabase } from '../src/mocks/loadFromSupabase';

// Supabase에서 데이터를 받아온 뒤에 화면 모듈을 불러와요 (my-tasks/main.tsx와 같은 순서).
// 설정 화면은 스켈레톤이 따로 없어서, 받는 동안은 index.html의 배경만 보여요
const root = createRoot(document.getElementById('root')!);

loadFromSupabase()
  .then(() => import('./App'))
  .then(({ App }) => {
    root.render(<App />);
  });
