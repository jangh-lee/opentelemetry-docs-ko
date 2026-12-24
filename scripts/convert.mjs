#!/usr/bin/env node
// 원문(Hugo) 문서를 Starlight 마크다운으로 바꾼다.
// 사용법: node scripts/convert.mjs <opentelemetry.io 체크아웃> [en|ko] [출력 폴더]
// en은 src/doc-map.json, src/nav.json도 만든다. 필요한 경로: content data config layouts static
import fs from 'node:fs'
import path from 'node:path'
import YAML from 'yaml'

const [SRC, LANG = 'en', OUT = 'src/content/docs/docs'] = process.argv.slice(2)
const ORIGIN = 'https://opentelemetry.io'
const ROOT = path.join(SRC, 'content', LANG)
const EN = path.join(SRC, 'content/en')
const ASSETS = path.resolve('src/assets/docs')
const CACHE = path.join(SRC, '.published')
const yamlFile = (p) => YAML.parse(fs.readFileSync(path.join(SRC, p), 'utf8'))
const site = yamlFile('config/_default/hugo.yaml')
const langs = yamlFile('data/instrumentation.yaml')
const warnings = []

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.md')) out.push(p)
  }
  return out
}
function read(abs) {
  const text = fs.readFileSync(abs, 'utf8')
  const m = text.match(/^---\n([\s\S]*?)\n?---\n?/)
  return m ? { fm: YAML.parse(m[1]) ?? {}, body: text.slice(m[0].length) } : { fm: {}, body: text }
}
const urlOf = (rel) => '/' + rel.replace(/\.md$/, '').replace(/(^|\/)_?index$/, '') .replace(/\/$/, '') + '/'
const fileOf = (rel) => rel.replace(/^docs\//, '').replace(/(^|\/)_index\.md$/, '$1index.md').replace(/([^/]+)\/index\.md$/, '$1/index.md')

const enPages = new Map()
for (const abs of walk(path.join(EN, 'docs'))) {
  const rel = path.relative(EN, abs)
  if (rel.includes('_includes/')) continue
  const { fm, body } = read(abs)
  if (fm.draft || fm.build?.render === 'never') continue
  enPages.set(rel, { rel, fm, body, url: urlOf(rel) })
}
const byUrl = new Map([...enPages.values()].map((p) => [p.url, p]))

/* ---------- 매개변수 ---------- */
const dig = (o, key) => key.split('.').reduce((v, k) => v?.[k], o)
function param(page, key) {
  const chain = [page.fm.params, page.fm]
  let dir = path.dirname(page.rel)
  for (;;) {
    const p = enPages.get(`${dir}/_index.md`) ?? enPages.get(`${dir}/index.md`)
    for (const c of p ? [].concat(p.fm.cascade ?? []) : []) if (!c.target) chain.push(c.params, c)
    if (dir === 'docs' || dir === '.') break
    dir = path.dirname(dir)
  }
  chain.push(site.languages[LANG]?.params, site.params, { notes: { 'docker-compose-v2': "`docker-compose` is deprecated. For details, see\n[Migrate to Compose V2](https://docs.docker.com/compose/)." } })
  for (const o of chain) {
    const v = o && dig(o, key)
    if (v !== undefined) return String(v).trim()
  }
  warnings.push(`${page.rel}: param ${key} 없음`)
  return ''
}

/* ---------- include ---------- */
function include(page, file, args) {
  let dir = path.dirname(page.rel), abs
  for (;;) {
    abs = path.join(ROOT, dir, '_includes', file)
    if (!fs.existsSync(abs)) abs = path.join(EN, dir, '_includes', file)
    if (fs.existsSync(abs) || dir === '.') break
    dir = path.dirname(dir)
  }
  if (!fs.existsSync(abs)) return warnings.push(`${page.rel}: include ${file} 없음`), ''
  const { fm, body } = read(abs)
  const all = { ...fm.params, ...args }
  let text = expand(body, page, all)
  text = text.replace(/^\{\{\s*if( not)? \$(\S+?)\s*\}\}([\s\S]+?)^\{\{\s*end\s*\}\}/gm, (_, not, k, inner) => (!!all[k] !== !!not ? inner : ''))
  // 정의되지 않은 값(다른 치환 문법)은 그대로 둔다
  text = text.replace(/\{\{\s*\$(\.?\w+)\s*\}\}/g, (m, k) => (k in all ? all[k] : m))
  return namespaceRefs(text.trim())
}
let refSeq = 0
/** 포함한 문서의 참조 링크 이름이 본문과 겹치지 않게 미리 인라인으로 바꾼다 */
const namespaceRefs = (t) => inlineRefs(t, `i${refSeq++}`)

/* ---------- 공개 사이트의 렌더링 결과에서 표를 가져온다 ---------- */
const published = new Map()
async function loadPublished() {
  fs.mkdirSync(CACHE, { recursive: true })
  const need = /spec_status|collector-component-rows|ecosystem\/|-support-table|sampling-support-list|apidocs/
  await Promise.all([...enPages.values()].filter((p) => need.test(p.body)).map(async (p) => {
    const f = path.join(CACHE, p.url.replaceAll('/', '_') + '.md')
    if (!fs.existsSync(f)) {
      const r = await fetch(`${ORIGIN}${p.url}index.md`)
      if (!r.ok) throw new Error(`${p.url} ${r.status}`)
      fs.writeFileSync(f, await r.text())
    }
    published.set(p.rel, { text: fs.readFileSync(f, 'utf8'), table: 0, spec: 0 })
  }))
}
function pubSlice(page, before, after) {
  const { text } = published.get(page.rel)
  const line = (s, last) => { const l = s.split('\n').map((x) => x.trim()).filter((x) => x && !x.includes('{{')); return last ? l.at(-1) : l[0] }
  const a = line(before, true), b = line(after, false)
  const i = a ? text.indexOf(a) + a.length : 0
  const j = b ? text.indexOf(b, i) : text.length
  if (i < 0 || j < 0) return warnings.push(`${page.rel}: 공개본에서 위치를 못 찾음`), ''
  return text.slice(i, j).trim().replace(/<!--[\s\S]*?-->/g, '')
}

/* ---------- shortcode ---------- */
function parseArgs(s) {
  const named = {}, pos = []
  for (const m of s.matchAll(/([\w-]+)=("[^"]*"|`[^`]*`|\S+)|"([^"]*)"|`([^`]*)`|(\S+)/g)) {
    if (m[1]) named[m[1]] = m[2].replace(/^["`]|["`]$/g, '')
    else pos.push(m[3] ?? m[4] ?? m[5])
  }
  return { named, pos }
}
const lang = (page, given) => given ?? page.rel.match(/^docs\/languages\/([^/]+)/)?.[1]
function status(l, s) {
  const v = langs[l]?.status?.[s] ?? '-', name = v[0].toUpperCase() + v.slice(1).replace('_', ' ')
  if (['stable', 'development'].includes(v)) return `[${name}](/docs/specs/otel/versioning-and-stability/#${v})`
  if (['alpha', 'beta'].includes(v)) return `[${name}](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/0232-maturity-of-otel.md#${v})`
  return name
}
let tabGroup = 0
function expand(text, page) {
  const p = enPages.get(page.rel) ?? page
  text = text.replace(/\{\{< comment >\}\}[\s\S]*?\{\{< \/comment >\}\}\n*/g, '')
  text = text.replace(/\{\{% alert title="Note" %\}\}([\s\S]*?)\{\{% \/alert %\}\}/g, (_, b) => '> [!NOTE]\n>\n' + b.trim().split('\n').map((l) => `> ${l}`.trimEnd()).join('\n'))
  text = text.replace(/\{\{[%<]\s*config_option([\s\S]*?)[%>]\}\}([\s\S]*?)\{\{[%<]\s*\/config_option\s*[%>]\}\}/g, (_, a, body) => {
    const { named } = parseArgs(a)
    const env = named.envVar ?? named.name.toUpperCase().replace(/[.-]/g, '_')
    return [`- System property: \`${named.name}\``, `- Environment variable: \`${env}\``, ...(named.default !== undefined ? [`- Default: \`${named.default}\``] : [])].join('\n') + '\n\n' + body.trim().replace(/^[ ]{2,}(?=\S)/gm, (m) => m)
  })
  text = text.replace(/\{\{% docs\/languages\/index-intro (\w+) %\}\}([\s\S]*?)\{\{% \/docs\/languages\/index-intro %\}\}/g, (_, l, inner) => intro(page, l, inner.trim()))
  // 탭
  const tabs = []
  text = text.replace(/^([ \t]*)(.*\{\{[%<]\s*\/?tab(?:pane)?\b[\s\S]*?[%>]\}\}.*)$/gm, (m, ind, rest) => {
    rest = rest.replace(/\{\{[%<]\s*(\/?)(tab|tabpane)\b([\s\S]*?)[%>]\}\}/g, (_, close, kind, a) => {
      if (kind === 'tabpane') {
        if (!close) return tabs.push({ id: ++tabGroup, n: 0 }), `\n\n${ind}<div class="otel-tabs">\n`
        tabs.pop()
        return `\n${ind}</div>\n\n`
      }
      if (close) return `\n\n${ind}</section>\n`
      const { named, pos } = parseArgs(a), t = tabs.at(-1), n = ++t.n
      const label = (named.header ?? pos.join(' ')).replaceAll('`', '')
      return `\n${ind}<input type="radio" name="tabs-${t.id}" id="tab-${t.id}-${n}"${n === 1 ? ' checked' : ''} /><label for="tab-${t.id}-${n}">${label}</label>\n${ind}<section>\n\n${ind}`
    })
    return ind + rest.trim()
  })
  text = text.replace(/(<div class="otel-tabs">)\s*\n+(\s*<input)/g, '$1\n$2').replace(/(<\/section>)\s*\n+(\s*(?:<input|<\/div>))/g, '$1\n$2')
  // 목록 안의 탭인데 내용이 들여쓰기되지 않은 경우
  text = text.replace(/^([ \t]+)<section>\n([\s\S]*?)\n\1<\/section>/gm, (m, ind, c) => c.split('\n').some((l) => l.trim() && !l.startsWith(ind)) ? `${ind}<section>\n${c.replace(/^(?=.*\S)/gm, ind)}\n${ind}</section>` : m)
  return text.replace(/^([ \t]*)?\{\{([%<])\s*([\w/.-]+)([\s\S]*?)\/?[%>]\}\}|\{\{([%<])\s*([\w/.-]+)([\s\S]*?)\/?[%>]\}\}/gm, (m, ind, _t, n1, a1, _t2, n2, a2, off, whole) => {
    const name = n1 ?? n2, { named, pos } = parseArgs(a1 ?? a2 ?? '')
    const pub = published.get(page.rel)
    const out = (() => {
      switch (name) {
        case 'param': case '_param': {
          const v = param(p, pos[0])
          // 문장 안에 들어가는 값은 한 줄로 잇는다
          return /^[ \t]*$/.test(whole.slice(whole.lastIndexOf('\n', off) + 1, off) + (ind ?? '')) && /^\s*(\n|$)/.test(whole.slice(off + m.length)) ? v : v.replace(/\s*\n\s*/g, ' ')
        }
        case 'version-from-registry': {
          const v = String(yamlFile(`data/registry/${pos[0]}.yml`).package.version)
          return pos[1] ? v.replace(/^v+/, '') : v
        }
        case 'include': {
          const [file, ...rest] = named.file ? [named.file] : pos
          return include(page, file, { ...named, ...Object.fromEntries(rest.map((v, i) => [String(i + 1), v])) })
        }
        case 'docs/languages/index-intro': return intro(page, pos[0], '')
        case 'docs/languages/libraries-intro': return include(page, 'libraries-intro.md', {}) + '\n\n' + nativeLibs(page, lang(page, pos[0]))
        case 'docs/languages/native-libraries': return nativeLibs(page, lang(page, pos[0]))
        case 'docs/languages/index-adopters': return adopters(pos[0])
        case 'docs/languages/propagation': return include(page, 'propagation.md', { lang: langs[lang(page, pos[0])]?.name ?? '' })
        case 'docs/languages/resources-intro':
          return include(page, 'resources-intro.md', { ...(pos[0] && { aResource: pos.join(' ') }), resourceHRef: page.url === '/docs/concepts/resources/' ? '/docs/specs/otel/resource/sdk/' : '/docs/concepts/resources/' })
        case 'docs/languages/exporters/intro': {
          const l = lang(page, pos[0]), dir = lang(page)
          return include(page, 'exporters/intro.md', { lang: l ?? '', name: langs[l]?.name ?? '', langIdAsPath: dir ?? '', supportsOTLP: ['python', 'js', 'java', 'cpp', 'dotnet'].includes(l), zeroConfigPageExists: byUrl.has(`/docs/zero-code/${dir}/configuration/`) })
        }
        case 'spec_status': return [...pub.text.matchAll(/^.*?(\*\*\[[^\]]+\]\([^)]+\):\*\* [\w ,]+?)\s*$/gm)][pub.spec++]?.[1] ?? (warnings.push(`${page.rel}: spec_status`), '')
        case 'collector-component-rows': {
          const t = pub.text.match(/<table>[\s\S]*?<\/table>/g)[pub.table++]
          return componentTable(t)
        }
        case 'youtube': return `\n[YouTube video](https://www.youtube.com/watch?v=${pos[0]})\n`
        case 'benchmarks': return `[View the benchmark charts on the OpenTelemetry website](${ORIGIN}${page.url})`
        case 'config-types-accordion': return `[Browse the configuration types on the OpenTelemetry website](${ORIGIN}${page.url})`
        case 'dc-converter': return `[Open the configuration converter on the OpenTelemetry website](${ORIGIN}${page.url})`
        case 'apidocs': case 'sampling-support-list': case 'telemetry-support-table': case 'signal-support-table': case 'ecosystem/distributions-table':
          return pubSlice(page, whole.slice(0, off), whole.slice(off + m.length)).replace(/<a href="([^"]+)"[^>]*>\s*([\s\S]*?)\s*<\/a>/g, (_, h, t) => `[${t.replace(/\s+/g, ' ')}](${h})`)
      }
      warnings.push(`${page.rel}: 모르는 shortcode ${name}`)
      return ''
    })()
    return (ind ?? '') + out.replace(/\n(?=[^\n])/g, '\n' + (ind ?? ''))
  })
}
function intro(page, l, inner) {
  return include(page, 'index-intro.md', { name: langs[l].name, lang: l, tracesStatus: status(l, 'traces'), metricsStatus: status(l, 'metrics'), logsStatus: status(l, 'logs'), '.Inner': inner })
}
let registry
function nativeLibs(page, l) {
  registry ??= fs.readdirSync(path.join(SRC, 'data/registry')).filter((f) => f.endsWith('.yml')).map((f) => yamlFile('data/registry/' + f))
  const list = registry.filter((e) => e.language === l && e.isNative === true && e.registryType === 'instrumentation').slice(0, 10)
  return list.map((e) => `- [${e.title}](${e.urls.docs})`).join('\n') + '\n\n' + include(page, 'native-lib-alert.md', { name: langs[l].name, noIntegrations: !list.length })
}
function adopters(l) {
  const L = l[0].toUpperCase() + l.slice(1)
  const list = yamlFile('data/ecosystem/adopters.yaml').filter((a) => a.components?.includes(L)).sort((a, b) => a.name.localeCompare(b.name)).slice(0, 10)
  return `## Who's using OpenTelemetry ${L}?\n\nOpenTelemetry ${L} is in use by a number of organizations, including:\n\n${list.map((a) => `- [${a.name}](${a.url})`).join('\n')}\n\nFor the complete list, and instructions for adding your organization, see\n[Adopters](/ecosystem/adopters/).`
}
function componentTable(html) {
  const cell = (s) => s.replace(/<sup>[\s\S]*?<\/sup>/g, '').replace(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)').replace(/\s+/g, ' ').trim().replaceAll('|', '\\|')
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd]>([\s\S]*?)<\/t[hd]>/g)].map((c) => cell(c[1])))
  const [head, ...body] = rows
  const line = (r) => `| ${r.join(' | ')} |`
  return [line(head), line(head.map(() => '---')), ...body.map(line)].join('\n')
}

