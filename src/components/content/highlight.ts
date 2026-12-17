import hljs from 'highlight.js/lib/core'
import sql from 'highlight.js/lib/languages/sql'
import csharp from 'highlight.js/lib/languages/csharp'
import json from 'highlight.js/lib/languages/json'

hljs.registerLanguage('sql', sql)
hljs.registerLanguage('csharp', csharp)
hljs.registerLanguage('json', json)

/** Highlight code and return one HTML string per line (spans are re-opened across line breaks). */
export function highlightLines(code: string, lang: string): string[] {
  const language = hljs.getLanguage(lang) ? lang : code.includes('cmd.') && code.includes('Parameters') ? 'csharp' : 'sql'
  const html = hljs.highlight(code, { language, ignoreIllegals: true }).value
  const lines: string[] = []
  const open: string[] = []
  let cur = ''
  const re = /(<span[^>]*>)|(<\/span>)|(\n)|([^<\n]+|<)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    if (m[1]) { open.push(m[1]); cur += m[1] }
    else if (m[2]) { open.pop(); cur += m[2] }
    else if (m[3]) { cur += '</span>'.repeat(open.length); lines.push(cur); cur = open.join('') }
    else cur += m[4]
  }
  lines.push(cur)
  return lines
}
