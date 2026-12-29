import { useRef, useEffect, useMemo } from 'react'
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { javascript, javascriptLanguage, jsxLanguage, tsxLanguage } from '@codemirror/lang-javascript'
import { css, cssLanguage } from '@codemirror/lang-css'
import { html, htmlLanguage } from '@codemirror/lang-html'
import { oneDark, oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import {
  bracketMatching,
  syntaxHighlighting,
  defaultHighlightStyle,
  HighlightStyle,
  StreamLanguage,
  indentUnit,
} from '@codemirror/language'
import { highlightTree } from '@lezer/highlight'
import { zipSync, strToU8 } from 'fflate'
import { download } from './progress'
// Darken the two default colors that fall below 4.5:1 on the light editor background.
const darker = { '#085': '#00734a', '#e40': '#b83200' }
const lightHighlightStyle = HighlightStyle.define(
  defaultHighlightStyle.specs.map((spec) =>
    darker[spec.color] ? { ...spec, color: darker[spec.color] } : spec,
  ),
)
const sqlWords =
  /^(select|from|where|group|by|order|having|limit|join|left|inner|on|as|and|or|not|in|is|null|like|between|case|when|then|else|end|with|distinct|asc|desc|over|partition|union|all)$/i
const sqlLanguage = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null
    if (stream.match(/^--.*/)) return 'comment'
    if (stream.match(/^'(?:[^']|'')*'?/)) return 'string'
    if (stream.match(/^\d+(?:\.\d+)?/)) return 'number'
    if (stream.match(/^[a-z_]\w*/i)) {
      if (sqlWords.test(stream.current())) return 'keyword'
      return stream.peek() === '(' ? 'variableName.function' : 'variableName'
    }
    stream.next()
    return 'operator'
  },
})
const pyWords =
  /^(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)$/
