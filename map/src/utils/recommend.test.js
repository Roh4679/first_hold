// 실행: node src/utils/recommend.test.js
import assert from 'node:assert'
import { readFileSync } from 'node:fs'
import { recommend } from './recommend.js'

// 데이터가 늘어도 시험이 흔들리지 않게 처음 세 나라만 쓴다
const countries = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url))).filter((c) => ['jp', 'th', 'fr'].includes(c.iso2))
const base = { maxHours: 20, quarters: [], localSeasons: [], avoidRain: false, moods: [] }
const run = (opts, list = countries) => recommend(list, { ...base, ...opts })
const names = (opts, list) => run(opts, list).map((r) => r.country.name)

assert.deepEqual(names({}), ['일본', '태국', '프랑스']) // 조건 없으면 비행시간 짧은 순
assert.deepEqual(names({ maxHours: 6 }), ['일본', '태국'])
assert.deepEqual(names({ quarters: ['3분기'], avoidRain: true }), ['프랑스']) // 일본 7·9월, 태국 7~9월 우기
assert.deepEqual(names({ quarters: ['1분기'], avoidRain: true }), ['일본', '태국', '프랑스'])
assert.deepEqual(names({ moods: ['로맨스', '건축양식'] }), ['프랑스'])
assert.deepEqual(names({ moods: ['전통', '휴양'] }), ['태국', '일본']) // 태국 2개 일치 > 일본 1개
assert.deepEqual(names({ moods: ['전통'], maxHours: 3 }), ['일본'])
assert.equal(run({ quarters: ['1분기'] })[0].avgTemp, 7) // 도쿄 1~3월
assert.deepEqual(names({ maxHours: 1 }), [])
// 분기를 안 고르면 1년 최저~최고 기온 범위, 고르면 범위 없음
const all = run({})
const jp = all.find((r) => r.country.iso2 === 'jp')
assert.deepEqual(jp.tempRange, [Math.round(Math.min(...jp.country.climate.map((m) => m.temp))), Math.round(Math.max(...jp.country.climate.map((m) => m.temp)))])
assert.equal(run({ quarters: ['1분기'] })[0].tempRange, null)

// 그곳 계절(기온 기준): 1분기에 여름인 곳 → 태국만 (도쿄·파리는 겨울). 맞는 달을 알려 준다
const summerQ1 = run({ quarters: ['1분기'], localSeasons: ['여름'] })
assert.deepEqual(summerQ1.map((r) => r.country.name), ['태국'])
assert.deepEqual(summerQ1[0].months, [1, 2, 3])
// 3분기에 봄·가을인 곳: 일본은 9월(23.x℃)도 여름이라 없음, 파리 7·8월(21·20℃)·9월
const mildQ3 = run({ quarters: ['3분기'], localSeasons: ['봄·가을'] })
assert.deepEqual(mildQ3.map((r) => r.country.name), ['프랑스'])
assert.ok(mildQ3[0].climate.every((m) => m.temp >= 10 && m.temp < 22)) // 기온·우기도 맞는 달로만
assert.equal(run({ quarters: ['1분기'] })[0].months, null) // 그곳 계절을 안 고르면 달 표시 없음
// 남반구: 시드니 3분기(7~9월, 13~17℃)는 봄·가을
const all45 = JSON.parse(readFileSync(new URL('../data/countries.json', import.meta.url)))
assert.ok(names({ quarters: ['3분기'], localSeasons: ['봄·가을'] }, all45).includes('호주'))
assert.ok(!names({ quarters: ['3분기'], localSeasons: ['여름'] }, all45).includes('호주'))
// 위험 국가 제외
assert.deepEqual(run({}, [{ ...countries[0], risk: { level: 3 } }]), [])
assert.deepEqual(run({}, [{ ...countries[0], risk: { level: 2.5, special: true } }]), [])
console.log('ok')
