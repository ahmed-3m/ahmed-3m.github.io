// Redraws the research charts in public/ and updates their lock. Needs Python with matplotlib
// and Pillow:
//   node --import ./tools/test-hooks.mjs tools/charts/draw-charts.mjs

import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { CHART_LOCK, chartData, dataHash, sha256 } from './chart-data.mjs'

const data = chartData()
const script = path.join('tools', 'charts', 'draw_charts.py')
const run = spawnSync(process.env.PYTHON ?? 'python', ['-X', 'utf8', script, 'public'], {
  input: JSON.stringify(data),
  stdio: ['pipe', 'inherit', 'inherit'],
})
if (run.error) throw run.error
if (run.status !== 0) process.exit(run.status ?? 1)

const lock = Object.fromEntries(
  Object.entries(data).map(([name, entry]) => [
    name,
    { data: dataHash(entry), image: sha256(readFileSync(path.join('public', name))) },
  ]),
)
writeFileSync(CHART_LOCK, `${JSON.stringify(lock, null, 2)}\n`)
