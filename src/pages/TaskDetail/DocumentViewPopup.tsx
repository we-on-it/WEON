import { DocumentEditor } from '../../components/DocumentEditor/DocumentEditor';
import { Popup } from '../../components/Popup/Popup';
import type { TeamDocument } from '../../mocks/types';

/**
 * 첨부한 자료실 문서 보기 (읽기 전용). 문서 편집기를 툴바 없이 그대로 써서 자료실과 같은 모양으로 보여 줘요.
 * 편집기가 자기 서식에 없는 태그 · 속성은 버리므로 저장된 HTML을 그대로 넣어도 돼요.
 */
export function DocumentViewPopup({ document, onClose }: { document: TeamDocument | null; onClose: () => void }) {
  return (
    <Popup open={document !== null} onClose={onClose} title={document?.title ?? ''}>
      {document && <DocumentEditor key={document.id} content={document.contentHtml} editable={false} />}
    </Popup>
  );
}

export default DocumentViewPopup;
