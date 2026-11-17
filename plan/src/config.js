// 일정표 기준값 (PLANNING_plan.md 3장). 바꿀 값은 여기서만
export const SLOT_MIN = 30 // 칸 하나 = 30분 (스냅·길이 조절 단위)
export const DAY_START_MIN = 6 * 60 // 표 시작: 오전 6:00 (그날 0시 기준 분)
export const DEFAULT_END_HOUR = 25 // 표 끝 기본값: 새벽 1:00 (= 25시)
export const MAX_END_HOUR = 30 // [+]로 늘릴 수 있는 끝: 다음 날 오전 6:00 (하루 24시간)
export const DEFAULT_DAYS = 3 // 처음 열었을 때 여행 일수
export const MAX_DAYS = 30
export const ROW_PX = 22 // 30분 칸 하나의 높이 (화면 px)
export const DEFAULT_DURATION = 60 // 새 블록 기본 길이 (분)

// 블록 색 9가지 (데이터에는 번호 0~8로 저장, 새 색은 맨 뒤에만 붙인다). 밝은 바탕 + 진한 테두리라 검은 글씨가 잘 보인다
export const BLOCK_COLORS = [
  { name: '빨강', bg: '#ffd9d6', border: '#e57368' },
  { name: '주황', bg: '#ffe6c7', border: '#e8964a' },
  { name: '노랑', bg: '#fff3b3', border: '#d4b42a' },
  { name: '초록', bg: '#d8f3cf', border: '#5aa64a' },
  { name: '하늘', bg: '#cdeef7', border: '#3e9fc2' },
  { name: '파랑', bg: '#d6defe', border: '#5a74d8' },
  { name: '보라', bg: '#e8dafe', border: '#9068d6' },
  { name: '분홍', bg: '#fbd9ec', border: '#d0609f' },
  { name: '연회색', bg: '#ececec', border: '#9e9e9e' },
]

// AI로 일정 짜기 (PLANNING_AI.md)
export const AI_KEYWORDS = ['맛집 탐방', '카페', '쇼핑', '야경', '자연', '역사·문화', '박물관·미술관', '테마파크', '온천·휴식', '액티비티', '사진 명소', '시장·길거리 음식']
export const AI_MAX_KEYWORDS = 5
export const AI_ANY_KEYWORD = '골고루' // 하고 싶은 것을 하나도 안 골랐을 때
export const AI_TIME_RANGES = [
  { id: 'day', label: '낮 위주', from: '08:00', to: '20:00' },
  { id: 'night', label: '밤 위주', from: '11:00', to: '24:00' },
  { id: 'any', label: '상관없음', from: '08:00', to: '24:00' }, // 기본
]
export const AI_DEFAULT_TIME = 'any'
// 일정 밀도. prompt는 질문의 {pace} 자리에 들어가는 줄 (보통은 빈 줄 = 지시 없음)
export const AI_PACES = [
  { id: 'relaxed', label: '여유롭게', prompt: '일정은 여유롭게: 하루에 갈 곳은 3~4곳만, 일정 사이에 30분 이상 쉬는 시간을 비워 두고, 식사·카페는 1시간 이상 넉넉하게.\n' },
  { id: 'normal', label: '보통', prompt: '' }, // 기본
]
export const AI_DEFAULT_PACE = 'normal'
export const AI_URL_MAX = 6000 // ChatGPT 주소(?q=질문)가 이보다 길면 질문 없이 열고 붙여넣기 안내
export const CHATGPT_URL = 'https://chatgpt.com/?temporary-chat=true' // 항상 임시 채팅으로 (기록에 안 남음). 공식 문서에 없는 주소 값이라 바뀔 수 있다
// 일정 종류 → 블록 색 이름 (BLOCK_COLORS의 name). 키가 곧 ChatGPT가 쓰는 종류 목록이다
export const AI_TYPE_COLOR = { 식사: '주황', 카페: '노랑', 관광: '초록', 쇼핑: '분홍', 야경: '보라', 체험: '파랑', 휴식: '하늘', 이동: '연회색' }
export const AI_READ_LIMIT = { from: 6 * 60, to: 26 * 60 } // 답에서 이 시간 밖에 걸친 일정은 버린다 (그날 0시 기준 분)
// ChatGPT에 보내는 질문 틀. {이름}을 선택값으로 채운다
export const AI_PROMPT = `{city}({country}) {days}일 여행 일정을 짜줘.
날짜: {first} ~ {last}
하고 싶은 것: {wants}
활동 시간: {from}~{to} 사이
첫날은 13:00부터, 마지막 날은 15:00까지만 가볍게.
{pace}
[답 형식 — 꼭 지켜줘]
1. 맨 첫 줄에 이 문장만: 📋 아래 상자 오른쪽 위 [복사]를 눌러 사이트에 붙여넣어 주세요
2. 그 아래 코드 블록 하나에 일정만 쓰고, 다른 설명은 쓰지 마.
3. 날짜마다 "N일차" 줄을 쓰고, 그 아래 한 줄에 일정 하나:
   HH:MM-HH:MM [종류] 장소 - 할 일
4. 종류는 식사, 카페, 관광, 쇼핑, 야경, 체험, 휴식, 이동 중 하나.
5. 이름은 20자 이내, 할 일은 되도록 명사로. (예: 요코하마 항구 - 케이블카)
6. 식사는 넣고, 숙소 체크인 같은 일정은 넣지 마.
7. 장소를 옮길 때는 이동 줄을 넣어: [이동] 출발지 → 도착지 이동
8. 30분 단위, 겹치지 않게, 06:00~24:00 안에서.

예시:
1일차
13:00-14:00 [식사] 차이나타운 - 점심
14:00-14:30 [이동] 차이나타운 → 미나토미라이 이동
14:30-16:00 [관광] 요코하마 항구 - 케이블카`

// 준비물 (메모 아래 칸)
export const PACK_MAX_LEN = 20 // 준비물 이름 최대 글자 수 (넘으면 더 입력되지 않는다)
export const PACK_PILL_PX = 30 // 준비물 블록 높이 (가로는 글자 길이에 맞춤)
