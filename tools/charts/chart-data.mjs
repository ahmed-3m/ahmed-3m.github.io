// The numbers behind the redrawn research charts, read from src/lib/ood-explorer-data.ts and
// never typed by hand. The lock stores a hash of them, so a data change without a redraw fails
// tests/ood-explorer/charts.test.ts.

import { createHash } from 'node:crypto'
import { CIFAR_LAMBDA_SWEEP, INKJET_OVERALL_SWEEP, INKJET_PER_FEATURE } from '../../src/lib/ood-explorer-data.ts'

/** Repository-relative path of the lock file. */
export const CHART_LOCK = 'tools/charts/charts.lock.json'

export function chartData() {
  return {
    'fig_lambda_sweep.webp': { width: 2499, height: 1024, sweep: CIFAR_LAMBDA_SWEEP },
    'fig_inkjet_lambda.webp': {
      width: 2577,
      height: 978,
      overallBaseline: INKJET_OVERALL_SWEEP['0.0'].aurocMean,
      features: INKJET_PER_FEATURE,
    },
  }
}

export const sha256 = (value) => createHash('sha256').update(value).digest('hex')
export const dataHash = (entry) => sha256(JSON.stringify(entry))
