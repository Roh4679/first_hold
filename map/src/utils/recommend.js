import { countryStatus, riskTone } from './countryStatus.js'
import { isRainy } from './climate.js'
import { quarterMonths, localSeason } from './season.js'

// 비행시간·시기·날씨는 모두 만족(AND), 분위기는 하나라도 맞으면(OR). 데이터 없는 나라와 3단계·특별여행주의보 이상(빗금)은 제외
// 시기: 고른 분기의 달 중 그곳 계절(기온)이 원하는 계절인 달만 본다. 그런 달이 없으면 제외. 기온·우기도 그 달들로
export function recommend(countries, { maxHours, quarters, localSeasons, avoidRain, moods }) {
  const months = quarterMonths(quarters)
  return countries
    .filter((c) => countryStatus(c) === 'ok' && riskTone(c) < 3)
    .filter((c) => c.flight.hours <= maxHours)
    .map((c) => {
      const climate = c.climate.filter((m) => months.includes(m.month) && (!localSeasons.length || localSeasons.includes(localSeason(m.temp))))
      return {
        country: c,
        climate,
        avgTemp: Math.round((climate.reduce((sum, m) => sum + m.temp, 0) / climate.length) * 10) / 10,
        // 분기를 안 골랐으면(1년 전체) 평균 대신 최저~최고 범위로 보여 준다
        tempRange: quarters.length ? null : [Math.round(Math.min(...climate.map((m) => m.temp))), Math.round(Math.max(...climate.map((m) => m.temp)))],
        months: localSeasons.length ? climate.map((m) => m.month) : null, // 그곳 계절을 골랐으면 맞는 달 (결과 카드에 보여 준다)
        matchedMoods: c.moods.filter((m) => moods.includes(m)),
      }
    })
    .filter((r) => r.climate.length) // 원하는 계절인 달이 하나도 없음
    .filter((r) => !avoidRain || !r.climate.some(isRainy))
    .filter((r) => !moods.length || r.matchedMoods.length)
    .sort((a, b) => b.matchedMoods.length - a.matchedMoods.length || a.country.flight.hours - b.country.flight.hours)
}
