import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../Dropdown/Dropdown';
import { FilterButton } from '../FilterButton/FilterButton';
import { Icon, type IconProps } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import styles from './DocumentEditor.module.css';

/** 글자색 선택지. 팀 semantic·accent 변수만 씁니다 */
export const TEXT_COLORS = [
  { label: '기본', value: null },
  { label: '회색', value: 'var(--foreground-tertiary)' },
  { label: '브랜드', value: 'var(--foreground-brand)' },
  { label: '빨강', value: 'var(--foreground-critical)' },
  { label: '주황', value: 'var(--foreground-warning)' },
  { label: '초록', value: 'var(--foreground-success)' },
  { label: '보라', value: 'var(--accent-foreground-purple)' },
  { label: '분홍', value: 'var(--accent-foreground-pink)' },
] as const;

/** 형광펜 선택지 (Figma 예시는 노랑) */
export const HIGHLIGHT_COLORS = [
  { label: '없음', value: null },
  { label: '노랑', value: 'var(--palette-yellow-200)' },
  { label: '브랜드', value: 'var(--fill-brand-weak)' },
  { label: '빨강', value: 'var(--fill-critical-weak)' },
  { label: '초록', value: 'var(--fill-success-weak)' },
  { label: '보라', value: 'var(--accent-background-purple)' },
  { label: '분홍', value: 'var(--accent-background-pink)' },
] as const;

const BLOCKS = [
  { value: 'p', label: '본문' },
  { value: 'h1', label: '제목 1' },
  { value: 'h2', label: '제목 2' },
  { value: 'h3', label: '제목 3' },
] as const;

export type DocumentStats = { characters: number; text: string };

export type DocumentEditorProps = {
  /** 처음 보여줄 내용 (HTML). 저장된 문서를 불러올 때 여기에 넣어요 */
  content?: string;
  /** 내용이 바뀔 때마다 HTML과 글자 수를 알려줘요. 저장 기능은 여기에 연결하세요 */
  onChange?: (html: string, stats: DocumentStats) => void;
  /** false면 읽기 전용 (툴바 숨김) */
  editable?: boolean;
  /** 빈 줄에 보이는 안내 문구 */
  placeholder?: string;
  /**
   * 툴바 위에 같이 붙여 둘 내용 (예: 문서 경로 · 저장 버튼 줄).
   * 넘기면 이 내용과 툴바가 한 덩어리로 화면 위에 고정돼요
   */
  header?: ReactNode;
  className?: string;
};

/**
 * 문서 편집기 (Tiptap 기반). Figma `[웹] 문서 02 · 양식 문서 작성` (node 595:15186)의 서식 툴바 + A4 용지.
 * 서식 편집까지만 지원하고, 저장·불러오기는 `content` / `onChange`로 바깥에 맡깁니다.
 */
export function DocumentEditor({
  content = '',
  onChange,
  editable = true,
  placeholder = '내용을 입력하세요',
  header,
  className,
}: DocumentEditorProps) {
  // onChange가 매 렌더마다 바뀌어도 에디터를 다시 만들지 않도록 ref에 보관
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      FontSize,
      Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: true }),
      CharacterCount,
      Placeholder.configure({ placeholder, showOnlyCurrent: false }),
    ],
    content,
    editable,
    immediatelyRender: false,
    onCreate: ({ editor }) => onChangeRef.current?.(editor.getHTML(), statsOf(editor)),
    onUpdate: ({ editor }) => onChangeRef.current?.(editor.getHTML(), statsOf(editor)),
  });

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      {header !== undefined ? (
        <div className={styles.top}>
          {header}
          {editor && editable && <Toolbar editor={editor} />}
        </div>
      ) : (
        editor && editable && <Toolbar editor={editor} />
      )}
      <div className={styles.paper}>
        <EditorContent editor={editor} className={styles.content} />
      </div>
    </div>
  );
}

