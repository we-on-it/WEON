import { createRoot } from 'react-dom/client';
import { AppLayout } from '../src/components/AppLayout/AppLayout';
import { Avatar } from '../src/components/Avatar/Avatar';
import { Sidebar } from '../src/components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams } from '../src/mocks/queries';
import { MyTasks } from '../src/pages/MyTasks/MyTasks';
import '../src/styles/global.css';

const user = getCurrentUser();
const projects = getMyTeams().map((t) => ({ id: t.id, name: t.name, color: t.accent }));

// 공통 틀(AppLayout) + 사이드바 + 나의 태스크 (Storybook Pages/MyTasks와 같은 배치)
function App() {
  return (
    <AppLayout
      sidebar={
        <Sidebar
          activeMenu="my-tasks"
          projects={projects}
          userName={user.name}
          avatar={<Avatar initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={(menu) => {
            if (menu === 'team-project') window.location.href = '../team-project-home/';
          }}
        />
      }
    >
      <MyTasks />
    </AppLayout>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
