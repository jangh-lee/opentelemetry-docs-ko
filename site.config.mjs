/** @type {import('./core/types').SiteConfig} */
export default {
  name: 'Example',
  title: 'Example 한국어 문서',
  description: 'Example 공식 문서의 한국어 번역입니다.',
  translatedAt: '2026-01-01',
  upstream: {
    origin: 'https://example.com',
    repo: 'https://github.com/example/website',
    branch: 'main',
    docsPath: 'docs',
    commit: 'main',
    version: 'v1.0',
  },
  // license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.ko' },
  sidebar: [{ label: '문서', items: [{ autogenerate: { directory: 'docs' } }] }],
}
