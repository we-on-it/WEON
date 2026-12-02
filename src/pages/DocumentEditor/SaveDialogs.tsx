import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '../../components/Button/Button';
import { CheckboxIcon } from '../../components/Dropdown/Dropdown';
import { Popup } from '../../components/Popup/Popup';
import { Select, SelectItem } from '../../components/Select/Select';
import { TextInput } from '../../components/TextInput/TextInput';
import type { DocProject } from './documentData';
import { DocPreview, type DocOutline } from './DocPreview';
import styles from './SaveDialogs.module.css';

export type SaveLocation = 'library' | 'computer';
export type SaveFormat = 'docx' | 'pdf' | 'online';

export type SaveToLibraryResult = {
  location: SaveLocation;
  fileName: string;
  /** location=library일 때 */
  projectId?: string;
  format: SaveFormat;
  notify: boolean;
};

export type SaveAsTemplateResult = {
  name: string;
  description: string;
  projectId: string;
  notify: boolean;
};

/* ── 공통 조각 ───────────────────────────────────────── */

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      {htmlFor ? (
        <label className={styles.label} htmlFor={htmlFor}>{label}</label>
      ) : (
        <span className={styles.label}>{label}</span>
      )}
      {children}
    </div>
  );
}

/** 카드형 선택지 (Figma '옵션 / WEON 문서'). 선택되면 brand-weak 배경 + brand 테두리 */
function Choice<V extends string>({ name, value, current, onChange, title, sub, disabled }: {
  name: string; value: V; current: V; onChange: (v: V) => void; title: string; sub: string; disabled?: boolean;
}) {
  return (
    <label className={styles.choice} data-selected={current === value || undefined} data-disabled={disabled || undefined}>
      <input type="radio" name={name} value={value} checked={current === value} disabled={disabled}
        onChange={() => onChange(value)} />
      <strong>{title}</strong>
      <span>{sub}</span>
    </label>
  );
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className={styles.check}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <CheckboxIcon checked={checked} size={24} className={styles.checkIcon} />
      {children}
    </label>
  );
}

function ProjectSelect({ id, projects, value, onChange }: { id: string; projects: DocProject[]; value: string; onChange: (v: string) => void }) {
  return (
    <Select id={id} value={value} onValueChange={onChange} placeholder="프로젝트를 고르세요">
      {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
    </Select>
  );
}

const FORMAT_LABEL: Record<SaveFormat, string> = { docx: 'Word 문서', pdf: 'PDF 문서', online: 'WEON 문서' };
const FORMAT_HINT: Record<SaveFormat, string> = {
  docx: 'Word 파일로 저장해요. 받은 팀원은 내려받아 Word에서 열 수 있어요.',
  pdf: 'PDF로 저장하면 서식이 고정돼서 어디서 열어도 똑같이 보여요.',
  online: 'WEON 문서로 저장하면 팀원이 자료실에서 바로 열어 이어서 수정할 수 있어요.',
};
const COMPUTER_PATH = '다운로드 > WEON';

/* ── 자료실에 저장하기 (Figma node 1087:25229 · 1087:25565) ── */

export type SaveToLibraryDialogProps = {
  open: boolean;
  onClose: () => void;
  onSave: (result: SaveToLibraryResult) => void;
  defaultFileName: string;
  projects: DocProject[];
  defaultProjectId?: string;
  outline: DocOutline;
};

export function SaveToLibraryDialog(props: SaveToLibraryDialogProps) {
  if (!props.open) return null;
  return <SaveToLibraryForm {...props} />;
}

function SaveToLibraryForm({ onClose, onSave, defaultFileName, projects, defaultProjectId, outline }: SaveToLibraryDialogProps) {
  const formId = useId();
  const nameId = useId();
  const projectId = useId();
  const [location, setLocation] = useState<SaveLocation>('library');
  const [fileName, setFileName] = useState(defaultFileName);
  const [project, setProject] = useState(defaultProjectId ?? projects[0]?.id ?? '');
  const [format, setFormat] = useState<SaveFormat>('docx');
  const [notify, setNotify] = useState(true);
  const [tried, setTried] = useState(false);

  // 내 컴퓨터에는 '온라인 문서'로 저장할 수 없어요
  const effectiveFormat: SaveFormat = location === 'computer' && format === 'online' ? 'docx' : format;
  const nameMissing = fileName.trim() === '';
  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify([location, fileName, project, format, notify]);
  const [initialSnapshot] = useState(snapshot);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (nameMissing) return;
    onSave({
      location,
      fileName: fileName.trim(),
      projectId: location === 'library' ? project : undefined,
      format: effectiveFormat,
      notify: location === 'library' && notify,
    });
  };

  const caption = location === 'computer'
    ? `${FORMAT_LABEL[effectiveFormat]} · 1페이지 · 내 컴퓨터 > ${COMPUTER_PATH}`
    : `${FORMAT_LABEL[effectiveFormat]} · 1페이지`;

  return (
    <Popup open onClose={onClose} closeOnDimClick={snapshot === initialSnapshot} className={styles.popup} aria-labelledby={`${formId}-title`}>
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.header}>
          <h2 id={`${formId}-title`}>자료실에 저장하기</h2>
          <p>어디에 저장할지와 파일 형식을 고르세요.</p>
        </header>

        <div className={styles.body}>
          <div className={styles.fields}>
            <Field label="저장 위치">
              <div className={styles.choices} role="radiogroup" aria-label="저장 위치">
                <Choice name={`${formId}-loc`} value="library" current={location} onChange={setLocation}
                  title="프로젝트 자료실" sub="팀원과 함께 보고 이어서 수정해요" />
                <Choice name={`${formId}-loc`} value="computer" current={location} onChange={setLocation}
                  title="내 컴퓨터" sub="내 컴퓨터에 파일로 저장해요" />
              </div>
            </Field>

            <Field label="파일 이름" htmlFor={nameId}>
              <TextInput id={nameId} value={fileName} onChange={(e) => setFileName(e.target.value)}
                invalid={tried && nameMissing} aria-required />
              {tried && nameMissing && <p className={styles.error}>파일 이름을 입력해 주세요.</p>}
            </Field>

            {location === 'library' ? (
              <Field label="저장 프로젝트" htmlFor={projectId}>
                <ProjectSelect id={projectId} projects={projects} value={project} onChange={setProject} />
              </Field>
            ) : (
              <Field label="저장 위치">
                <p className={styles.path}>{COMPUTER_PATH}</p>
              </Field>
            )}

            <Field label="파일 형식">
              <div className={styles.choices} role="radiogroup" aria-label="파일 형식">
                <Choice name={`${formId}-fmt`} value="docx" current={effectiveFormat} onChange={setFormat} title="Word" sub=".docx" />
                <Choice name={`${formId}-fmt`} value="pdf" current={effectiveFormat} onChange={setFormat} title="PDF" sub=".pdf" />
                <Choice name={`${formId}-fmt`} value="online" current={effectiveFormat} onChange={setFormat}
                  title="온라인 문서" sub="바로 열어서 함께 수정" disabled={location === 'computer'} />
              </div>
              <p className={styles.hint}>{FORMAT_HINT[effectiveFormat]}</p>
            </Field>

            {location === 'library' && (
              <Check checked={notify} onChange={setNotify}>팀원에게 새 자료 알림 보내기</Check>
            )}
          </div>

          <DocPreview outline={{ ...outline, title: fileName.trim() || outline.title }} caption={caption} />
        </div>

        <div className={styles.footer}>
          <Button variant="neutral-outlined" onClick={onClose}>취소</Button>
          <Button variant="neutral-solid" type="submit">저장하기</Button>
        </div>
      </form>
    </Popup>
  );
}

