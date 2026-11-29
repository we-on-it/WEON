import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { DocumentEditor, type DocumentStats } from '../../components/DocumentEditor/DocumentEditor';
import { Icon } from '../../components/Icon/Icon';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { isLoadedFromSupabase, saveDocTemplate, saveDocument } from '../../mocks/loadFromSupabase';
import { demoDocProjects, demoWeeklyMinutes, type DocProject } from './documentData';
import { outlineOf } from './DocPreview';
import {
  SaveAsTemplateDialog,
  SaveToLibraryDialog,
  type SaveAsTemplateResult,
  type SaveToLibraryResult,
} from './SaveDialogs';
import styles from './DocumentEditorView.module.css';

export type DocumentEditorViewProps = {
  /** 문서 제목 (경로 마지막 칸 · 저장 파일 이름 기본값) */
  title?: string;
  /** 시작한 양식 이름. 경로·하단에 보여요 */
  templateName?: string;
  /** 처음 내용 (HTML) */
  content?: string;
  /** 이 문서가 속한 프로젝트 */
  projectId?: string;
  /**
   * DB(documents)의 문서 id. 이어서 편집할 문서면 넘기세요.
   * 없으면 새 문서로 보고 id를 만들어요 (autosaveKey가 있으면 다시 열어도 같은 id)
   */
  documentId?: string;
  projects?: DocProject[];
  /** ‹ 또는 경로의 프로젝트 이름을 눌렀을 때 */
  onBack?: () => void;
  /** 경로의 '자료실'을 눌렀을 때 */
  onOpenLibrary?: () => void;
  /**
   * 자동 저장 키. 넘기면 타자를 멈추고 1초 뒤 이 브라우저(localStorage)에 저장하고, 다시 열면 이어서 보여줘요.
   * Supabase 데이터로 보고 있으면 autosaveKey가 없어도 DB에 임시 문서로 자동 저장해요
   */
  autosaveKey?: string;
  /** 자동 저장 시점마다 HTML을 알려줘요 (서버 저장 연결용) */
  onAutosave?: (html: string) => void;
  onSaveToLibrary?: (result: SaveToLibraryResult & { html: string }) => void;
  onSaveAsTemplate?: (result: SaveAsTemplateResult & { html: string }) => void;
  className?: string;
};

type SaveState = { status: 'idle' } | { status: 'saving' } | { status: 'saved'; at: number } | { status: 'error' };

const readDraft = (key?: string) => {
  if (!key) return null;
  try {
    return window.localStorage.getItem(`weon-doc:${key}`);
  } catch {
    return null;
  }
};
const writeDraft = (key: string, html: string) => {
  try {
    window.localStorage.setItem(`weon-doc:${key}`, html);
  } catch {
    /* 저장소를 못 쓰는 환경이면 조용히 넘어가요 */
  }
};

/** 문서 id. autosaveKey가 있으면 브라우저에 기억해서 다시 열어도 같은 DB 행에 저장해요 */
const resolveDocumentId = (key?: string) => {
  const storageKey = key ? `weon-doc-id:${key}` : null;
  try {
    const saved = storageKey ? window.localStorage.getItem(storageKey) : null;
    if (saved) return saved;
  } catch {
    /* 저장소를 못 쓰면 새로 만들어요 */
  }
  const id = crypto.randomUUID();
  try {
    if (storageKey) window.localStorage.setItem(storageKey, id);
  } catch {
    /* 조용히 넘어가요 */
  }
  return id;
};

