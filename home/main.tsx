import { createRoot } from 'react-dom/client';
import { loadFromSupabase } from '../src/mocks/loadFromSupabase';
import '../src/styles/global.css';

// 루트 index.html(weonit.kr 첫 화면)이 불러요.
// Supabase에서 데이터를 받아온 뒤에 화면 모듈을 불러온다 (my-tasks/main.tsx와 같은 방식).
// 받아오기에 실패하면 로컬 더미 데이터로 보여준다.
loadFromSupabase()
  .then(() => import('./App'))
  .then(({ App }) => {
    createRoot(document.getElementById('root')!).render(<App />);
  });
