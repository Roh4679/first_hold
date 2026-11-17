// 실행: node map/src/utils/season.test.js — 분기, 현지 계절(기온), 달 표기
import assert from 'node:assert/strict'
import { quarterMonths, localSeason, monthsLabel } from './season.js'

assert.deepEqual(quarterMonths(['1분기', '4분기']), [1, 2, 3, 10, 11, 12])
assert.equal(quarterMonths([]).length, 12) // 안 고르면 1년 전체
assert.equal(localSeason(22), '여름')
assert.equal(localSeason(21.9), '봄·가을')
assert.equal(localSeason(10), '봄·가을')
assert.equal(localSeason(9.9), '겨울')
assert.equal(monthsLabel([1, 2, 3]), '1~3월')
assert.equal(monthsLabel([12, 11]), '11·12월')
assert.equal(monthsLabel([7]), '7월')
assert.equal(monthsLabel([1, 7, 8, 9]), '1·7~9월')
console.log('ok')
