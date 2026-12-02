import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

// The public contact address is ahmed.mo.0595@gmail.com. A similar-looking address
// (ahmed.mu.0905@gmail.com) is attached to Claude Code sessions as account context; it
// must never reach the site. See CLAUDE.md, "Contact email".
const PUBLIC_EMAIL = 'ahmed.mo.0595@gmail.com'
const WRONG_EMAIL = ['ahmed', 'mu', '0905@gmail.com'].join('.')

// Every file, whatever its type, so published HTML and manifests are covered. A plain
// substring check can't see text inside compressed PDF streams, so this does not prove
// public/cv.pdf is clean; check the CV's text by hand when it changes.
function allFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? allFiles(path) : [path]
  })
}

describe('contact email', () => {
  it('Impressum and privacy notice show the public address', () => {
    const legal = readFileSync('src/components/LegalContent.tsx', 'utf8')
    assert.match(legal, new RegExp(`const EMAIL = '${PUBLIC_EMAIL.replace(/\./g, '\\.')}'`))
  })

  it('no site source or public file uses the session account address', () => {
    for (const file of [...allFiles('src'), ...allFiles('public')]) {
      assert.ok(!readFileSync(file, 'utf8').includes(WRONG_EMAIL), `${file} contains ${WRONG_EMAIL}`)
    }
  })
})
