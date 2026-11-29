import type { CSSProperties } from 'react';
import aiIconUrl from '../../assets/icons/24/ai.svg';
import { Skeleton } from '../../components/Skeleton/Skeleton';
import styles from './MilestoneLoading.module.css';

/** 날짜 줄에 보여줄 날 수 (Figma 18칸) */
const DAY_COUNT = 18;
/** 스켈레톤 막대 4개 (계단식) */
const BAR_COUNT = 4;

export type MilestoneLoadingProps = {
  /** 프로젝트 시작일. 월 표시와 날짜 줄이 이 날부터 시작해요 */
  startDate: Date;
};

/**
 * "시작하기" 01 마일스톤 설정 · AI 생성 중 화면의 마일스톤 영역.
 * 월 · 날짜 줄 + 계단식 스켈레톤 막대 4개, 가운데에 AI 안내 박스를 겹쳐요.
 * 로딩 중이라 "+ 단계 추가" 버튼과 오늘 표시 선은 그리지 않아요.
 */
export function MilestoneLoading({ startDate }: MilestoneLoadingProps) {
  const days = Array.from(
    { length: DAY_COUNT },
    (_, i) => new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i),
  );

  return (
    <div className={styles.area} aria-busy="true">
      <p className={styles.month}>
        {startDate.getFullYear()}년 {startDate.getMonth() + 1}월
      </p>

      <div className={styles.milestone}>
        <ol className={styles.days} aria-hidden>
          {days.map((d) => (
            <li key={d.getTime()} className={styles.day}>
              {d.getDate()}
            </li>
          ))}
        </ol>

        {/* 막대 자리: 너비 58% · left 0/14/28/42% · top 72 간격 (오른쪽 밖으로 넘치지 않게) */}
        <div className={styles.bars}>
          {Array.from({ length: BAR_COUNT }, (_, i) => (
            <div key={i} className={styles.bar} style={{ '--bar-index': i } as CSSProperties} aria-hidden>
              <Skeleton width={24} height={24} radius={6} />
              <Skeleton width={160} height={18} radius="pill" />
            </div>
          ))}

          {/* AI 안내 박스: 막대 영역 정중앙 */}
          <div className={styles.notice} role="status" aria-live="polite">
            <span
              className={styles.noticeIcon}
              style={{ '--ai-icon': `url("${aiIconUrl}")` } as CSSProperties}
              aria-hidden
            />
            <span className={styles.noticeText}>프로젝트 설명을 보고 단계를 나누고 있어요</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MilestoneLoading;
