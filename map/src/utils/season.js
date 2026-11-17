// 여행지 추천의 시기 (PLANNING_map.md 4.4): 언제 가는지(분기) + 그곳이 그때 어떤 계절이면 좋은지(현지 기온 기준)
import { LOCAL_SEASON_TEMP } from '../config.js'

export const QUARTER_MONTHS = {
  '1분기': [1, 2, 3],
  '2분기': [4, 5, 6],
  '3분기': [7, 8, 9],
  '4분기': [10, 11, 12],
}

// 현지 계절: 기온으로만 나눈다 (남반구·열대도 자연스럽게). 봄과 가을은 기온으로 구분할 수 없어 하나로
export const LOCAL_SEASONS = ['여름', '봄·가을', '겨울']
export const LOCAL_SEASON_HINT = {
  여름: `${LOCAL_SEASON_TEMP.summer}℃ 이상`,
  '봄·가을': `${LOCAL_SEASON_TEMP.winter}~${LOCAL_SEASON_TEMP.summer}℃`,
  겨울: `${LOCAL_SEASON_TEMP.winter}℃ 미만`,
}
export function localSeason(temp) {
  if (temp >= LOCAL_SEASON_TEMP.summer) return '여름'
  if (temp < LOCAL_SEASON_TEMP.winter) return '겨울'
  return '봄·가을'
}

const ALL_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

// 분기를 하나도 안 고르면 1년 전체
export function quarterMonths(quarters) {
  return quarters.length ? quarters.flatMap((q) => QUARTER_MONTHS[q]) : ALL_MONTHS
}

// 달 목록 → "1~3월", "11·12월", "1·7~9월" (이어지는 달은 ~로)
export function monthsLabel(months) {
  const runs = []
  for (const m of [...months].sort((a, b) => a - b)) {
    const last = runs.at(-1)
    if (last && m === last[1] + 1) last[1] = m
    else runs.push([m, m])
  }
  return runs.map(([a, b]) => (a === b ? a : b === a + 1 ? `${a}·${b}` : `${a}~${b}`)).join('·') + '월'
}
