// Questions visitors (recruiters above all) ask that Genie once answered with "I have no
// information", although the site and the CV state the facts. Each must bring its entry into
// the four the model is given, on the home page and on any other page.

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { KNOWLEDGE_CHUNKS } from '@/lib/genie/knowledge'
import { linkKey, publicLinks } from '@/lib/genie/links'
import { COMPACT_PUBLIC_LINKS } from '@/lib/genie/prompt-rules'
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
    // The same entry says which languages the site, Genie and the front desk speak.
    'Which languages does the site support?',
    'Does Genie speak Arabic?',
    'Welche Sprachen spricht der KI-Empfang?',
    'Quelles langues parle l’accueil ?',
    '¿Qué idiomas habla la recepción?',
    'ما اللغات التي يتحدث بها موظف الاستقبال؟',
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
    'Where is the thesis repo?',
    'Does he have a repo for the inkjet project?',
    'Wo ist das Repo?',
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

  it('does not take a question about a report for one about repositories', () => {
    for (const query of ['Can I read the thesis report?', 'Is there an industrial report?']) {
      const ids = retrieveKnowledgeChunks({ query, section: 'writing', pathname: '/blog/' }).map((chunk) => chunk.id)
      assert.ok(!ids.includes('public-code-repositories'), ids.join(', '))
    }
  })

  it('has the facts those questions ask for', () => {
    assert.match(facts('spoken-languages'), /Arabic \(native\).*English \(B2.*German \(B1.*Turkish/)
    assert.match(facts('spoken-languages'), /website and Genie.*English, German, French, Spanish and Arabic.*front-desk call speaks only English and German/)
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

  it('has a prepared answer about the languages he speaks', () => {
    for (const text of Object.values(LOCAL_REPLIES.languages)) assert.match(text, /B2[\s\S]*B1/)
    for (const question of [
      'What languages does he speak?',
      'Can Ahmed speak German?',
      'Ahmed speaks German?',
      'What language does he speak?',
      'How good is his English?',
      'Is his German good enough for a job?',
      'Welche Sprachen spricht Ahmed?',
      'Spricht er sehr gut Deutsch?',
      'Quelles langues parle Ahmed ?',
      'Parle-t-il allemand ?',
      'Ahmed parle-t-il allemand ?',
      'Et parle-t-il allemand ?',
      'Genie, does he speak German?',
      'Est-ce qu’Ahmed parle allemand ?',
      '¿Qué idiomas habla Ahmed?',
      '¿Habla alemán?',
      '¿Habla aleman?',
      '¿Ahmed habla alemán?',
      'ما اللغات التي يتحدثها أحمد؟',
      'هل أحمد يتحدث الألمانية؟',
      'هل يتحدث أحمد بالألمانية؟',
      'هل يتحدث أحمد الألمانية؟',
    ]) {
      assert.equal(inferReplyId(question), 'languages', question)
    }
  })

  it('does not take programming, site, Genie or front-desk languages for his', () => {
    for (const question of [
      'What languages does he use?',
      'What languages does he know?',
      'What languages does he code in?',
      'Which languages does the site support?',
      'What languages does Genie speak?',
      'Which languages does the front desk speak?',
      'Welche Programmiersprachen kann er?',
      'Quelles langues de programmation connaît-il ?',
      '¿Qué idiomas de programación conoce?',
      'Do you speak German?',
      'In which languages is the site available?',
      'Welche Sprachen spricht der KI-Empfang?',
      'Dans quelles langues le site est-il disponible ?',
      'Quelles langues parle la réception IA ?',
      '¿Qué idiomas habla la recepción de IA?',
      '¿El sitio habla árabe?',
      'Le site parle-t-il arabe ?',
      'Le site d’Ahmed parle-t-il allemand ?',
      'Le chatbot, il parle anglais ?',
      'El sitio, habla árabe?',
      'Does the AI version of Ahmed speak Arabic?',
      'What programming language does he speak?',
      'What language does he speak in the demo?',
      'Where did he speak German?',
      'هل موقع أحمد يتحدث العربية؟',
      'هل استقبال أحمد يتحدث الألمانية؟',
      'L’accueil IA parle-t-il allemand ?',
      '¿La recepción de IA habla alemán?',
      'ما اللغات التي يتحدثها الموقع؟',
      'ما اللغات التي يتحدث بها موظف الاستقبال؟',
    ]) {
      assert.notEqual(inferReplyId(question), 'languages', question)
    }
  })
})

describe('nearby questions', () => {
  it('keeps the prepared answer they had', () => {
    assert.equal(inferReplyId('Can I read his English blog?'), 'writing')
    assert.equal(inferReplyId('Show me his German projects'), 'projects')
    assert.equal(inferReplyId('What is his Turkish background?'), 'background')
    assert.equal(inferReplyId('Can I contact him if he speaks German?'), 'contact')
    assert.equal(inferReplyId('Is he available now?'), 'open_to_work')
    assert.equal(inferReplyId('I saw his portfolio and Ahmed is still available'), 'open_to_work')
    assert.equal(inferReplyId('Is Ahmed still available?'), 'open_to_work')
    assert.equal(inferReplyId('I saw his portfolio, is he still available?'), 'open_to_work')
  })

  it('does not answer a question about the site or Genie with his availability', () => {
    for (const question of [
      'In which languages is the site available?',
      'Is the homepage still available?',
      'Is Genie available in Arabic?',
      'Is the demo still available?',
      'Is the Ahmed chatbot available?',
      'Is the newsletter available?',
    ]) {
      assert.equal(inferReplyId(question), undefined, question)
    }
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

describe('public links', () => {
  it('gives the model every allowlisted link, in the shared list or in an entry', () => {
    const home = 'https://ahmed-3m.github.io'
    const key = (href: string) => linkKey(new URL(href, home))
    const shared = COMPACT_PUBLIC_LINKS.split(' · ').map((item) => item.match(/\]\((.+)\)$/)?.[1] ?? item.split(' ').at(-1)!)
    const given = new Set([...shared, ...KNOWLEDGE_CHUNKS.flatMap((chunk) => chunk.links)].map(key))
    const missing = [...publicLinks.keys()].filter((link) => link !== key('/') && !given.has(link))
    assert.deepEqual(missing, [])
  })
})