const pythonLanguage = StreamLanguage.define({
  startState: () => ({ open: '' }),
  token(stream, state) {
    if (state.open) {
      while (!stream.eol()) {
        if (stream.match(state.open)) {
          state.open = ''
          break
        }
        stream.next()
      }
      return 'string'
    }
    if (stream.eatSpace()) return null
    if (stream.match(/^#.*/)) return 'comment'
    const long = stream.match(/^[rbuf]{0,2}('''|""")/i)
    if (long) {
      state.open = long[1]
      return 'string'
    }
    if (stream.match(/^[rbuf]{0,2}(?:'(?:[^'\\]|\\.)*'?|"(?:[^"\\]|\\.)*"?)/i)) return 'string'
    if (stream.match(/^(?:0x[\da-f_]+|0b[01_]+|\d[\d_]*\.?\d*(?:e[-+]?\d+)?)/i)) return 'number'
    if (stream.match(/^@[\w.]+/)) return 'meta'
    if (stream.match(/^[a-z_]\w*/i)) {
      if (pyWords.test(stream.current())) return 'keyword'
      return stream.peek() === '(' ? 'variableName.function' : 'variableName'
    }
    stream.next()
    return 'operator'
  },
  indent(state, after, context) {
    const { doc } = context.state
    const line = doc.lineAt(context.pos)
    // The line above decides: a colon opens a block, and return or break ends one.
    let above =
      line.number > 1 && after !== undefined && line.from === context.pos ? doc.line(line.number - 1) : line
    while (!above.text.trim() && above.number > 1) above = doc.line(above.number - 1)
    const width = /^ */.exec(above.text)[0].length
    if (/:\s*(#.*)?$/.test(above.text)) return width + 4
    if (/^\s*(return|break|continue|pass|raise)\b/.test(above.text)) return Math.max(0, width - 4)
    return width
  },
  languageData: { commentTokens: { line: '#' } },
})
const languages = {
  py: () => [pythonLanguage, indentUnit.of('    ')],
  html: () => html(),
  css: () => css(),
  sql: () => sqlLanguage,
  react: () => javascript({ jsx: true }),
  ts: () => javascript({ typescript: true, jsx: true }),
}
export function Editor({ value, mode, onChange, submit, theme, label = 'Your code' }) {
  const ref = useRef(),
    view = useRef(),
    cb = useRef()
  cb.current = { onChange, submit }
  useEffect(() => {
    const instance = new EditorView({
      parent: ref.current,
      doc: value,
      extensions: [
        ...(theme === 'dark' ? [oneDark] : [syntaxHighlighting(lightHighlightStyle)]),
        lineNumbers(),
        drawSelection(),
        history(),
        bracketMatching(),
        closeBrackets(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        EditorState.tabSize.of(mode === 'py' ? 4 : 2),
        (languages[mode] || javascript)(),
        EditorView.contentAttributes.of({
          'aria-label': label,
          'aria-describedby': 'editorKeys',
          // Tells every tool that the keyboard can reach and scroll the code.
          tabindex: '0',
          spellcheck: 'false',
          autocapitalize: 'off',
          autocorrect: 'off',
        }),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              cb.current.submit()
              return true
            },
          },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          indentWithTab,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) cb.current.onChange(u.state.doc.toString())
        }),
      ],
    })
    view.current = instance
    return () => instance.destroy()
  }, [mode, theme])
  useEffect(() => {
    const v = view.current
    if (value !== v.state.doc.toString())
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } })
  }, [value])
  return <div className="editor" ref={ref} />
}
// Some examples are notes in plain words. They have no colors, and a browser may translate them.
const prose = (content, mode) =>
  mode === 'board' ||
  (['choice', 'round'].includes(mode) && !/[=;{}]|\b(function|const|let)\b/.test(content))
export function Code({ content, mode }) {
  const code = useMemo(() => {
    if (prose(content, mode)) return content
    const language =
      mode === 'html'
        ? /<[a-z][^>]*>/i.test(content)
          ? htmlLanguage
          : /(?:display|grid[-\w]*|gap|flex|padding)\s*:/.test(content)
            ? cssLanguage
            : javascriptLanguage
        : mode === 'react'
          ? jsxLanguage
          : mode === 'ts'
            ? tsxLanguage
            : mode === 'py'
              ? pythonLanguage
              : mode === 'sql'
                ? sqlLanguage
                : javascriptLanguage
    const parts = []
    let pos = 0
    highlightTree(language.parser.parse(content), oneDarkHighlightStyle, (a, b, cl) => {
      if (a > pos) parts.push(content.slice(pos, a))
      parts.push(
        <span key={a} className={cl}>
          {content.slice(a, b)}
        </span>,
      )
      pos = b
    })
    parts.push(content.slice(pos))
    return parts
  }, [content, mode])
  return (
    <pre className="snippet" translate={prose(content, mode) ? undefined : 'no'}>
      {code}
    </pre>
  )
}
export function project(source) {
  const setup = `import React, { useState, useRef, useEffect, useMemo, useId, useCallback, useReducer } from 'react'\n\n`
  const files = {
    'index.html':
      '<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>My project board</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>',
    'src/App.jsx': setup + source + '\n\nexport default App\n',
    'src/main.jsx':
      "import React from 'react'\nimport { createRoot } from 'react-dom/client'\nimport App from './App.jsx'\nimport './style.css'\ncreateRoot(document.getElementById('root')).render(<App />)\n",
    'src/style.css':
      '* { box-sizing: border-box }\nbody { margin:16px; color:#222536; background:#f7f8fb; font:15px/1.45 system-ui }\nbutton, input, select { font: inherit; padding:5px 10px; margin:3px; border:1px solid #9d9fb5; border-radius:5px }\nbutton { cursor:pointer }',
    'package.json': JSON.stringify(
      {
        name: 'waypoint-project',
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
        dependencies: { react: '^19.3.1', 'react-dom': '^19.3.1' },
        devDependencies: { vite: '^8.0.0' },
      },
      null,
      2,
    ),
    '.gitignore': 'node_modules\ndist\n.env*\n.vercel\n',
    'README.md':
      '# My React app\n\nOpen Terminal in the unzipped folder with a current Node LTS installed. Run `npm install`, then `npm run dev`. Open the printed address. Edit src/App.jsx. Press Control+C to stop.\n\nRun `npm run build` and `npm run preview` to check the production build. In Vercel select Vite with output directory `dist`. Use sample data only. Check project access before publishing.\n',
  }
  download(
    'waypoint-project.zip',
    zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)]))),
    'application/zip',
  )
}
