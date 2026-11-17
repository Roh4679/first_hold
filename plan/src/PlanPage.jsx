import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { TabList, Tab } from '@astryxdesign/core/TabList'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { todayISO } from './time.js'
import { loadBook, saveBook, newSheet } from './persist.js'
import PlanSheet from './PlanSheet.jsx'
import AiDialog from './AiDialog.jsx'
import AiPasteBar from './AiPasteBar.jsx'
import { buildChatGptUrl, parsePlan, planToTable } from './ai.js'
import { CHATGPT_URL } from './config.js'
import { useToast } from '@astryxdesign/core/Toast'
import { Icon } from '@astryxdesign/core/Icon'
import './plan.css'
import { COLOR, cardStyle } from '../../shared/tokens.js'
import AppBrand, { ToolbarDivider } from '../../shared/AppBrand.jsx'

// 일정표 짜기 (plan) — 지도와 따로 쓰는 전체 화면. 기획은 PLANNING_plan.md
// map 코드를 가져다 쓸 수는 있지만, map이 plan을 가져다 쓰지는 않는다 (plan을 떼어 내도 map은 그대로 동작)
// 엑셀 시트처럼 표를 여러 개 두고 탭으로 오간다. [+ 새 일정표]는 지우지 않고 '표 N'을 새로 만든다
export default function PlanPage() {
  // 처음 열 때 브라우저에 저장된 표들을 불러온다 (없으면 빈 '표 1')
  const [book, setBook] = useState(() => loadBook(window.localStorage, todayISO()))
  const active = book.sheets.find((s) => s.id === book.activeId)

  // 바뀔 때마다 자동 저장 (표 목록, 지금 보는 표, 각 표의 블록·날짜·메모)
  useEffect(() => {
    saveBook(window.localStorage, book)
  }, [book])

  const select = (id) => setBook((b) => ({ ...b, activeId: id }))
  const updateActive = (plan) => setBook((b) => ({ ...b, sheets: b.sheets.map((s) => (s.id === b.activeId ? { ...s, plan } : s)) }))
  const addSheet = () =>
    setBook((b) => {
      const sheet = newSheet(b.sheets, todayISO())
      return { sheets: [...b.sheets, sheet], activeId: sheet.id }
    })

  // [AI로 일정 짜기] (PLANNING_AI.md): 선택 창 → 질문 복사 + ChatGPT 창 → [ChatGPT 답 붙여넣기] → 새 표
  const toast = useToast()
  const [isAiOpen, setAiOpen] = useState(false)
  const [aiBar, setAiBar] = useState(null) // null이면 붙여넣기 줄 숨김, { blocked, long }이면 보임
  const [aiSkipped, setAiSkipped] = useState(null) // 방금 만든 AI 표의 못 읽은 줄 { sheetId, lines } (저장 안 함)
  const askAi = (prompt) => {
    setAiOpen(false)
    // 누른 순간 복사와 창 열기를 같이 시작한다 (복사를 기다린 뒤 열면 팝업 차단에 걸릴 수 있다)
    navigator.clipboard?.writeText(prompt).catch(() => {})
    const url = buildChatGptUrl(prompt)
    const narrow = window.innerWidth < 768 // 휴대폰: 새 탭
    const w = Math.round(window.screen.availWidth / 2)
    const h = Math.round(window.screen.availHeight / 2)
    const left = (window.screen.availLeft ?? 0) + window.screen.availWidth - w // 화면 오른쪽 위, 1/4 크기
    const top = window.screen.availTop ?? 0
    const win = window.open(url ?? CHATGPT_URL, narrow ? '_blank' : 'chatgpt', narrow ? undefined : `popup,width=${w},height=${h},left=${left},top=${top}`)
    setAiBar({ blocked: !win, long: !url })
  }
  const pasteAi = (text) => {
    const made = planToTable(parsePlan(text), book.sheets, active.plan)
    if (!made) {
      toast({ body: '일정을 찾지 못했어요. ChatGPT 답의 [복사] 버튼으로 복사했는지 확인해 주세요', uniqueID: 'ai-paste' })
      return
    }
    const prevId = book.activeId
    setBook((b) => ({ sheets: [...b.sheets, made.sheet], activeId: made.sheet.id }))
    setAiBar(null)
    setAiSkipped({ sheetId: made.sheet.id, lines: made.skipped })
    // [되돌리기]: 새 표를 지우고 원래 보던 표로
    let dismiss = () => {}
    const undo = () => {
      setBook((b) => {
        const sheets = b.sheets.filter((x) => x.id !== made.sheet.id)
        return { sheets, activeId: sheets.some((x) => x.id === prevId) ? prevId : sheets.at(-1).id }
      })
      dismiss()
    }
    const more = [made.extended && `며칠을 ${made.sheet.plan.days}일로 늘렸어요`, made.stored && `${made.stored}개는 보관함에 넣었어요`].filter(Boolean)
    dismiss = toast({
      body: [`일정 ${made.count}개를 채웠어요`, ...more].join(' · '),
      endContent: <Button label="되돌리기" size="sm" variant="secondary" onClick={undo} />,
      autoHideDuration: 10000,
      uniqueID: 'ai-paste',
    })
  }
  // AI 안내 띠 닫기 (표마다 저장)
  const closeAiNote = () => setBook((b) => ({ ...b, sheets: b.sheets.map((x) => (x.id === b.activeId ? { ...x, aiNote: false } : x)) }))
  const skipped = aiSkipped?.sheetId === active.id ? aiSkipped.lines : []

  // [이 표 지우기]: 확인 창 뒤 지금 표를 지우고 옆 표로 (표가 하나뿐이면 지울 수 없다)
  const [isDeleteOpen, setDeleteOpen] = useState(false)
  const deleteActive = () => {
    setBook((b) => {
      const i = b.sheets.findIndex((s) => s.id === b.activeId)
      const sheets = b.sheets.filter((s) => s.id !== b.activeId)
      return { sheets, activeId: sheets[Math.max(0, i - 1)].id }
    })
    setDeleteOpen(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, overflowY: 'auto', background: COLOR.surface }}>
      {/* 머리말: 지도 화면 툴바와 같은 흰 카드 — 앱 이름 | 일정표 짜기 … ← 지도로 */}
      <header style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: 8, margin: '12px 16px 0', padding: 6 }}>
        <AppBrand />
        <ToolbarDivider />
        <Heading level={1} style={{ fontSize: 17, margin: '0 4px' }}>일정표 짜기</Heading>
        <span style={{ flex: 1 }} />
        <Button label="← 지도로" href="#/" variant="secondary" size="sm" />
      </header>

      {/* 표 탭 (엑셀 시트처럼): 표 1, 표 2 … + 새 일정표, 이 표 지우기 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '8px 16px 0' }}>
        <TabList value={book.activeId} onChange={select} role="tablist" aria-label="일정표 목록" size="sm">
          {book.sheets.map((s) => <Tab key={s.id} value={s.id} label={s.name} />)}
        </TabList>
        <Button label="+ 새 일정표" variant="secondary" size="sm" onClick={addSheet} />
        <Button label="AI로 일정 짜기" variant="secondary" size="sm" onClick={() => setAiOpen(true)} />
        <Button label="이 표 지우기" variant="ghost" size="sm" isDisabled={book.sheets.length < 2} onClick={() => setDeleteOpen(true)} />
        <p style={{ margin: 0, flexBasis: '100%', fontSize: 12, color: COLOR.textSub }}>
          자동으로 이 브라우저에 저장돼요. 다른 브라우저·기기에서는 안 보이고, 브라우저 데이터(캐시·쿠키)를 지우면 사라져요.
        </p>
      </div>

      {aiBar && <AiPasteBar state={aiBar} onPaste={pasteAi} onClose={() => setAiBar(null)} />}

      {/* AI가 만든 표: 안내 띠 + 못 읽은 줄 */}
      {active.aiNote && (
        <div role="note" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, margin: '8px 16px 0', padding: '8px 12px', borderRadius: 6, background: COLOR.noticeBg, border: `1px solid ${COLOR.noticeBorder}`, fontSize: 13 }}>
          <Icon icon="info" size="sm" color="accent" />
          <div style={{ flex: 1 }}>
            AI가 만든 초안이에요. 영업시간·위치는 꼭 확인하세요
            {skipped.length > 0 && (
              <details style={{ marginTop: 4, color: COLOR.textSub }}>
                <summary style={{ cursor: 'pointer' }}>{skipped.length}줄은 읽지 못했어요 (펼쳐 보기)</summary>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                  {skipped.map((line, i) => <li key={i}>{line}</li>)}
                </ul>
              </details>
            )}
          </div>
          <Button label="안내 닫기" variant="ghost" size="sm" onClick={closeAiNote}>×</Button>
        </div>
      )}

      {/* 표를 바꾸면 key가 바뀌어 그 표의 내용으로 새로 그린다 */}
      <PlanSheet key={active.id} initial={active.plan} name={active.name} onChange={updateActive} />

      <AiDialog isOpen={isAiOpen} plan={active.plan} onAsk={askAi} onClose={() => setAiOpen(false)} />

      <AlertDialog
        isOpen={isDeleteOpen}
        onOpenChange={setDeleteOpen}
        title={`${active.name}을(를) 지울까요?`}
        description="이 표의 블록, 날짜, 메모가 모두 지워져요. 되돌릴 수 없어요."
        actionLabel="지우기"
        onAction={deleteActive}
      />
    </div>
  )
}
