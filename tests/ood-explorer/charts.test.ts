import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { CHART_LOCK, chartData, dataHash, sha256 } from '../../tools/charts/chart-data.mjs'

const root = process.cwd()
const redraw = 'run: node --import ./tools/test-hooks.mjs tools/charts/draw-charts.mjs'

test('the research charts were drawn from the current explorer data', () => {
  const lock = JSON.parse(readFileSync(path.join(root, CHART_LOCK), 'utf8')) as Record<
    string,
    { data: string; image: string }
  >
  const data = chartData()
  assert.deepEqual(Object.keys(lock), Object.keys(data))
  for (const [name, entry] of Object.entries(data)) {
    assert.equal(lock[name].data, dataHash(entry), `${name} shows old data, ${redraw}`)
    const image = readFileSync(path.join(root, 'public', name))
    assert.equal(lock[name].image, sha256(image), `${name} is not the drawn file, ${redraw}`)
  }
})
