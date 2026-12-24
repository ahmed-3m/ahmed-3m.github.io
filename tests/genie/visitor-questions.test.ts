// Questions visitors (recruiters above all) ask that Genie once answered with "I have no
// information", although the site and the CV state the facts. Each must bring its entry into
// the four the model is given, on the home page and on any other page.

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { KNOWLEDGE_CHUNKS } from '@/lib/genie/knowledge'
import { buildPromptFile } from '@/lib/genie/prompt-file'
import { inferReplyId, LOCAL_REPLIES } from '@/lib/genie/prompts'
import { retrieveKnowledgeChunks } from '@/lib/genie/retriever'
import { composePrompt } from '../../worker/lib/compose-prompt.js'

const facts = (id: string) => KNOWLEDGE_CHUNKS.find((chunk) => chunk.id === id)?.facts ?? ''

const QUESTIONS: Record<string, string[]> = {
  'spoken-languages': [
    'Which languages does Ahmed speak?',
    'Is his German good enough for a job?',
    'Spricht Ahmed Deutsch?',
    'Quelles langues parle-t-il ?',
    '¿Qué idiomas habla?',
    'ما اللغات التي يتحدثها أحمد؟',
    'هل يتحدث أحمد الألمانية؟',
  ],
  'work-authorization': [
    'When can he start?',
    'Ab wann kann er anfangen?',
    'Quand peut-il commencer ?',
    '¿Cuándo puede empezar?',
    'متى يمكنه البدء؟',
  ],
  'tech-stack-tools': [
    'Does he use AI tools when coding?',
    'Does he use Claude Code?',
    'Nutzt er KI-Tools beim Programmieren?',
    'What programming languages does he know?',
  ],
  'public-code-repositories': [
    'Other open source projects besides mergeproof?',
    'What is the Elbostan bot?',
    'Where is the thesis code?',
    'Hat er weitere Projekte?',
    'هل لديه مشاريع أخرى مفتوحة المصدر؟',
  ],
  'inkjet-pipeline-results': ['What did he do at PROFACTOR and where?'],
}

describe('questions visitors ask', () => {
  for (const [id, questions] of Object.entries(QUESTIONS)) {
    for (const query of questions) {
      it(`"${query}" finds ${id}`, () => {
        for (const page of [{ section: 'hero', pathname: '/' }, { section: 'writing', pathname: '/blog/' }]) {
          const ids = retrieveKnowledgeChunks({ query, ...page }).map((chunk) => chunk.id)
          assert.ok(ids.includes(id), `${page.pathname}: ${ids.join(', ')}`)
        }
      })
    }
  }

  it('has the facts those questions ask for', () => {
    assert.match(facts('spoken-languages'), /Arabic \(native\).*English \(B2.*German \(B1.*Turkish/)
    assert.match(facts('work-authorization'), /available now/)
    assert.match(facts('tech-stack-tools'), /Claude Code, GitHub Copilot/)
    assert.match(facts('public-code-repositories'), /Elbostan.*brainstorm2idea.*idea2prototype/)
  })

  it('keeps the PROFACTOR job apart from the thesis that followed it', () => {
    const [job, thesis] = facts('inkjet-pipeline-results').split('After the contract')
    assert.match(job, /PROFACTOR.*YOLO-only/)
    assert.doesNotMatch(job, /diffusion|two-stage|cross-validation|AUROC/i)
    assert.match(thesis, /^, as M\.Sc\. thesis at JKU Linz: a two-stage/)
  })

  it('has a prepared answer about his languages, and does not mistake other questions for it', () => {
    for (const text of Object.values(LOCAL_REPLIES.languages)) assert.match(text, /B2[\s\S]*B1/)
    assert.equal(inferReplyId('What languages does he speak?'), 'languages')
    assert.equal(inferReplyId('Spricht er Deutsch?'), 'languages')
    assert.notEqual(inferReplyId('What languages does he code in?'), 'languages')
    assert.equal(inferReplyId('Which languages does the front desk speak?'), 'frontdesk')
  })
})

describe('prompt size', () => {
  it('never cuts a prompt, even with the four longest entries on the longest page path', () => {
    const file = buildPromptFile()
    const longest = (values: readonly string[]) => values.reduce((a, b) => (b.length > a.length ? b : a))
    const size = (entry: (typeof file.entries)[number]) => entry.title.length + entry.facts.length + entry.links.join(', ').length
    const entryIds = [...file.entries].sort((a, b) => size(b) - size(a)).slice(0, 4).map((entry) => entry.id)
    for (const lang of Object.keys(file.languages)) {
      const prompt = composePrompt(file, { entryIds, lang, section: longest(file.sections), pathname: longest(file.paths) })
      assert.ok(prompt.length < file.maxChars && !prompt.endsWith('…'), `${lang}: ${prompt.length}`)
    }
  })
})
