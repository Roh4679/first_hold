import { useMemo, useState } from 'react'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Typeahead, TypeaheadItem, createStaticSource } from '@astryxdesign/core/Typeahead'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Button } from '@astryxdesign/core/Button'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { AI_KEYWORDS, AI_MAX_KEYWORDS, AI_TIME_RANGES, AI_DEFAULT_TIME, AI_PACES, AI_DEFAULT_PACE } from './config.js'
import { AI_COUNTRIES, checkCity, buildPrompt } from './ai.js'
import { dayLabel } from './time.js'
import { COLOR } from '../../shared/tokens.js'
import { WARNING_COLORS } from '../../map/src/config.js'

// 받침에 맞는 조사: josa('일본', '으로', '로') → '일본으로', josa('프랑스', '으로', '로') → '프랑스로' (ㄹ 받침은 '로')
const josa = (word, withJong, without) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  const jong = code >= 0 && code < 11172 ? code % 28 : 0
  return word + (jong && !(without === '로' && jong === 8) ? withJong : without)
}
const toItem = (c) => ({ id: c.key, label: c.name, auxiliaryData: { country: c, keywords: [] } })
const ITEMS = AI_COUNTRIES.map(toItem).sort((a, b) => a.label.localeCompare(b.label, 'ko'))
const section = { border: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }
const chips = { display: 'flex', flexWrap: 'wrap', gap: 6 }

// AI로 일정 짜기 선택 창 (PLANNING_AI.md 2장). plan = 지금 표 { startDate, days }
// [ChatGPT에 물어보기]를 누르면 onAsk(질문 글)
export default function AiDialog({ isOpen, plan, onAsk, onClose }) {
  const [country, setCountry] = useState(null) // Typeahead 항목
  const [city, setCity] = useState('')
  const [wants, setWants] = useState([])
  const [time, setTime] = useState(AI_DEFAULT_TIME)
  const [pace, setPace] = useState(AI_DEFAULT_PACE)
  const source = useMemo(() => createStaticSource(ITEMS), [])

  const c = country?.auxiliaryData.country
  const check = c && city.trim() ? checkCity(c.key, city) : null
  const canAsk = Boolean(c && city.trim())
  const range = `${dayLabel(plan.startDate, 0).date.replace(' (', '(')} ~ ${dayLabel(plan.startDate, plan.days - 1).date.replace(' (', '(')}, ${plan.days}일`

  const pickCountry = (item) => {
    setCountry(item)
    setCity('')
  }
  const toggleWant = (w, on) => setWants((list) => (on ? [...list, w] : list.filter((x) => x !== w)))
  const ask = () => canAsk && onAsk(buildPrompt({ country: c.name, city, wants, time, pace }, plan))

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={480}>
      <DialogHeader title="AI로 일정 짜기" onOpenChange={(open) => !open && onClose()} />
      {/* 가운데만 스크롤: 창 최대 높이(화면 75%)를 넘어도 아래 버튼 줄이 잘리지 않게 (제목·버튼 줄 높이만큼 뺀다) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '4px 20px 20px', maxHeight: 'calc(75dvh - 140px)', overflowY: 'auto' }}>
        <Text type="supporting">
          날짜: {range} <span style={{ color: COLOR.textMuted }}>(지금 표에서 가져와요)</span>
        </Text>

        {/* 1. 나라 → 도시 */}
        <fieldset style={section}>
          <legend><Text weight="semibold">어디로 가요?</Text></legend>
          <Typeahead
            label="나라"
            placeholder="나라 검색 (예: 일본)"
            width="100%"
            searchSource={source}
            debounceMs={0}
            hasEntriesOnFocus
            value={country}
            onChange={pickCountry}
            emptySearchText="고를 수 있는 나라가 아니에요"
            renderItem={(item) => <TypeaheadItem item={item} />}
          />
          {c && (
            <>
              <div style={chips}>
                {c.cities.map((name) => (
                  <ToggleButton key={name} label={name} size="sm" isPressed={city === name} onPressedChange={() => setCity(name)} />
                ))}
              </div>
              <TextInput label="도시" placeholder="위에서 고르거나 직접 입력" value={city} onChange={setCity} />
            </>
          )}
          {check?.status === 'other' && (
            <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0, padding: '8px 10px', borderRadius: 6, background: WARNING_COLORS.background, border: `1px solid ${WARNING_COLORS.border}`, color: WARNING_COLORS.text, fontSize: 13 }}>
              <Icon icon="warning" size="sm" color="inherit" />
              <span style={{ flex: 1 }}>{josa(city.trim(), '은', '는')} {check.country.name} 도시예요</span>
              <Button label={`${josa(check.country.name, '으로', '로')} 바꾸기`} size="sm" variant="secondary" onClick={() => setCountry(toItem(check.country))} />
            </p>
          )}
          {check?.status === 'unknown' && (
            <Text type="supporting" style={{ fontSize: 13 }}>목록에 없는 도시예요. 나라와 맞는지 확인해 주세요</Text>
          )}
        </fieldset>

        {/* 2. 하고 싶은 것 (최대 5개, 안 고르면 골고루) */}
        <fieldset style={section}>
          <legend>
            <Text weight="semibold">하고 싶은 것</Text>{' '}
            <Text type="supporting">최대 {AI_MAX_KEYWORDS}개, 안 고르면 골고루</Text>
          </legend>
          <div style={chips}>
            {AI_KEYWORDS.map((w) => {
              const on = wants.includes(w)
              return (
                <ToggleButton key={w} label={w} size="sm" isPressed={on} isDisabled={!on && wants.length >= AI_MAX_KEYWORDS} onPressedChange={(p) => toggleWant(w, p)} />
              )
            })}
          </div>
        </fieldset>

        {/* 3. 일정 밀도 (빡빡하다는 의견이 있어 여유롭게를 고를 수 있게) */}
        <fieldset style={section}>
          <legend><Text weight="semibold">일정 밀도</Text></legend>
          <SegmentedControl value={pace} onChange={setPace} label="일정 밀도">
            {AI_PACES.map((p) => <SegmentedControlItem key={p.id} value={p.id} label={p.label} />)}
          </SegmentedControl>
          {pace === 'relaxed' && <Text type="supporting" style={{ fontSize: 13 }}>하루 3~4곳, 일정 사이에 쉬는 시간을 둬요</Text>}
        </fieldset>

        {/* 4. 활동 시간 */}
        <fieldset style={section}>
          <legend><Text weight="semibold">활동 시간</Text></legend>
          <SegmentedControl value={time} onChange={setTime} label="활동 시간">
            {AI_TIME_RANGES.map((r) => (
              <SegmentedControlItem key={r.id} value={r.id} label={`${r.label} ${r.from}~${r.to}`} />
            ))}
          </SegmentedControl>
        </fieldset>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: '12px 20px', borderTop: `1px solid ${COLOR.border}` }}>
        <Button label="취소" variant="secondary" onClick={onClose} />
        <Button label="ChatGPT에 물어보기" variant="primary" isDisabled={!canAsk} onClick={ask} />
      </div>
    </Dialog>
  )
}