/* ---------- 마크다운 ---------- */
/** 코드 블록·인라인 코드를 가리고 fn을 적용한다 */
function outsideCode(text, fn) {
  const keep = []
  const hide = (s) => `\u0000${keep.push(s) - 1}\u0000`
  const lines = [], out = []
  let fence = null
  for (const line of text.split('\n')) {
    const m = line.match(/^(\s*(?:>\s*)*(?:[-*]\s+|\d+\.\s+)?)(`{3,}|~{3,})(.*)$/)
    if (fence) {
      lines.push(line)
      if (m && m[2][0] === fence[0] && m[2].length >= fence.length && !m[3].trim()) (out.push(hide(lines.splice(0).join('\n'))), (fence = null))
    } else if (m) (fence = m[2], lines.push(line))
    else out.push(line)
  }
  if (lines.length) out.push(hide(lines.join('\n')))
  let t = out.join('\n').replace(/(`+)(?!`)([^\u0000]*?[^`\u0000])\1(?!`)/g, (m) => (/\n\s*\n/.test(m) ? m : hide(m)))
  t = fn(t)
  const show = (s) => s.replace(/\u0000(\d+)\u0000/g, (_, i) => show(keep[i]))
  return show(t)
}
const norm = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase()
function inlineRefs(text, ns = '') {
  return outsideCode(text, (t) => {
    const defs = new Map()
    t = t.replace(/^[ \t]*(?:>[ \t]*)*\[(?!\^|!)([^\]]+)\]:[ \t]*\n?[ \t]*(<[^>]+>|\S+)(?:[ \t]*\n?[ \t]*("[^"\n]*"|'[^'\n]*'))?[ \t]*$\n?/gm, (_, k, u) => (defs.set(norm(k), u.replace(/^<|>$/g, '')), ''))
    if (!defs.size) return t
    const get = (k) => defs.get(norm(k))
    const txt = String.raw`((?:[^\[\]]|\[[^\[\]]*\])+)`
    t = t.replace(new RegExp(String.raw`\[${txt}\]\[([^\]]*)\]`, 'g'), (m, a, b) => { const u = get(b || a); return u ? `[${a}](${u})` : m })
    return t.replace(/(^|[^\]\\])\[([^\[\]^!][^\[\]]*)\](?![\[(:])/g, (m, pre, a) => { const u = get(a); return u ? `${pre}[${a}](${u})` : m })
  })
}
const TYPES = { NOTE: ['note'], NB: ['note'], TIP: ['tip'], WARNING: ['caution'], CAUTION: ['caution'], IMPORTANT: ['note', 'Important'] }
function alerts(text) {
  const lines = text.split('\n'), out = []
  let fence = false
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(`{3,}|~{3,})/.test(lines[i])) fence = !fence
    const m = !fence && lines[i].match(/^(\s*(?:[-*]\s+|\d+\.\s+)?)> ?\[!(\w+)\][+-]?\s*(.*)$/)
    if (!m || !TYPES[m[2].toUpperCase()]) { out.push(lines[i]); continue }
    const ind = ' '.repeat(m[1].length), [type, def] = TYPES[m[2].toUpperCase()]
    const title = m[3].trim() || def, body = []
    while (/^\s*>/.test(lines[i + 1] ?? '')) body.push(lines[++i].replace(/^\s*> ?/, ''))
    const inner = alerts(body.join('\n').trim())
    const deep = /^:::/m.test(inner) ? '::::' : ':::'
    out.push(`${m[1]}${deep}${type}${title ? `[${title}]` : ''}`, ...(ind + inner.replace(/\n(?=[^\n])/g, '\n' + ind)).split('\n'), `${ind}${deep}`)
    if ((lines[i + 1] ?? '').trim()) out.push('')
  }
  return out.join('\n')
}
const slug = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>|:[a-z_]+:/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')

