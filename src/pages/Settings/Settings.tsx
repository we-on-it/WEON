import { useState } from 'react';
import { TabItem, Tabs } from '../../components/Tab/Tab';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { AccountTab } from './AccountTab';
import { NotificationsTab } from './NotificationsTab';
import { ProfileTab } from './ProfileTab';
import { ProjectsTab } from './ProjectsTab';
import {
  SETTINGS_TAB_LABEL,
  SETTINGS_TABS,
  demoNotificationPrefs,
  getDemoProfile,
  getDemoProjects,
  type NotificationPrefs,
  type SettingsProfile,
  type SettingsProject,
  type SettingsTab,
} from './settingsData';
import styles from './Settings.module.css';

export type SettingsProps = {
  /** 지금 탭. 넘기지 않으면 안에서 기억해요 (주소에 남기려면 tab + onTabChange) */
  tab?: SettingsTab;
  onTabChange?: (tab: SettingsTab) => void;
  profile?: SettingsProfile;
  projects?: SettingsProject[];
  notificationPrefs?: NotificationPrefs;
  onSaveProfile?: (next: { name: string }) => void;
  onChangePhoto?: () => void;
  onChangePassword?: () => void;
  onOpenProject?: (id: string) => void;
  /** 프로젝트 나가기. 목록에서 바로 빠지고, 토스트의 되돌리기로 취소할 수 있어요 (되돌리기 시간이 지나면 불려요) */
  onLeaveProject?: (id: string) => void;
  /** 참여 프로젝트 ⋯ > 설정 */
  onOpenProjectSettings?: (id: string) => void;
  onCreateProject?: () => void;
  onSaveNotifications?: (next: NotificationPrefs) => void;
  onLogout?: () => void;
  onWithdraw?: () => void;
};

type Toast = { message: string; key: number; undo?: () => void; commit?: () => void };

/**
 * 설정 화면 콘텐츠 영역 (Figma `Setting` 섹션 node 1131:36690).
 * 사이드바는 바깥(AppLayout)이 그리고, 이 컴포넌트는 제목 · 탭 · 설정 카드를 그려요.
 * 저장은 콜백으로 알려만 줘요. 서버 저장은 쓰는 쪽에서 연결하세요.
 */
export function Settings({
  tab: tabProp,
  onTabChange,
  profile = getDemoProfile(),
  projects: projectsProp,
  notificationPrefs = demoNotificationPrefs,
  onSaveProfile,
  onChangePhoto,
  onChangePassword,
  onOpenProject,
  onLeaveProject,
  onOpenProjectSettings,
  onCreateProject,
  onSaveNotifications,
  onLogout,
  onWithdraw,
}: SettingsProps) {
  const [tabState, setTabState] = useState<SettingsTab>('profile');
  const tab = tabProp ?? tabState;
  const [projects, setProjects] = useState(() => projectsProp ?? getDemoProjects());
  const [toast, setToast] = useState<Toast | null>(null);

  const changeTab = (next: string) => {
    const t = next as SettingsTab;
    setTabState(t);
    onTabChange?.(t);
  };
  const show = (t: Omit<Toast, 'key'>) => {
    toast?.commit?.(); // 앞 토스트의 되돌리기 기회가 끝났어요
    setToast({ ...t, key: Date.now() });
  };

  const leave = (id: string) => {
    const index = projects.findIndex((p) => p.id === id);
    const project = projects[index];
    if (!project) return;
    setProjects((list) => list.filter((p) => p.id !== id));
    show({
      message: `${project.name}에서 나갔어요`,
      undo: () => setProjects((list) => [...list.slice(0, index), project, ...list.slice(index)]),
      commit: () => onLeaveProject?.(id),
    });
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>설정</h1>
        <p className={styles.subtitle}>계정과 참여 프로젝트, 알림을 관리해요</p>
      </header>

      <Tabs value={tab} onValueChange={changeTab} aria-label="설정 메뉴">
        {SETTINGS_TABS.map((t) => (
          <TabItem key={t} value={t}>
            {SETTINGS_TAB_LABEL[t]}
          </TabItem>
        ))}
      </Tabs>

      {tab === 'profile' && (
        <ProfileTab
          profile={profile}
          onChangePhoto={onChangePhoto}
          onChangePassword={onChangePassword}
          onSave={(next) => {
            onSaveProfile?.(next);
            show({ message: '내 정보를 저장했어요' });
          }}
        />
      )}
      {tab === 'projects' && (
        <ProjectsTab projects={projects} onOpenProject={onOpenProject} onLeaveProject={leave} onCreateProject={onCreateProject} onOpenProjectSettings={onOpenProjectSettings} />
      )}
      {tab === 'notifications' && (
        <NotificationsTab
          prefs={notificationPrefs}
          onSave={(next) => {
            onSaveNotifications?.(next);
            show({ message: '알림 설정을 저장했어요' });
          }}
        />
      )}
      {tab === 'account' && <AccountTab profile={profile} projects={projects} onLogout={onLogout} onWithdraw={onWithdraw} />}

      <ToastBar
        key={toast?.key}
        open={toast !== null}
        message={toast?.message ?? ''}
        undo={Boolean(toast?.undo)}
        onUndo={() => {
          // ToastBar는 되돌리기 뒤에 onClose도 불러요. 되돌린 일은 확정하지 않게 commit을 지워요
          if (toast) {
            toast.undo?.();
            toast.commit = undefined;
          }
          setToast(null);
        }}
        onClose={() => {
          toast?.commit?.();
          setToast(null);
        }}
      />
    </div>
  );
}

export default Settings;
