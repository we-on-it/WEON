import type { CSSProperties } from 'react';
import aiIconUrl from '../../assets/icons/24/ai.svg';
import { Skeleton } from '../../components/Skeleton/Skeleton';
import { DayHeader } from './DayHeader';
import { useDayGrid } from './useDayGrid';
import styles from './MilestoneLoading.module.css';

/** 스켈레톤 막대 4개 (계단식) */
const BAR_COUNT = 4;

export type MilestoneLoadingProps = {
  /** 프로젝트 시작일 · 최종 마감일. 날짜 줄이 이 기간을 보여줘요 (결과 화면과 같은 칸 너비 규칙) */
  startDate: Date;
  endDate: Date;
  /** 오늘. 처음 열 때 가로 스크롤을 오늘이 보이게 맞춰요 (로딩 중엔 오늘 표시는 없어요) */
  today: Date;
};

/**
 * "시작하기" 01 마일스톤 설정 · AI 생성 중 화면의 마일스톤 영역.
 * 월 · 날짜 줄(결과 화면과 같은 규칙: 하루 칸 최소 44, 넘치면 가로 스크롤) + 계단식 스켈레톤 막대 4개,
 * 가운데에 AI 안내 박스를 겹쳐요. 막대 · 안내 박스는 지금 보이는 범위에 그대로 있고 날짜 줄만 스크롤돼요.
 * 로딩 중이라 "+ 새로 만들기" 버튼과 오늘 표시(원 · 세로선)는 그리지 않아요.
 */
export function MilestoneLoading({ startDate, endDate, today }: MilestoneLoadingProps) {
  const grid = useDayGrid({ startDate, endDate, today });

  return (
    <div className={styles.area} aria-busy="true">
      <div ref={grid.scrollRef} className={styles.scroller} onScroll={grid.onScroll}>
        <div className={styles.track} style={{ width: grid.trackWidth }}>
          <DayHeader days={grid.days} dayWidth={grid.dayWidth} scrollLeft={grid.viewport.scrollLeft} />

          <div
            className={styles.stage}
            style={{ '--viewport-width': grid.viewport.width ? `${grid.viewport.width}px` : '100%' } as CSSProperties}
          >
            {/* 막대 자리: 너비 58% · left 0/14/28/42% · top 64 간격 (오른쪽 밖으로 넘치지 않게) */}
            <div className={styles.bars}>
              {Array.from({ length: BAR_COUNT }, (_, i) => (
                <div key={i} className={styles.bar} style={{ '--bar-index': i } as CSSProperties} aria-hidden>
                  {/* sm 막대 안 크기: 깃발 16 · 이름 15px 줄 */}
                  <Skeleton width={16} height={16} radius={4} />
                  <Skeleton width={160} height={15} radius="pill" />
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
      </div>
    </div>
  );
}

export default MilestoneLoading;
