import { Fragment } from 'react';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import { TabItem, Tabs } from '../../components/Tab/Tab';
import { SETTINGS_TAB_LABEL, SETTINGS_TABS, type SettingsTab } from './settingsTabs';
import styles from './Settings.module.css';
import sk from './SettingsSkeleton.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries · settingsData 등)를 import하지 않아요.

/** 섹션 제목 (Title SemiBold 한 줄) */
const Title = ({ width = 120, gap }: { width?: number; gap?: boolean }) => (
  <Skeleton width={width} height={26} className={gap ? styles.sectionGap : undefined} />
);

/** 섹션 머리: 제목 + 설명 (알림 설정의 groupHead) */
function GroupHead({ desc }: { desc: number }) {
  return (
    <div className={styles.groupHead}>
      <Title />
      <Skeleton width={desc} height={22} />
    </div>
  );
}

/** 줄 하나: 제목 · 설명 자리 + 오른쪽 컨트롤 자리 */
function RowSkeleton({
  title,
  desc,
  control,
  controlHeight = 39,
  line,
}: {
  title: number | string;
  desc?: number | string;
  control: number;
  controlHeight?: number;
  line?: boolean;
}) {
  return (
    <div className={[styles.row, line && styles.rowLine].filter(Boolean).join(' ')}>
      <div className={[styles.rowText, sk.rowText].join(' ')}>
        <Skeleton width={title} height={24} />
        {desc !== undefined && <Skeleton width={desc} height={20} />}
      </div>
      <Skeleton width={control} height={controlHeight} radius={controlHeight < 30 ? 6 : 12} />
    </div>
  );
}

const Divider = () => <div className={styles.divider} aria-hidden />;

function ProfileSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.profile}>
        <Skeleton width={48} circle />
        <div className={[styles.profileText, sk.rowText].join(' ')}>
          <Skeleton width={96} height={24} />
          <Skeleton width={180} height={18} />
        </div>
        <Skeleton width={120} height={39} radius={12} />
      </div>
      <div className={styles.fields}>
        {['이름', '이메일'].map((label) => (
          <div key={label} className={sk.field}>
            <Skeleton width={40} height={18} />
            <Skeleton height={48} radius={12} />
            <Skeleton width={160} height={16} />
          </div>
        ))}
      </div>
      <RowSkeleton title={64} desc={140} control={84} line />
      <div className={styles.footer}>
        <Skeleton width={84} height={39} radius={12} />
      </div>
    </div>
  );
}

function ProjectsSkeleton() {
  const widths = ['40%', '32%', '48%'];
  return (
    <div className={[styles.card, styles.cardList].join(' ')}>
      <Title width={160} />
      <div className={styles.list}>
        {widths.map((w, i) => (
          <Fragment key={w}>
            {i > 0 && <Divider />}
            <RowSkeleton title={w} desc={220} control={140} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function NotificationsSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.group}>
        <GroupHead desc={460} />
        {/* 받는 방법 표 (알림 종류 3줄) */}
        <Skeleton height={263} radius={16} />
      </div>
      <div className={styles.group}>
        <Title />
        <RowSkeleton title={96} desc={280} control={120} controlHeight={32} line />
        <RowSkeleton title={112} desc={300} control={20} controlHeight={20} line />
      </div>
      <div className={styles.group}>
        <GroupHead desc={300} />
        <RowSkeleton title={96} control={20} controlHeight={20} line />
      </div>
      <div className={styles.group}>
        <Title width={180} />
        <RowSkeleton title={128} desc={140} control={240} controlHeight={32} line />
        <RowSkeleton title={112} desc={300} control={40} controlHeight={24} line />
      </div>
      <div className={styles.footer}>
        <Skeleton width={84} height={39} radius={12} />
      </div>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className={[styles.card, styles.cardList].join(' ')}>
      <Title width={64} />
      <RowSkeleton title={96} desc={200} control={84} />
      <Divider />
      <RowSkeleton title={72} desc={160} control={84} />
      <Title width={84} gap />
      <RowSkeleton title={72} desc={320} control={84} />
    </div>
  );
}

const BODY: Record<SettingsTab, () => React.JSX.Element> = {
  profile: ProfileSkeleton,
  projects: ProjectsSkeleton,
  notifications: NotificationsSkeleton,
  account: AccountSkeleton,
};

/**
 * 설정 화면을 불러오는 동안 보여 주는 모양.
 * 제목 · 탭처럼 고정된 글자는 그대로, 카드 안 데이터 자리만 회색 막대예요. 탭은 주소의 ?tab=을 따라요
 */
export function SettingsSkeleton({ tab = 'profile' }: { tab?: SettingsTab }) {
  const Body = BODY[tab];
  return (
    <AppLayout sidebar={<Sidebar activeMenu="settings" userName="" loading />}>
      <SkeletonGroup label="설정을 불러오는 중">
        <div className={styles.page}>
          <header className={styles.header}>
            <h1 className={styles.title}>설정</h1>
            <p className={styles.subtitle}>계정과 참여 프로젝트, 알림을 관리해요</p>
          </header>

          {/* 불러오는 동안은 탭을 눌러도 바뀌지 않아요 */}
          <Tabs value={tab} onValueChange={() => {}} aria-label="설정 메뉴">
            {SETTINGS_TABS.map((t) => (
              <TabItem key={t} value={t}>
                {SETTINGS_TAB_LABEL[t]}
              </TabItem>
            ))}
          </Tabs>

          <Body />
        </div>
      </SkeletonGroup>
    </AppLayout>
  );
}

export default SettingsSkeleton;
