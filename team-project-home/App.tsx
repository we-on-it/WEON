import { TeamProjectHome } from '../src/pages/TeamProjectHome/TeamProjectHome';

export function App() {
  return <TeamProjectHome onOpenMyTasks={() => window.location.assign('../my-tasks/')} />;
}
