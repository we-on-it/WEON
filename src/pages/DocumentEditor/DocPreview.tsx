import styles from './SaveDialogs.module.css';

export type DocOutline = {
  title: string;
  meta?: string;
  /** 제목 2 목록 (섹션 이름) */
  sections: string[];
};

/** 편집기 HTML에서 미리 보기용 뼈대(제목 · 메타 · 섹션 이름)를 뽑아요 */
export function outlineOf(html: string, fallbackTitle: string): DocOutline {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const title = doc.querySelector('h1')?.textContent?.trim() || fallbackTitle;
  const firstP = doc.querySelector('h1 + p')?.textContent?.replace(/\s+/g, ' ').trim();
  const sections = Array.from(doc.querySelectorAll('h2'))
    .map((h) => h.textContent?.trim() ?? '')
    .filter(Boolean);
  return { title, meta: firstP || undefined, sections };
}

const BARS = [216, 172.8, 194.4];

/** Figma 저장 팝업의 '미리 보기' (축소한 용지). 글은 막대로만 보여요 */
export function DocPreview({ outline, caption }: { outline: DocOutline; caption: string }) {
  return (
    <figure className={styles.preview} aria-label="미리 보기">
      <figcaption className={styles.previewLabel}>미리 보기</figcaption>
      <div className={styles.sheet} aria-hidden>
        <p className={styles.sheetTitle}>{outline.title}</p>
        {outline.meta && <p className={styles.sheetMeta}>{outline.meta}</p>}
        <span className={styles.sheetRule} />
        {(outline.sections.length ? outline.sections : ['본문']).map((s, i, all) => (
          <div key={`${s}-${i}`} className={styles.sheetSection}>
            <p>{s}</p>
            {(i === all.length - 1 ? BARS.slice(0, 1) : BARS).map((w, j) => (
              <span key={j} className={styles.sheetBar} style={{ width: w }} />
            ))}
          </div>
        ))}
      </div>
      <p className={styles.previewCaption}>{caption}</p>
    </figure>
  );
}
