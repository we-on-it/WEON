import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import calendarPanel from '../../components/Calendar/Calendar.module.css';
import styles from './Home.module.css';
import sk from './HomeSkeleton.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries·homeData 등)를 import하지 않아요.

/** 줄 하나: 왼쪽 동그라미(아바타·체크) + 글자 두 줄 */
function RowSkeleton({ title }: { title: string }) {
  return (
    <div className={sk.row}>
      <Skeleton width={32} circle />
      <div className={sk.rowText}>
        <Skeleton width={title} height={16} />
        <Skeleton width="35%" height={12} />
      </div>
    </div>
  );
}

const ROW_WIDTHS = ['72%', '58%', '66%', '50%'];

/** 홈 화면을 불러오는 동안 보여 주는 모양. 제목처럼 고정된 글자는 그대로, 데이터 자리만 회색 막대 */
export function HomeSkeleton() {
  return (
    <AppLayout className={styles.page} sidebar={<Sidebar activeMenu="home" userName="" loading />}>
      <SkeletonGroup label="홈 화면을 불러오는 중">
        <main className={styles.main}>
          <header className={styles.greeting}>
            <Skeleton width={420} height={34} />
            <Skeleton width={240} height={24} />
          </header>

          <div className={styles.sections}>
            {/* 캘린더 패널 (공통 Calendar 패널 틀 · 제목 줄 + 요일 칸 7개) */}
            <section className={calendarPanel.panel}>
              <div className={sk.calendarHead}>
                <Skeleton width={200} height={28} />
                <Skeleton width={136} height={36} radius="pill" className={sk.toggle} />
              </div>
              <div className={sk.week}>
                {Array.from({ length: 7 }, (_, i) => (
                  <Skeleton key={i} height={132} radius={14} className={sk.day} />
                ))}
              </div>
            </section>

            <div className={styles.pair}>
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>나에게 온 요청</h2>
                </div>
                <div className={styles.card}>
                  <div className={sk.rows}>
                    {ROW_WIDTHS.slice(0, 3).map((w) => (
                      <RowSkeleton key={w} title={w} />
                    ))}
                  </div>
                </div>
              </section>

              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.sectionTitle}>나의 할 일</h2>
                </div>
                <div className={styles.card}>
                  <div className={sk.rows}>
                    {ROW_WIDTHS.map((w) => (
                      <RowSkeleton key={w} title={w} />
                    ))}
                  </div>
                </div>
              </section>
            </div>

            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>할 일</h2>
              </div>
              <div className={styles.card}>
                <div className={sk.rows}>
                  {ROW_WIDTHS.map((w) => (
                    <RowSkeleton key={w} title={w} />
                  ))}
                </div>
              </div>
            </section>
          </div>
        </main>
      </SkeletonGroup>
    </AppLayout>
  );
}

export default HomeSkeleton;