const statsOf = (editor: Editor): DocumentStats => ({
  characters: editor.storage.characterCount?.characters?.() ?? editor.getText().length,
  text: editor.getText(),
});

// ── 툴바 (Figma 서식 툴바 node 595:15248) ────────────────

function Toolbar({ editor }: { editor: Editor }) {
  // 커서 위치가 바뀔 때마다 버튼 눌림 상태를 다시 계산
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      block: e.isActive('heading', { level: 1 })
        ? 'h1'
        : e.isActive('heading', { level: 2 })
          ? 'h2'
          : e.isActive('heading', { level: 3 })
            ? 'h3'
            : 'p',
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      color: (e.getAttributes('textStyle').color as string | undefined) ?? null,
      highlight: (e.getAttributes('highlight').color as string | undefined) ?? null,
      alignCenter: e.isActive({ textAlign: 'center' }),
      alignRight: e.isActive({ textAlign: 'right' }),
      bulletList: e.isActive('bulletList'),
      orderedList: e.isActive('orderedList'),
      canIndent: e.can().sinkListItem('listItem'),
      link: e.isActive('link'),
      linkHref: (e.getAttributes('link').href as string | undefined) ?? '',
    }),
  });

  const chain = () => editor.chain().focus();
  const imageInput = useRef<HTMLInputElement>(null);

  const setBlock = (v: string) => {
    if (v === 'p') chain().setParagraph().run();
    else chain().setHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run();
  };

  const insertImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => chain().setImage({ src: String(reader.result), alt: file.name }).run();
    reader.readAsDataURL(file);
  };

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="서식">
      <ToolButton label="실행 취소 (Ctrl+Z)" icon="undo" disabled={!s.canUndo} onClick={() => chain().undo().run()} />
      <ToolButton label="다시 실행 (Ctrl+Shift+Z)" icon="redo" disabled={!s.canRedo} onClick={() => chain().redo().run()} />
      <Divider />

      <DropdownMenu
        width={160}
        trigger={
          <FilterButton type="neutral-ghost" aria-label={`문단 형식: ${BLOCKS.find((b) => b.value === s.block)?.label}`}>
            {BLOCKS.find((b) => b.value === s.block)?.label ?? '본문'}
          </FilterButton>
        }
      >
        <MenuRadioGroup value={s.block} onValueChange={setBlock}>
          {BLOCKS.map((b) => (
            <MenuRadioItem key={b.value} value={b.value} label={b.label} />
          ))}
        </MenuRadioGroup>
      </DropdownMenu>
      <Divider />

      <ToolButton label="굵게 (Ctrl+B)" icon="bold" active={s.bold} onClick={() => chain().toggleBold().run()} />
      <ToolButton label="기울임 (Ctrl+I)" icon="italic" active={s.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolButton label="밑줄 (Ctrl+U)" icon="underline" active={s.underline} onClick={() => chain().toggleUnderline().run()} />
      <ToolButton label="취소선" icon="strikethrough" active={s.strike} onClick={() => chain().toggleStrike().run()} />
      <Divider />

      <ColorPicker
        label="글자 색"
        icon="text-color"
        options={TEXT_COLORS}
        current={s.color}
        kind="text"
        onPick={(v) => (v ? chain().setColor(v).run() : chain().unsetColor().run())}
      />
      <ColorPicker
        label="형광펜"
        icon="highlight"
        options={HIGHLIGHT_COLORS}
        current={s.highlight}
        kind="fill"
        onPick={(v) => (v ? chain().setHighlight({ color: v }).run() : chain().unsetHighlight().run())}
      />
      <Divider />

      <ToolButton
        label="왼쪽 정렬"
        icon="align-left"
        active={!s.alignCenter && !s.alignRight}
        onClick={() => chain().setTextAlign('left').run()}
      />
      <ToolButton label="가운데 정렬" icon="align-center" active={s.alignCenter} onClick={() => chain().setTextAlign('center').run()} />
      <ToolButton label="오른쪽 정렬" icon="align-right" active={s.alignRight} onClick={() => chain().setTextAlign('right').run()} />
      <Divider />

      <ToolButton label="글머리표" icon="list-bullet" active={s.bulletList} onClick={() => chain().toggleBulletList().run()} />
      <ToolButton label="번호 목록" icon="list-number" active={s.orderedList} onClick={() => chain().toggleOrderedList().run()} />
      <ToolButton
        label="들여쓰기 (Tab · 내어쓰기 Shift+Tab)"
        icon="indent"
        disabled={!s.canIndent}
        onClick={() => chain().sinkListItem('listItem').run()}
      />
      <Divider />

      <LinkButton editor={editor} active={s.link} href={s.linkHref} />
      <ToolButton label="이미지" icon="image" onClick={() => imageInput.current?.click()} />
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          insertImage(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

type ToolButtonProps = {
  label: string;
  icon: IconName;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

function ToolButton({ label, icon, active = false, disabled, onClick }: ToolButtonProps) {
  return (
    <button
      type="button"
      className={styles.tool}
      aria-label={label}
      title={label}
      aria-pressed={active}
      data-active={active || undefined}
      disabled={disabled}
      // 버튼을 눌러도 에디터의 선택 영역이 풀리지 않게
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon {...({ name: icon } as IconProps)} size={18} />
    </button>
  );
}

function Divider() {
  return (
    <span className={styles.divider} aria-hidden>
      <span />
    </span>
  );
}

/** 버튼을 누르면 아래에 뜨는 작은 창. 바깥을 누르거나 Esc를 누르면 닫혀요 */
function Popover({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} className={styles.popover}>
      {children}
    </div>
  );
}

function ColorPicker({
  label,
  icon,
  options,
  current,
  kind,
  onPick,
}: {
  label: string;
  icon: IconName;
  options: readonly { label: string; value: string | null }[];
  current: string | null;
  kind: 'text' | 'fill';
  onPick: (value: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.anchor}>
      <ToolButton label={label} icon={icon} active={open} onClick={() => setOpen((o) => !o)} />
      <Popover open={open} onClose={() => setOpen(false)}>
        <div className={styles.swatches} role="listbox" aria-label={label}>
          {options.map((o) => (
            <button
              key={o.label}
              type="button"
              role="option"
              aria-selected={current === o.value}
              title={o.label}
              aria-label={o.label}
              className={styles.swatch}
              data-selected={current === o.value || undefined}
              style={kind === 'text' ? { color: o.value ?? undefined } : { background: o.value ?? undefined }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onPick(o.value);
                setOpen(false);
              }}
            >
              {kind === 'text' ? '가' : o.value === null ? <Icon name="close" size={16} /> : null}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}

function LinkButton({ editor, active, href }: { editor: Editor; active: boolean; href: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');

  const apply = () => {
    const v = url.trim();
    if (!v) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      const withProtocol = /^[a-z]+:\/\//i.test(v) ? v : `https://${v}`;
      editor.chain().focus().extendMarkRange('link').setLink({ href: withProtocol }).run();
    }
    setOpen(false);
  };

  return (
    <div className={styles.anchor}>
      <ToolButton
        label="링크"
        icon="link"
        active={active || open}
        onClick={() => {
          setUrl(href);
          setOpen((o) => !o);
        }}
      />
      <Popover open={open} onClose={() => setOpen(false)}>
        <form
          className={styles.linkForm}
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <input
            autoFocus
            className={styles.input}
            type="text"
            inputMode="url"
            placeholder="https://"
            aria-label="링크 주소"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="submit" className={styles.applyButton}>
            적용
          </button>
          {active && (
            <button
              type="button"
              className={styles.removeButton}
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run();
                setOpen(false);
              }}
            >
              삭제
            </button>
          )}
        </form>
      </Popover>
    </div>
  );
}

export default DocumentEditor;
