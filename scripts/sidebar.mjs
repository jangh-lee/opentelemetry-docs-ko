import fs from 'node:fs'
import nav from '../src/nav.json' with { type: 'json' }

const LINKS = { Registry: '레지스트리', Examples: '예제', 'API reference': 'API 레퍼런스', API: 'API 레퍼런스' }
function label(file) {
  const fm = fs.readFileSync(`src/content/docs/docs/${file}`, 'utf8').split('\n---')[0]
  const get = (re) => fm.match(re)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2')
  return get(/^sidebar:\n\s+label: (.+)$/m) ?? get(/^title: (.+)$/m)
}
const slug = (file) => 'docs/' + file.replace(/\.md$/, '').replace(/(^|\/)index$/, '')
const item = (n) => {
  if (n.link) return { label: LINKS[n.label] ?? n.label, link: n.link }
  const page = { label: label(n.file), slug: slug(n.file).replace(/\/$/, '') }
  return n.items ? { label: page.label, collapsed: true, items: [{ ...page, label: '개요' }, ...n.items.map(item)] } : page
}

/** 원문 메뉴 순서(src/nav.json)와 번역한 제목으로 사이드바를 만든다. */
export const sidebar = nav.map(item)