/* ── 양식으로 저장하기 (Figma node 1087:26077) ── */

export type SaveAsTemplateDialogProps = {
  open: boolean;
  onClose: () => void;
  onSave: (result: SaveAsTemplateResult) => void;
  defaultName: string;
  defaultDescription: string;
  projects: DocProject[];
  defaultProjectId?: string;
  outline: DocOutline;
};

export function SaveAsTemplateDialog(props: SaveAsTemplateDialogProps) {
  if (!props.open) return null;
  return <SaveAsTemplateForm {...props} />;
}

function SaveAsTemplateForm({ onClose, onSave, defaultName, defaultDescription, projects, defaultProjectId, outline }: SaveAsTemplateDialogProps) {
  const formId = useId();
  const nameId = useId();
  const descId = useId();
  const projectId = useId();
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState(defaultDescription);
  const [project, setProject] = useState(defaultProjectId ?? projects[0]?.id ?? '');
  const [notify, setNotify] = useState(true);
  const [tried, setTried] = useState(false);
  const nameMissing = name.trim() === '';
  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify([name, description, project, notify]);
  const [initialSnapshot] = useState(snapshot);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (nameMissing) return;
    onSave({ name: name.trim(), description: description.trim(), projectId: project, notify });
  };

  return (
    <Popup open onClose={onClose} closeOnDimClick={snapshot === initialSnapshot} className={styles.popup} aria-labelledby={`${formId}-title`}>
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.header}>
          <h2 id={`${formId}-title`}>양식으로 저장하기</h2>
          <p>지금 문서의 구성을 팀 양식으로 만들어, 다음에 같은 형식으로 바로 쓸 수 있어요.</p>
        </header>

        <div className={styles.body}>
          <div className={styles.fields}>
            <Field label="양식 이름" htmlFor={nameId}>
              <TextInput id={nameId} value={name} onChange={(e) => setName(e.target.value)} invalid={tried && nameMissing} aria-required />
              {tried && nameMissing && <p className={styles.error}>양식 이름을 입력해 주세요.</p>}
            </Field>
            <Field label="설명" htmlFor={descId}>
              <TextInput id={descId} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="어떤 내용을 쓰는 양식인지 적어 주세요" />
            </Field>
            <Field label="저장 프로젝트" htmlFor={projectId}>
              <ProjectSelect id={projectId} projects={projects} value={project} onChange={setProject} />
            </Field>
            <Check checked={notify} onChange={setNotify}>팀원에게 새 양식 알림 보내기</Check>
          </div>

          <DocPreview outline={{ ...outline, title: name.trim() || outline.title }} caption="WEON 문서 · 1페이지" />
        </div>

        <div className={styles.footer}>
          <Button variant="neutral-outlined" onClick={onClose}>취소</Button>
          <Button variant="neutral-solid" type="submit">저장하기</Button>
        </div>
      </form>
    </Popup>
  );
}
