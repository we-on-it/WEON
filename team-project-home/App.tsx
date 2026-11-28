import { TeamProjectHome } from '../src/pages/TeamProjectHome/TeamProjectHome';

export function App() {
  return (
    <TeamProjectHome
      onOpenHome={() => window.location.assign('../')}
      onOpenMyTasks={() => window.location.assign('../my-tasks/')}
    />
  );
}
