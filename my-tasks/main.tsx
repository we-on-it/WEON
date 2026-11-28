import { createRoot } from 'react-dom/client';
import { loadFromSupabase } from '../src/mocks/loadFromSupabase';
import '../src/styles/global.css';

// Supabase에서 데이터를 받아온 뒤에 화면 모듈을 불러온다.
// 화면 모듈 중에는 불러오는 순간 더미 데이터를 읽는 것이 있어서, 먼저 import하면 받아오기 전 데이터가 박힌다.
loadFromSupabase()
  .then(() => import('./App'))
  .then(({ App }) => {
    createRoot(document.getElementById('root')!).render(<App />);
  });
