import docMap from './src/doc-map.json' with { type: 'json' }
import { sidebar } from './scripts/sidebar.mjs'

/** @type {import('./core/types').SiteConfig} */
export default {
  name: 'OpenTelemetry',
  title: 'OpenTelemetry 한국어 문서',
  description: 'OpenTelemetry 공식 문서의 한국어 번역입니다.',
  translatedAt: '2026-12-24',
  upstream: {
    origin: 'https://opentelemetry.io',
    repo: 'https://github.com/open-telemetry/opentelemetry.io',
    branch: 'main',
    docsPath: 'content/en/docs',
    commit: '6b6ec20c5ad7a471d2398917c2d4a859738b9848',
    version: '2026-12-24',
  },
  github: 'https://github.com/open-telemetry',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.ko' },
  docMap,
  untranslated: ['/docs/specs/'],
  customCss: ['./src/tabs.css'],
  sidebar,
}