function savedLabel(at: number, now: number) {
  const minutes = Math.floor((now - at) / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  return `${Math.floor(minutes / 60)}시간 전`;
}

/**
 * 문서 편집 화면 콘텐츠 영역 (Figma `[웹] 문서 02 · 양식 문서 작성` node 595:15186).
 * 사이드바는 바깥 화면(AppLayout)이 그리고, 이 컴포넌트는 상단 바 · 서식 툴바 · 용지 · 하단 상태를 그려요.
 */
export function DocumentEditorView({
  title = demoWeeklyMinutes.title,
  templateName = demoWeeklyMinutes.templateName,
  content = demoWeeklyMinutes.html,
  projectId = demoWeeklyMinutes.projectId,
  documentId,
  projects = demoDocProjects,
  onBack,
  onOpenLibrary,
  autosaveKey,
  onAutosave,
  onSaveToLibrary,
  onSaveAsTemplate,
  className,
}: DocumentEditorViewProps) {
  const initial = useMemo(() => readDraft(autosaveKey) ?? content, [autosaveKey, content]);
  const [html, setHtml] = useState(initial);
  const [stats, setStats] = useState<DocumentStats>({ characters: 0, text: '' });
  const [save, setSave] = useState<SaveState>(() => (readDraft(autosaveKey) ? { status: 'saved', at: Date.now() } : { status: 'idle' }));
  const [dialog, setDialog] = useState<'library' | 'template' | null>(null);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const [now, setNow] = useState(Date.now);
  const timer = useRef<number | undefined>(undefined);
  // 에디터가 처음 그려질 때 알려주는 내용(=수정 전 기준). 이것과 같으면 수정이 아니에요
  const baseline = useRef<string | null>(null);

  const docId = useMemo(() => documentId ?? resolveDocumentId(autosaveKey), [documentId, autosaveKey]);
  const toDb = isLoadedFromSupabase();
  const autosave = Boolean(autosaveKey || onAutosave || toDb);
  const projectName = projects.find((p) => p.id === projectId)?.name ?? '프로젝트';
  const outline = useMemo(() => outlineOf(html, title), [html, title]);

  // '방금 전 → 1분 전'이 흐르도록 30초마다 다시 그려요
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleChange = (next: string, nextStats: DocumentStats) => {
    setHtml(next);
    setStats(nextStats);
    if (baseline.current === null) baseline.current = next;
    if (next === baseline.current || !autosave) return;
    setSave({ status: 'saving' });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      if (autosaveKey) writeDraft(autosaveKey, next);
      onAutosave?.(next);
      try {
        await saveDocument({ id: docId, teamId: projectId, title, templateName, html: next });
        setSave({ status: 'saved', at: Date.now() });
      } catch (err) {
        console.error('[WEON]', err);
        setSave({ status: 'error' });
      }
      setNow(Date.now());
    }, 1000);
  };

  const showToast = (message: string) => setToast({ message, key: Date.now() });

  return (
    <div className={[styles.view, className].filter(Boolean).join(' ')}>

      {/* 경로 · 저장 버튼 줄은 툴바와 함께 화면 위에 고정돼요 */}
      <DocumentEditor content={initial} onChange={handleChange} className={styles.editor} header={
        <header className={styles.bar}>
          <nav className={styles.path} aria-label="문서 위치">
            {onBack && (
              <button type="button" className={styles.backIcon} onClick={onBack} aria-label={`${projectName}(으)로 돌아가기`}>
                <Icon name="chevron-left" size={20} />
              </button>
            )}
            <ol>
              <li>
                {onBack ? <button type="button" onClick={onBack}>{projectName}</button> : <span>{projectName}</span>}
              </li>
              <li>
                <Icon name="chevron-right" size={16} className={styles.sep} />
                {onOpenLibrary ? <button type="button" onClick={onOpenLibrary}>자료실</button> : <span>자료실</span>}
              </li>
              <li aria-current="page">
                <Icon name="chevron-right" size={16} className={styles.sep} />
                <strong>{templateName || title}</strong>
              </li>
            </ol>
          </nav>

          {autosave && save.status !== 'idle' && (
            <p className={styles.status} role="status" data-status={save.status}>
              <span className={styles.dot} aria-hidden />
              {save.status === 'saving'
                ? '저장 중…'
                : save.status === 'error'
                  ? '저장하지 못했어요'
                  : `자동 저장됨 · ${savedLabel(save.at, now)}`}
            </p>
          )}

          <Button variant="neutral-outlined" size="xsmall" icon="document" onClick={() => setDialog('template')}>
            양식으로 저장하기
          </Button>
          <Button variant="neutral-solid" size="xsmall" icon="folder" onClick={() => setDialog('library')}>
            자료실에 저장하기
          </Button>
        </header>
      } />

      <footer className={styles.foot}>
        <span>글자 수 {stats.characters.toLocaleString('ko-KR')}</span>
        {templateName && <span>양식: {templateName}</span>}
      </footer>

      <SaveToLibraryDialog
        open={dialog === 'library'}
        onClose={() => setDialog(null)}
        defaultFileName={title}
        projects={projects}
        defaultProjectId={projectId}
        outline={outline}
        onSave={async (result) => {
          setDialog(null);
          onSaveToLibrary?.({ ...result, html });
          if (result.location !== 'library') {
            showToast('내 컴퓨터 저장은 준비 중이에요');
            return;
          }
          const teamId = result.projectId ?? projectId;
          try {
            await saveDocument({
              id: docId, teamId, title: result.fileName, templateName, html, library: { format: result.format },
            });
            showToast(`${projects.find((p) => p.id === teamId)?.name ?? ''} 자료실에 저장했어요`.trim());
          } catch (err) {
            console.error('[WEON]', err);
            showToast('자료실에 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요');
          }
        }}
      />
      <SaveAsTemplateDialog
        open={dialog === 'template'}
        onClose={() => setDialog(null)}
        defaultName={`${templateName || title} (${projectName})`}
        defaultDescription={outline.sections.map((s) => s.replace(/^\d+\.\s*/, '')).join(' · ')}
        projects={projects}
        defaultProjectId={projectId}
        outline={outline}
        onSave={async (result) => {
          setDialog(null);
          onSaveAsTemplate?.({ ...result, html });
          try {
            await saveDocTemplate({ teamId: result.projectId, name: result.name, description: result.description, html });
            showToast('팀 양식으로 저장했어요');
          } catch (err) {
            console.error('[WEON]', err);
            showToast('양식을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요');
          }
        }}
      />

      <ToastBar key={toast?.key} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </div>
  );
}

export default DocumentEditorView;
