import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import styles from './TeamProjectHome.module.css';
import sk from './TeamProjectHomeSkeleton.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries·projectData 등)를 import하지 않아요.

const COLUMNS = [3, 2, 2];

/** 팀 프로젝트 홈(홈 탭)을 불러오는 동안 보여 주는 모양 */
export function TeamProjectHomeSkeleton() {
  return (
    <AppLayout className={styles.page} data-home sidebar={<Sidebar activeMenu="team-project" userName="" loading />}>
      <SkeletonGroup label="팀 프로젝트를 불러오는 중">
        <main className={styles.main}>
          <header className={[styles.header, sk.header].join(' ')}>
            <Skeleton width={280} height={34} />
            <div className={sk.tabs}>
              {[32, 72, 104, 64, 64].map((w, i) => (
                <Skeleton key={i} width={w} height={28} />
              ))}
            </div>
          </header>

          <div className={sk.notice}>
            <Skeleton width={24} circle />
            <Skeleton width="50%" height={18} />
          </div>

          <div className={sk.settings}>
            {[0, 1].map((i) => (
              <div key={i} className={sk.card}>
                <Skeleton width={120} height={22} />
                <Skeleton width="80%" height={16} />
                <Skeleton width="60%" height={16} />
              </div>
            ))}
          </div>

          <div className={sk.milestone}>
            <Skeleton width={220} height={24} />
            <div className={sk.milestoneBar}>
              {[344, 256, 256, 218].map((fr, i) => (
                <Skeleton key={i} height={12} radius={10} style={{ flex: `${fr} 1 0` }} />
              ))}
            </div>
          </div>

          <div className={[styles.board, sk.board].join(' ')}>
            <Skeleton width={160} height={32} />
            <div className={styles.columns}>
              {COLUMNS.map((count, i) => (
                <div key={i} className={styles.column}>
                  <Skeleton width={64} height={18} />
                  {Array.from({ length: count }, (_, j) => (
                    <div key={j} className={sk.task}>
                      <Skeleton width="75%" height={18} />
                      <Skeleton width="45%" height={14} />
                    </div>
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

export default TeamProjectHomeSkeleton;
