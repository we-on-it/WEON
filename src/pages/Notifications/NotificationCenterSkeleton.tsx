import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import styles from './NotificationCenter.module.css';
import sk from './NotificationCenterSkeleton.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries 등)를 import하지 않아요.
// (notificationData.ts도 queries를 불러와서, 탭 이름은 여기에 따로 적어요. 바꾸면 같이 바꿔 주세요)
const TABS = ['전체', '리마인드', '팀 활동', '공지 변경'];
const GROUPS = [
  { label: '오늘', rows: ['62%', '48%', '56%'] },
  { label: '어제', rows: ['52%', '66%'] },
];

/** 알림센터를 불러오는 동안 보여 주는 모양. 제목·탭 이름처럼 고정된 글자는 그대로, 데이터 자리만 회색 막대 */
export function NotificationCenterSkeleton() {
  return (
    <AppLayout sidebar={<Sidebar activeMenu="notifications" userName="" loading />}>
      <SkeletonGroup label="알림을 불러오는 중">
        <div className={styles.page}>
          <header className={styles.header}>
            <div className={styles.headerText}>
              <h1 className={styles.title}>알림</h1>
              <Skeleton width={220} height={22} />
            </div>
          </header>

          <div className={styles.toolbar}>
            <div className={[styles.tabs, sk.tabs].join(' ')}>
              {TABS.map((label) => (
                <span key={label} className={sk.tab}>
                  {label}
                </span>
              ))}
            </div>
            <Skeleton width={140} height={40} radius="pill" />
            <Skeleton width={150} height={40} radius="pill" />
          </div>

          <section className={styles.list}>
            {GROUPS.map((g) => (
              <div key={g.label} className={styles.group}>
                <h2 className={styles.day}>{g.label}</h2>
                <div className={styles.items}>
                  {g.rows.map((w) => (
                    <div key={w} className={sk.row}>
                      <div className={sk.rowBody}>
                        <Skeleton width={120} height={16} />
                        <Skeleton width={w} height={20} />
                      </div>
                      <Skeleton width={48} height={16} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </SkeletonGroup>
    </AppLayout>
  );
}

export default NotificationCenterSkeleton;
