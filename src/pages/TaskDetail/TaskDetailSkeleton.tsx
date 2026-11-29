import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Sidebar, type SidebarMenu } from '../../components/Sidebar/Sidebar';
import { Skeleton, SkeletonGroup } from '../../components/Skeleton/Skeleton';
import styles from './TaskDetail.module.css';

// 이 파일은 데이터를 받기 전에 그려지므로 src/mocks(queries 등)를 import하지 않아요.

const META = ['상태', '핵심', '마감일', '담당자'];
const LEFT = ['세부 태스크', '진행 상황 보고', '진행 기록'];
const RIGHT = ['댓글', '첨부 파일', '마일스톤 정보'];
const ROW_WIDTHS = ['70%', '55%', '62%'];

function Panel({ title }: { title: string }) {
  return (
    <section className={styles.panel}>
      <h2 className={styles.panelTitle}>{title}</h2>
      {ROW_WIDTHS.map((w) => (
        <Skeleton key={w} width={w} height={18} />
      ))}
    </section>
  );
}

/** 태스크 상세를 불러오는 동안 보여 주는 모양. 패널 이름처럼 고정된 글자는 그대로, 데이터 자리만 회색 막대 */
export function TaskDetailSkeleton({ activeMenu = 'my-tasks' }: { activeMenu?: SidebarMenu }) {
  return (
    <AppLayout sidebar={<Sidebar activeMenu={activeMenu} userName="" loading />}>
      <SkeletonGroup label="태스크를 불러오는 중">
        <main className={styles.page}>
          <header className={styles.header}>
            <Skeleton width={64} height={32} radius={10} />
            <div className={styles.titleText}>
              <Skeleton width={320} height={36} />
              <Skeleton width="60%" height={22} />
            </div>
            <dl className={styles.meta}>
              {META.map((label) => (
                <div key={label} className={styles.metaItem}>
                  <dt className={styles.metaLabel}>{label}</dt>
                  <dd className={styles.metaValue}>
                    <Skeleton width={96} height={24} />
                  </dd>
                </div>
              ))}
            </dl>
          </header>
          <div className={styles.body}>
            <div className={styles.left}>
              {LEFT.map((title) => (
                <Panel key={title} title={title} />
              ))}
            </div>
            <div className={styles.right}>
              {RIGHT.map((title) => (
                <Panel key={title} title={title} />
              ))}
            </div>
          </div>
        </main>
      </SkeletonGroup>
    </AppLayout>
  );
}

export default TaskDetailSkeleton;
