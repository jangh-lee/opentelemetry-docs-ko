# docs-ko-template

공식 문서를 한국어로 옮기는 Astro Starlight 사이트의 템플릿

## 새 사이트

1. `gh repo create jangh-lee/<제품>-docs-ko --template jangh-lee/docs-ko-template --public --clone`
2. `site.config.mjs`, `package.json`의 `name`, `번역규칙.md` 용어집, `public/favicon.svg`, `LICENSE` 수정
3. 번역문을 `src/content/docs/docs/`에 원문과 같은 경로로 추가
4. `npm ci && npm run build && npm run check-links -- --strict`
5. 저장소 Settings → Pages → Source를 GitHub Actions로 설정

## 공통 파일 동기화

| 명령 | 동작 |
| --- | --- |
| `npm run sync-core` | 템플릿 main의 공통 파일로 갱신 |
| `npm run sync-core -- --check` | 차이만 확인 |
| `npm run sync-core -- --from <경로> --ref <브랜치>` | 다른 템플릿에서 가져오기 |

## 구성

| 경로 | 구분 | 내용 |
| --- | --- | --- |
| `core/` | 공통 | Astro 설정, 링크 변환, 페이지 안내, 스타일, 검사, 공통 번역 규칙 |
| `.github/workflows/deploy.yml` | 공통 | GitHub Pages 배포 |
| `public/*.js` | 공통 | 사이드바 접기, 코드 강조 |
| `site.config.mjs` | 사이트별 | 제목, 원문 저장소, 기준 커밋, 사이드바. 항목은 `core/types.d.ts` |
| `번역규칙.md` | 사이트별 | 제품 용어집 |
| `src/` | 사이트별 | 번역문 |

공통 파일은 이 저장소에서만 고친다.
