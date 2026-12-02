import { useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { CheckboxIcon } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { TextArea } from '../../components/TextArea/TextArea';
import { TextInput } from '../../components/TextInput/TextInput';
import type { Notice, NoticeFile } from './noticeData';
import { NoticeFileRow } from './NoticeCard';
import styles from './NoticeEditor.module.css';
import { track } from '../../lib/analytics';

/** 작성 팝업이 돌려주는 값 */
export type NoticeDraft = Pick<Notice, 'title' | 'body' | 'pinned' | 'requestConfirm' | 'files'>;

export type NoticeEditorProps = {
  open: boolean;
  /** 넘기면 '공지 수정', 없으면 '공지 작성' */
  notice?: Notice;
  onClose: () => void;
  onSubmit: (draft: NoticeDraft) => void;
};

/**
 * Figma `Popup · 공지 작성` (node 1099:32579) / 공지 수정 (node 1105:32833).
 * 제목·내용은 필수, 첨부 파일은 선택. 파일은 브라우저 안에서만 읽어요 (서버 업로드는 백엔드 연결 후)
 */
export function NoticeEditor({ open, notice, onClose, onSubmit }: NoticeEditorProps) {
  // 열릴 때마다 내용을 새로 채우도록, 열려 있을 때만 폼을 그려요
  if (!open) return null;
  return <EditorForm key={notice?.id ?? 'new'} notice={notice} onClose={onClose} onSubmit={onSubmit} />;
}

function EditorForm({ notice, onClose, onSubmit }: Omit<NoticeEditorProps, 'open'>) {
  const isEdit = Boolean(notice);
  const formId = useId();
  const titleId = useId();
  const bodyId = useId();
  const fileInput = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(notice?.title ?? '');
  const [body, setBody] = useState(notice?.body ?? '');
  const [files, setFiles] = useState<NoticeFile[]>(notice?.files ?? []);
  const [pinned, setPinned] = useState(notice?.pinned ?? false);
  const [requestConfirm, setRequestConfirm] = useState(notice?.requestConfirm ?? true);
  const [triedSubmit, setTriedSubmit] = useState(false);

  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify([title, body, files.map((f) => f.id), pinned, requestConfirm]);
  const [initialSnapshot] = useState(snapshot);
  const titleMissing = title.trim() === '';
  const bodyMissing = body.trim() === '';

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const added = Array.from(list).map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      url: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...added]);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTriedSubmit(true);
    if (titleMissing || bodyMissing) return;
    // 제목 · 내용은 보내지 않아요
    track('notice_submit', { is_new: !notice, pinned, request_confirm: requestConfirm, file_count: files.length });
    onSubmit({ title: title.trim(), body: body.trim(), files, pinned, requestConfirm });
  };

  return (
    <Popup
      open
      onClose={onClose}
      closeOnDimClick={snapshot === initialSnapshot}
      className={styles.popup}
      aria-labelledby={`${formId}-title`}
      actions={
        <>
          <Button variant="neutral-weak" onClick={onClose}>
            취소
          </Button>
          <Button variant="neutral-solid" type="submit" form={formId}>
            {isEdit ? '수정하기' : '등록하기'}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.header}>
          <h2 id={`${formId}-title`} className={styles.heading}>
            {isEdit ? '공지 수정' : '공지 작성'}
          </h2>
          <p className={styles.lead}>
            {isEdit
              ? '저장하면 공지에 ‘수정됨’이 표시되고, 팀원에게 다시 알림이 가요.'
              : '등록하면 공지 타임라인 맨 위에 올라가고, 팀원 모두에게 알림이 가요.'}
          </p>
        </header>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={titleId}>
            제목
          </label>
          <TextInput
            id={titleId}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="공지 제목을 입력해 주세요"
            invalid={triedSubmit && titleMissing}
            aria-required
            aria-describedby={triedSubmit && titleMissing ? `${titleId}-error` : undefined}
          />
          {triedSubmit && titleMissing && (
            <p id={`${titleId}-error`} className={styles.error}>
              제목을 입력해 주세요.
            </p>
          )}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor={bodyId}>
            내용
          </label>
          <TextArea
            id={bodyId}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="팀원에게 알릴 내용을 입력해 주세요"
            className={styles.textarea}
            invalid={triedSubmit && bodyMissing}
            aria-required
            aria-describedby={triedSubmit && bodyMissing ? `${bodyId}-error` : undefined}
          />
          {triedSubmit && bodyMissing && (
            <p id={`${bodyId}-error`} className={styles.error}>
              내용을 입력해 주세요.
            </p>
          )}
        </div>

        <div className={styles.field}>
          <span className={styles.label}>
            첨부 파일 <small className={styles.optional}>선택</small>
          </span>
          {files.length > 0 && (
            <ul className={styles.files}>
              {files.map((file) => (
                <li key={file.id}>
                  <NoticeFileRow file={file} onRemove={() => setFiles((prev) => prev.filter((f) => f.id !== file.id))} />
                </li>
              ))}
            </ul>
          )}
          <button type="button" className={styles.dropzone} onClick={() => fileInput.current?.click()}>
            <Icon name="plus" size={16} />
            파일 추가
          </button>
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <div className={styles.options}>
          <label className={styles.check}>
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            <CheckboxIcon checked={pinned} size={24} className={styles.checkIcon} />
            상단에 고정
          </label>
          <label className={styles.check}>
            <input type="checkbox" checked={requestConfirm} onChange={(e) => setRequestConfirm(e.target.checked)} />
            <CheckboxIcon checked={requestConfirm} size={24} className={styles.checkIcon} />
            팀원에게 확인 요청하기
          </label>
        </div>
      </form>
    </Popup>
  );
}
