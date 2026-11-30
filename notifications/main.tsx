import { createRoot } from 'react-dom/client';
// 전역 스타일을 화면 스타일보다 먼저 불러와요 (스켈레톤이 화면 CSS를 함께 불러오므로 순서가 중요)
import '../src/styles/global.css';
import { loadFromSupabase } from '../src/mocks/loadFromSupabase';
import { chooseProfile } from '../src/pages/ProfileSelect/chooseProfile';
import { NotificationCenterSkeleton } from '../src/pages/Notifications/NotificationCenterSkeleton';

// Supabase에서 데이터를 받아온 뒤에 화면 모듈을 불러와요 (my-tasks/main.tsx와 같은 순서).
// 받는 동안에는 스켈레톤(데이터를 읽지 않는 화면 모양)을 먼저 그려 두고, 다 받으면 실제 화면으로 바꿔요.
const root = createRoot(document.getElementById('root')!);
root.render(<NotificationCenterSkeleton />);

loadFromSupabase()
  .then(() => chooseProfile(root))
  .then(() => import('./App'))
  .then(({ App }) => {
    root.render(<App />);
  });
