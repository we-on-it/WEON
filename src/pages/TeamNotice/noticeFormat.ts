import type { NoticeFile } from './noticeData';

const parts = (iso: string) => {
  const map = Object.fromEntries(
    new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );
  return map as Record<'year' | 'month' | 'day' | 'weekday' | 'hour' | 'minute', string>;
};

/** 메타 줄: 2026.11.10 (월) 21:10 */
export function formatNoticeDateTime(iso: string) {
  const p = parts(iso);
  return `${p.year}.${p.month}.${p.day} (${p.weekday}) ${p.hour}:${p.minute}`;
}

/** 타임라인 날짜: 11.10 (월) */
export function formatTimelineDate(iso: string) {
  const p = parts(iso);
  return `${p.month}.${p.day} (${p.weekday})`;
}

/** 파일 아래 줄: PDF · 2.4MB */
export function formatFileMeta(file: Pick<NoticeFile, 'name' | 'size'>) {
  const dot = file.name.lastIndexOf('.');
  const ext = dot > 0 ? file.name.slice(dot + 1).toUpperCase() : '파일';
  const kb = file.size / 1024;
  const size = kb < 1024 ? `${Math.max(1, Math.round(kb))}KB` : `${(kb / 1024).toFixed(1)}MB`;
  return `${ext} · ${size}`;
}
