import { createRoot } from 'react-dom/client';
import { TeamProjectHome } from '../src/pages/TeamProjectHome/TeamProjectHome';
import '../src/styles/global.css';

createRoot(document.getElementById('root')!).render(
  <TeamProjectHome onOpenMyTasks={() => window.location.assign('../my-tasks/')} />,
);
