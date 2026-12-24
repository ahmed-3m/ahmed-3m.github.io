import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import {
  PER_TIMESTEP_ERRORS,
  cosineAlphaBar,
  peakScoreGapTimestep,
} from '../../src/lib/ood-explorer-data'

// The fixture is the per_timestep block of the published timestep_strategy_results.json.
type Stat = { mean: number; std: number }
const published = JSON.parse(
  readFileSync(path.join(process.cwd(), 'tests/ood-explorer/fixtures/per-timestep.json'), 'utf8'),
) as { timesteps: number[]; id: Record<string, Stat>; ood: Record<string, Stat> }

test('per-timestep errors equal the published results to five decimals', () => {
  assert.deepEqual(PER_TIMESTEP_ERRORS.map((p) => p.t), published.timesteps)
  for (const p of PER_TIMESTEP_ERRORS) {
    const shown = {
      idC0: [p.idC0Mean, p.idC0Std],
      idC1: [p.idC1Mean, p.idC1Std],
      oodC0: [p.oodC0Mean, p.oodC0Std],
      oodC1: [p.oodC1Mean, p.oodC1Std],
    }
    const source = {
      idC0: published.id[`c0_t${p.t}`],
      idC1: published.id[`c1_t${p.t}`],
      oodC0: published.ood[`c0_t${p.t}`],
      oodC1: published.ood[`c1_t${p.t}`],
    }
    for (const key of ['idC0', 'idC1', 'oodC0', 'oodC1'] as const) {
      const expected = [source[key].mean, source[key].std].map((v) => v.toFixed(5))
      assert.deepEqual(shown[key].map((v) => v.toFixed(5)), expected, `${key} at t = ${p.t}`)
    }
  }
})

test('the signal level follows the cosine schedule', () => {
  assert.equal(cosineAlphaBar(1000).toFixed(3), '0.000')
  assert.equal(cosineAlphaBar(500).toFixed(3), '0.494')
  assert.equal(cosineAlphaBar(50).toFixed(3), '0.992')
})

test('the score gap peaks at t = 250 and the raw error gap at t = 50', () => {
  assert.equal(peakScoreGapTimestep(), 250)
  const rawGap = PER_TIMESTEP_ERRORS.map((p) => p.oodC0Mean - p.idC0Mean)
  assert.equal(PER_TIMESTEP_ERRORS[rawGap.indexOf(Math.max(...rawGap))].t, 50)
})
