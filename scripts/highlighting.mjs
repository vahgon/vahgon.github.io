import { readFile, writeFile } from 'node:fs/promises'
import { glob } from 'glob'
import * as cheerio from 'cheerio'
import { createHighlighter } from 'shiki'

// Colors are CSS variables of the site, so code follows its palette and theme
const color = (scope, name) => ({ scope, settings: { foreground: `var(--color-${name})` } })
const theme = {
  name: 'site',
  type: 'light',
  colors: { 'editor.foreground': 'var(--color-text)', 'editor.background': 'var(--color-emphasis)' },
  tokenColors: [
    color(['comment', 'punctuation.definition.comment'], 'muted'),
    color(['keyword', 'storage', 'constant.language', 'variable.language', 'support.type.built-in'], 'primary'),
    color(['keyword.operator', 'storage.modifier.pointer', 'storage.modifier.reference'], 'text'),
    // operators that are words
    color(['new', 'delete', 'sizeof', 'alignof', 'alignas', 'typeid', 'noexcept', 'wordlike', 'cast'].map(op => `keyword.operator.${op}`), 'primary'),
    color(['entity.name.function', 'support.function'], 'secondary'),
    color(['entity.name.function.operator', 'entity.name.function.call.initializer', 'punctuation'], 'text'),
    color(['string', 'punctuation.definition.string', 'constant.numeric', 'constant.character', 'keyword.other.unit'], 'tertiary'),
    color(['punctuation.definition.directive'], 'primary'),
  ],
}

const highlighter = await createHighlighter({
  themes: [theme],
  langs: ['cpp', 'c',],
})

// the build folder can be given as an argument
const files = await glob('**/*.html', { cwd: process.argv[2] ?? '_site', absolute: true })

for (const file of files) {
  const html = await readFile(file, 'utf-8')
  if (!html.includes('language-')) continue

  const $ = cheerio.load(html)
  let changed = false

  $('pre code[class*="language-"]').each((_, el) => {
    const $el = $(el)
    const lang = $el.attr('class').match(/language-(\w+)/)?.[1] ?? 'text'
    const code = $el.text()
    const highlighted = highlighter.codeToHtml(code, {
      lang,
      theme: 'site',
    })
    $el.closest('pre').replaceWith(highlighted)
    changed = true
  })

  if (changed) await writeFile(file, $.html())
}

highlighter.dispose()