function eachHeading(text, fn) {
  let fence = null
  return text.split('\n').map((l) => {
    const f = l.match(/^\s*(`{3,}|~{3,})/)
    if (f && (!fence || f[1].startsWith(fence))) fence = fence ? null : f[1]
    const m = !fence && l.match(/^(\s*#{1,6})\s+(.*?)\s*$/)
    return m ? fn(l, m[1], m[2]) : l
  }).join('\n')
}
function headings(page, text) {
  page.ids = new Map()
  // 제목과 떨어진 {#id}를 제목에 붙인다
  text = text.replace(/^(#{1,6} [^\n]*)\n(?:([^\n#]+)\n)?\{#([\w-]+)\}[ \t]*$/gm, (_, h, more, id) => `${h}${more ? ' ' + more : ''} {#${id}}`)
  text = text.replace(/^\{#([\w-]+)\}[ \t]*\n+(#{1,6} [^\n]*)$/gm, '$2 {#$1}')
  const seen = {}
  return eachHeading(text, (_, h, t) => {
    const id = t.match(/\{#([\w.-]+)[^}]*\}\s*$/)?.[1]
    t = t.replace(/\s*\{[#.][^}]*\}\s*$/, '').replace(/\s+#+$/, '')
    let s = id ?? slug(t)
    if (!id) { const n = seen[s] ?? 0; seen[s] = n + 1; if (n) s += '-' + n }
    page.ids.set(s, !!id)
    return `${h} ${t}`
  })
}
const withAnchor = (id, l) => { const ind = l.match(/^\s*/)[0]; return `${ind}<a id="${id}"></a>\n\n${l}` }
// 원문에서 깨진 앵커
const ANCHORS = { '/docs/contributing/pr-checks/#localization': '#localization-guidelines' }
const used = new Set()
function resolveUrl(page, target) {
  if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) {
    const own = target.match(/^https?:\/\/opentelemetry\.io(\/docs\/.*)$/)
    if (!own) return target
    target = own[1]
  }
  const m = target.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/)
  let [, p, q = '', hash = ''] = m
  if (!p) { if (hash) used.add(page.url + hash); return target }
  let abs = p.startsWith('/') ? p : path.posix.join(page.url, p)
  abs = abs.replace(/\/_?index(\.md)?$/, '/').replace(/\.md$/, '/')
  if (/\.[a-z0-9]{2,5}$/i.test(abs) && !byUrl.has(abs + '/')) return p.startsWith('/') ? target : ORIGIN + abs + q + hash
  if (!abs.endsWith('/') && !/\/ecosystem|\/blog/.test(abs)) abs += '/'
  if (!byUrl.has(abs) && aliases.has(abs.slice(0, -1))) abs = aliases.get(abs.slice(0, -1))
  const to = byUrl.get(abs)?.fm.redirect
  if (to) return to
  hash = ANCHORS[abs + hash] ?? hash
  if (hash) used.add(abs + hash)
  return abs + q + hash
}
function image(page, src, outFile) {
  if (/^https?:/.test(src)) return src
  const abs = src.startsWith('/') ? src : path.posix.join(page.url, src)
  const from = [path.join(EN, abs), path.join(SRC, 'static', abs), path.join(EN, page.rel, '..', src)].find((f) => fs.existsSync(f))
  if (!from) return warnings.push(`${page.rel}: 이미지 ${src} 없음`), ORIGIN + abs
  const to = path.join(ASSETS, abs.replace(/^\/(docs\/)?/, ''))
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
  return path.relative(path.dirname(path.resolve(OUT, outFile)), to).split(path.sep).join('/').replace(/^(?!\.)/, './')
}
const LANG_ALIAS = { Dockerfile: 'dockerfile', nocode: 'text', none: 'text', terminal: 'shell', csproj: 'xml', cmd: 'bat', conf: 'ini', env: 'dotenv', promql: 'text', plaintext: 'text', txt: 'text' }
function body(page) {
  let t = expand(page.body, page)
  t = inlineRefs(t)
  t = alerts(t)
  t = headings(page, t)
  t = t.replace(/^(\s*(?:[-*]\s+|\d+\.\s+)?`{3,})([\w+.-]*)[ \t]*([^`\n]*)$/gm, (_, f, l, a) => {
    const hl = a?.match(/hl_lines=(\[[^\]]*\]|"[^"]*"|\S+?)(?=[\s,}])/)?.[1].match(/\d+(?:-\d+)?/g)
    const title = a && !/[{=]/.test(a) ? ` title="${a.trim()}"` : ''
    return f + (LANG_ALIAS[l] ?? l) + title + (hl ? ` {${hl.join(',')}}` : '')
  })
  return outsideCode(t, (s) => {
    s = s.replace(/[ \t]*<!--[\s\S]*?-->[ \t]*\n?/g, '').replace(/^\{\.[^}]*\}[ \t]*$/gm, '').replaceAll(':warning:', '⚠️')
    s = s.replace(/<img\b[^>]*?>/g, (m) => { const src = m.match(/src="([^"]+)"/)[1], alt = m.match(/alt="([^"]*)"/)?.[1] ?? ''; return /otel-icon/.test(m) ? '' : `![${alt}](${src})` })
    s = s.replace(/(!?)\[((?:[^\[\]]|\[(?:[^\[\]]|\[[^\]]*\])*\])*)\]\(\s*(<[^>]*>|[^\s)]*(?:\([^)]*\)[^\s)]*)*)((?:\s+(?:"[^"]*"|'[^']*'))?)\s*\)/g, function rep(m, img, label, url, title) {
      url = url.replace(/^<|>$/g, '')
      if (img) return `![${label}](${image(page, url, page.out)}${title})`
      label = label.replace(/(!)\[([^\]]*)\]\(([^)\s]+)\)/g, (_, i, a, u) => `![${a}](${image(page, u, page.out)})`)
      return `[${label}](${resolveUrl(page, url)}${title})`
    })
    s = s.replace(/(<a\s[^>]*href=")([^"]+)"/g, (_, a, u) => `${a}${resolveUrl(page, u)}"`)
    return s.replace(/\n{3,}/g, '\n\n').trim() + '\n'
  })
}

/* ---------- 실행 ---------- */
const aliases = new Map()
for (const p of enPages.values()) for (const a of [].concat(p.fm.aliases ?? [])) if (typeof a === 'string' && !a.includes('*')) aliases.set((a.startsWith('/') ? a : path.posix.join(path.posix.dirname(p.url.slice(0, -1)), a)).replace(/\/$/, ''), p.url)
await loadPublished()
fs.rmSync(OUT, { recursive: true, force: true })
const pages = []
for (const p of enPages.values()) {
  if (p.fm.redirect) continue
  let page = { ...p, out: fileOf(p.rel) }
  if (LANG !== 'en') {
    const f = path.join(ROOT, p.rel)
    if (!fs.existsSync(f)) continue
    const own = read(f)
    page = { ...page, fm: { ...p.fm, ...own.fm }, body: own.body }
  }
  page.text = body(page)
  pages.push(page)
}
for (const p of pages) {
  const seen = {}
  p.text = eachHeading(p.text, (l, h, t) => {
    let s = slug(t)
    const n = seen[s] ?? 0; seen[s] = n + 1
    if (n) s += '-' + n
    return used.has(`${p.url}#${s}`) && p.ids.get(s) === false ? withAnchor(s, l) : l
  })
  // 원문이 지정한 id
  const custom = [...p.ids].filter(([, c]) => c).map(([id]) => id)
  if (custom.length) {
    const order = [...p.ids]
    let i = 0
    p.text = eachHeading(p.text, (l) => { const [id, c] = order[i++] ?? []; return c ? withAnchor(id, l) : l })
  }
  const strip = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\{\{.*?\}\}/g, '').replace(/\s+/g, ' ').trim()
  const fm = { title: strip(p.fm.title) }
  if (p.fm.description) fm.description = strip(p.fm.description)
  if (p.fm.linkTitle && p.fm.linkTitle !== p.fm.title) fm.sidebar = { label: strip(p.fm.linkTitle) }
  const f = path.join(OUT, p.out)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, `---\n${YAML.stringify(fm, { lineWidth: 0 })}---\n\n${p.text}`)
}
if (LANG === 'en') {
  const docs = pages.map((p) => ({ file: p.out, id: p.out.replace(/\.md$/, ''), origin: p.url.replace(/\/$/, ''), site: p.url, source: p.rel.replace(/^docs\//, '') }))
  const redirects = Object.fromEntries([...aliases].filter(([a, to]) => a.startsWith('/docs') && !byUrl.has(a + '/') && !byUrl.get(to).fm.redirect))
  fs.writeFileSync('src/doc-map.json', JSON.stringify({ docs, redirects }, null, 1) + '\n')
  const tree = (dir) => [...enPages.values()].filter((p) => p.url !== dir && path.posix.dirname(p.url.slice(0, -1)) + '/' === dir)
    .sort((a, b) => (a.fm.weight || 1e6) - (b.fm.weight || 1e6) || String(a.fm.linkTitle ?? a.fm.title).localeCompare(String(b.fm.linkTitle ?? b.fm.title)))
    .map((p) => {
      if (p.fm.redirect) return { label: String(p.fm.linkTitle ?? p.fm.title), link: /^https?:/.test(p.fm.redirect) ? p.fm.redirect : ORIGIN + p.fm.redirect }
      const items = tree(p.url)
      return { file: fileOf(p.rel), ...(items.length && { items }) }
    })
  fs.writeFileSync('src/nav.json', JSON.stringify(tree('/docs/'), null, 1) + '\n')
}
console.log(`${LANG}: ${pages.length}쪽, 경고 ${warnings.length}개`)
for (const w of warnings) console.log('  ' + w)
