import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import styles from './MyTasks.module.css';
import sk from './MyTasksSkeleton.module.css';
import home from './tabs/HomeTab.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries 등)를 import하지 않아요.

const STATS = ['마감 지남', '오늘 마감', '이번 주 마감 (오늘 포함)', '진행 중', '안 읽은 요청'];
const PANELS = [
  ['마감일이 다가오는 태스크', '중요한 태스크'],
  ['안 읽은 요청', '진행 중인 마일스톤'],
];
const ROW_WIDTHS = ['70%', '55%', '62%'];

/** 나의 태스크(홈 탭)를 불러오는 동안 보여 주는 모양. 제목·라벨처럼 고정된 글자는 그대로, 데이터 자리만 회색 막대 */
export function MyTasksSkeleton() {
  return (
    <AppLayout sidebar={<Sidebar activeMenu="my-tasks" userName="" loading />}>
      <SkeletonGroup label="나의 태스크를 불러오는 중">
        <main className={styles.page}>
          <header className={styles.header}>
            <h1 className={styles.title}>나의 태스크 관리</h1>
            <Skeleton width={260} height={22} />
          </header>

          <div className={[styles.tabRow, sk.tabs].join(' ')}>
            {[40, 72, 84, 104].map((w) => (
              <Skeleton key={w} width={w} height={24} />
            ))}
          </div>

          <div className={home.home}>
            <dl className={home.summary}>
              {STATS.map((label) => (
                <div key={label} className={home.stat}>
                  <dt className={home.statLabel}>{label}</dt>
                  <dd className={sk.statValue}>
                    <Skeleton width={36} height={28} />
                  </dd>
                </div>
              ))}
            </dl>

            <div className={home.grid}>
              {PANELS.map((column) => (
                <div key={column[0]} className={home.column}>
                  {column.map((title) => (
                    <section key={title} className={home.panel}>
                      <h2 className={home.panelHead}>{title}</h2>
                      <div className={sk.rows}>
                        {ROW_WIDTHS.map((w) => (
                          <div key={w} className={sk.row}>
                            <Skeleton width={44} height={22} radius="pill" />
                            <Skeleton width={w} height={18} />
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </main>
      </SkeletonGroup>
    </AppLayout>
  );
}

export default MyTasksSkeleton;
