import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Icon } from '@astryxdesign/core/Icon'
import { CHATGPT_URL } from './config.js'
import { COLOR, cardStyle } from '../../shared/tokens.js'

// ChatGPT 창을 연 뒤 일정표 위쪽에 떠 있는 안내 + [ChatGPT 답 붙여넣기] (PLANNING_AI.md 4·6장)
// state = { blocked: 팝업이 막힘, long: 질문이 길어 주소에 못 넣음 }
// 버튼을 누르면 클립보드를 읽어 onPaste(글). 못 읽으면 붙여넣기 칸을 연다
export default function AiPasteBar({ state, onPaste, onClose }) {
  const [manual, setManual] = useState(null) // null이면 칸 닫힘, 문자열이면 칸 열림
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text.trim()) return onPaste(text)
    } catch {
      // 권한 거절, 지원 안 함 → 붙여넣기 칸
    }
    setManual('')
  }
  const line = { margin: 0, fontSize: 13, color: COLOR.textSub }

  return (
    <div
      role="region"
      aria-label="ChatGPT 답 붙여넣기"
      style={{ ...cardStyle, position: 'sticky', top: 8, zIndex: 15, margin: '8px 16px 0', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Button label="ChatGPT 답 붙여넣기" variant="primary" onClick={paste} />
        <div style={{ flex: 1, minWidth: 200 }}>
          {state.blocked ? (
            <p style={{ ...line, color: COLOR.text }}>
              <Icon icon="warning" size="sm" color="inherit" /> 팝업이 막혔어요. 팝업 차단을 풀거나{' '}
              <a href={CHATGPT_URL} target="_blank" rel="noreferrer" style={{ color: COLOR.primary }}>ChatGPT 열기 ↗</a>에서 Ctrl+V로 붙여넣고 보내 주세요
            </p>
          ) : state.long ? (
            <p style={line}>질문이 길어서 미리 넣지 못했어요. ChatGPT 창에서 Ctrl+V로 붙여넣고 보내 주세요</p>
          ) : (
            <p style={line}>질문이 입력돼 있으면 보내기를 눌러 주세요</p>
          )}
          <p style={line}>답의 코드 블록 오른쪽 위 [복사]를 누르고 이 창으로 돌아와 위 버튼을 눌러 주세요</p>
        </div>
        <Button label="닫기" variant="ghost" size="sm" onClick={onClose}>×</Button>
      </div>

      {manual != null && (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          onSubmit={(e) => {
            e.preventDefault()
            if (manual.trim()) onPaste(manual)
          }}
        >
          <TextArea label="클립보드를 읽지 못했어요. 여기에 Ctrl+V로 붙여넣어 주세요" value={manual} onChange={setManual} rows={6} hasAutoFocus />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button label="표 만들기" variant="primary" type="submit" isDisabled={!manual.trim()} />
          </div>
        </form>
      )}
    </div>
  )
}
