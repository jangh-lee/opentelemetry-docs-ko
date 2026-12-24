---
title: 풀 리퀘스트 검사와 테스트
description: 풀 리퀘스트가 모든 검사를 통과하게 하는 방법을 알아본다
sidebar:
  label: PR 검사와 테스트
---

[opentelemetry.io 리포지터리](https://github.com/open-telemetry/opentelemetry.io)에 [풀 리퀘스트](https://docs.github.com/en/get-started/learning-about-github/github-glossary#pull-request)(PR)를 올리면 일련의 검사가 실행된다. PR 검사는 다음을 확인한다.

- [CLA](#easy-cla)에 서명했는가
- PR이 [Netlify를 통해 배포](#netlify-deployment)에 성공하는가
- 변경 사항이 [스타일 가이드](#checks)를 준수하는가

:::note
PR 검사 중 하나라도 실패하면, 먼저 로컬에서 `npm run fix`를 실행해 [콘텐츠 문제를 고쳐](/docs/contributing/pull-requests/#fix-issues) 본다.

PR에 `/fix` 댓글을 달 수도 있다. 그러면 OpenTelemetry Bot이 대신 해당 명령을 실행해 PR을 갱신한다. 그 변경 사항을 로컬로 pull해야 한다.

문제가 계속되는 경우에만, 아래에서 각 검사가 하는 일과 실패 상태에서 복구하는 방법을 읽는다.
:::

<a id="easy-cla"></a>

## `Easy CLA`

[CLA에 서명](/docs/contributing/prerequisites/#cla)하지 않았으면 이 검사가 실패한다.

<a id="netlify-deployment"></a>

## Netlify 배포

[Netlify](https://www.netlify.com/) 빌드가 실패하면 **Details**를 선택해 자세한 내용을 확인한다.

`"build.command" failed` 바로 앞에 `?? some/path` 상태 줄이 있고, 그 경로가 PR에서 건드리지 않은 것이라면, 변경 사항이 아니라 오래된 Netlify 빌드 캐시 때문에 빌드가 실패했을 수 있다.

1. PR 댓글로 메인테이너에게 캐시 없이 빌드를 재시도해 달라고 요청한다.
   캐시 삭제 절차는
   [의존성 관리](/site/build/dependencies/#netlify-build-cache)를 참고한다.
2. 캐시 없는 재시도에서도 실패가 반복되면 캐시가 원인이 아니다.
   빌드의 어떤 단계가 그 경로에 쓰고 있으며, 변경 사항이 가장 먼저 의심되는
   대상이다.

<a id="checks"></a>

## GitHub PR 검사

기여가 [스타일 가이드](/docs/contributing/style-guide/)를 따르도록, 스타일 가이드 규칙을 확인하고 문제를 발견하면 실패하는 일련의 검사를 구현했다.

아래 섹션에서는 현재 검사와 관련 오류를 고치는 방법을 설명한다.

:::note
최근 블로그 글만 검사한다. 자세한 내용은 [오래된 블로그는 갱신하지 않음](/docs/contributing/blog/#old-blogs-are-not-updated)을 참고한다. 특히 오래된 글은 웹사이트에 렌더링되지만, 아래 검사는 오래된 블로그에 적용되지 않는다.
:::

### `TEXT linter`

이 검사는 [OpenTelemetry 고유 용어와 단어가 사이트 전체에서 일관되게 쓰이는지](/docs/contributing/style-guide/#opentelemetryio-word-list) 확인한다.

문제가 발견되면 PR의 `files changed` 뷰에서 파일에 주석이 추가된다. 이를 고쳐 검사를 통과시킨다. 또는 로컬에서 `npm run check:text -- --fix`를 실행해 대부분의 문제를 고칠 수 있다. `npm run check:text`를 다시 실행해 남은 문제를 수동으로 고친다.

<a id="markdown-linter"></a>

### `MARKDOWN linter`

이 검사는 [Markdown 파일의 표준과 일관성이 지켜지는지](/docs/contributing/style-guide/#markdown-standards) 확인한다.

문제가 발견되면 `npm run fix:markdown`을 실행해 대부분의 문제를 자동으로 고친다. 남은 문제는 `npm run check:markdown`을 실행하고 제안된 변경을 수동으로 적용한다.

### `SPELLING check`

이 검사는 모든 로케일에서 [모든 단어의 철자가 올바른지](/docs/contributing/style-guide/#spell-checking) 확인한다.

검사가 실패하면 로컬에서 `npm run check:spelling`을 실행해 문제를 나열한다. 허용 단어를 추가하거나 변경하려면 스타일 가이드의 [맞춤법 검사](/docs/contributing/style-guide/#spell-checking)를 참고한다.

### `CSPELL` 검사

이 검사는 front matter의 cSpell `cSpell:ignore` 목록이 정규화되었고 `.cspell/*.txt` 단어 목록이 정렬되어 있는지 확인한다(`npm run fix:dict` 참고).

이 검사가 실패하면 로컬에서 `npm run fix:dict`를 실행하고 변경 사항을 새 커밋으로 push한다.

### `FILE FORMAT`

이 검사는 모든 파일이 [Prettier 서식 규칙](/docs/contributing/style-guide/#file-format)을 따르는지 확인한다.

이 검사가 실패하면 로컬에서 `npm run fix:format`을 실행하고 변경 사항을 새 커밋으로 push한다.

### `FILENAME check`

이 검사는 다음을 확인한다.

- 모든 [파일 이름이 kebab-case](/docs/contributing/style-guide/#file-names)인지
- 리포지터리에 더 이상 쓰지 않는 파일이나 폴더가 없는지(아래 목록 참고)

각 오류 주석의 안내를 따른다. 로컬에서 수정하려면 `npm run fix:filenames`를 실행하고 변경 사항을 새 커밋으로 push한다.

:::note
`fix:filenames`는 더 이상 쓰지 않는 파일이나 폴더를 **삭제**할 수 있다.
:::

#### 더 이상 쓰지 않는 파일과 폴더

이 검사는 다음의 더 이상 쓰지 않는 경로를 지적한다.

- `tools/` - [code-excerpts 도구가 npm 패키지로 옮겨지면서](https://github.com/open-telemetry/opentelemetry.io/pull/9638) 제거됨
- `static/refcache.json` - [Lychee로 전환](https://github.com/open-telemetry/opentelemetry.io/pull/10911)하면서 제거됨.
  브랜치에서 이 파일이 되살아나면 [오래된 브랜치 갱신 안내](https://github.com/open-telemetry/opentelemetry.io/issues/10990)를 따른다.
- **추적되는** 파일로서의 `.lycheecache` - 커밋되는 링크 캐시가
  [`link-cache.jsonc`가 되면서](https://github.com/open-telemetry/opentelemetry.io/pull/11649) 추적이 해제됨. 브랜치에서 아직 커밋한다면
  [갱신 안내](https://github.com/open-telemetry/opentelemetry.io/issues/11928)를 따른다.

### `BUILD`와 `CHECK LINKS`

이 두 검사는 웹사이트를 빌드하고 링크가 유효한지 확인한다.

:::note
사이트 내부 링크에 대한 경고는 [사이트 내부 링크에는 항상 경로 사용](#avoid-external-site-local-links)을 참고한다.
:::

#### 404 고치기

링크 검사기가 **유효하지 않음**(HTTP 상태 **404**)으로 보고한 URL은 고쳐야 한다.

<a id="handling-valid-external-links"></a>

#### 유효한 외부 링크 처리

링크 검사기는 검사기를 차단하는 서버로부터 200(성공) 이외의 HTTP 상태를 받는 경우가 있다. 이런 서버는 흔히 404 외의 400번대 상태를 반환하며, 401, 403, 406이 가장 흔하다. LinkedIn 같은 일부 서버는 999를 보고한다.

검사기가 성공 상태를 받지 못하는 외부 링크를 직접 확인했다면, 링크 검사기가 무시하도록 URL에 다음 쿼리 파라미터를 추가할 수 있다. `?link-check=no`, 또는 다른 쿼리 파라미터가 있으면 `&link-check=no`다. 예를 들어 다음 URL은 무시된다.

- `https:/some-example.org?link-check=no`
- `https:/some-example.org?other-param=value&link-check=no`

`link-check=no`를 추가할 때는 `last-validated=YYYY-MM-DD` 파라미터도 덧붙여 수동 확인 날짜를 기록한다. 예:

- `https:/some-example.org?link-check=no&last-validated=2026-08-02`

<a id="check-links-production-internal"></a>

### `CHECK LINKS (production, internal)`

이 검사는 페이지가 **초안**이나 **미래 날짜** 페이지로 링크하면 실패한다. 이런 페이지는 배포 미리보기에는 렌더링되지만 프로덕션 사이트에서는 빠진다. 게시된 페이지로 링크하거나 대상을 먼저 게시한다. `CHECK LINKS`가 같은 페이지를 없는 페이지로 보고하면 아예 존재하지 않는 것이므로 링크를 고친다. 이 검사가 빌드하고 다루는 범위는 [미게시 페이지로의 링크](/site/build/link-checking/#production-internal)를 참고한다.

<a id="cache-updates-committed"></a>

### `CACHE updates committed?`

외부 링크를 추가하거나 변경하면 링크 검사기가 링크 캐시(`link-cache.jsonc`)에 기록하며, 갱신된 캐시를 커밋할 때까지 이 검사는 실패한다.

브랜치가 `link-cache.jsonc` 도입 이전에 만들어졌다면 먼저 `main`에서 갱신한다. 캐시 파일 자체의 충돌을 포함한 방법은 [갱신 안내](https://github.com/open-telemetry/opentelemetry.io/issues/11928)를 참고한다. 그런 다음 아래 중 하나를 수행한다.

- PR에 [`/fix:link-cache`](/docs/contributing/pull-requests/#fixing-prs-in-github) 댓글을 단다.
  OpenTelemetry 봇이 캐시를 갱신해 준다(`link-cache.jsonc` 도입 이전의
  브랜치에서는 봇이 거부하고 같은 안내를 가리킨다). 또는
- 로컬에서 빌드하고 링크를 검사한다. `npm run install:safe` 후
  `npm run check:links`를 실행하면 링크 캐시도 갱신된다. 통과한 실행의
  캐시 변경 사항을 새 커밋으로 push한다.

### `WARNINGS in build log?`

이 검사가 실패하면 `npm run log:build` 단계 아래의 `BUILD` 로그에서 그 밖의 잠재적 문제를 확인한다. 복구 방법을 모르면 메인테이너에게 도움을 요청한다.

<a id="avoid-external-site-local-links"></a>

#### 사이트 내부 링크에는 항상 경로 사용

OpenTelemetry 웹사이트 안의 페이지로 링크할 때는 외부 링크 대신 로컬 경로를 사용한다. 그렇지 않으면 빌드에서 경고가 발생한다.

빌드 경고를 해결하려면 전체 URL에서 경로 부분만 남긴다.

| ❌ 사용하지 않음 | ✅ 대신 사용 |
| ----------------------------------------- | ----------------- |
| `https://opentelemetry.io/docs/concepts/` | `/docs/concepts/` |
| `https://www.opentelemetry.io/blog/...`   | `/blog/...`       |

로컬 경로를 사용하면 다음이 보장된다.

- 사이트 내부 페이지가 같은 브라우저 탭에서 열린다. 외부 링크는 새
  탭에서 열리는데, 사이트 내부 이동에는 바람직하지 않은 동작이다
- 로컬라이제이션 링크 처리가 예상대로 동작한다. 링크 앞에 적절한 언어
  코드가 자동으로 붙는다
- 로컬 경로는 링크 검사가 더 쉽고 링크 캐시를 불필요하게
  채우지 않는다

<details>
<summary>메인테이너를 위한 참고</summary>

다음 코드가 이 섹션에서 설명한 링크 요건을 강제한다.

- 이 경고를 내는 render-link 훅:
  [`layouts/_markup/render-link.html`](https://github.com/open-telemetry/opentelemetry.io/blob/main/layouts/_markup/render-link.html)
- 전체 URL을 로컬 경로로 자동 변환하는 스크립트:
  [`scripts/content-modules/adjust-pages/`](https://github.com/open-telemetry/opentelemetry.io/tree/main/scripts/content-modules/adjust-pages)

</details>

<a id="localized-drafts"></a>

#### 로컬라이즈 페이지를 초안으로 표시하지 않기

빌드는 초안으로 표시한 로컬라이즈 페이지를 경고한다. 규칙과 해결 방법은 [초안 페이지](/docs/contributing/localization/#drafts)를 참고한다.

<a id="localization-guidelines"></a>

### `LOCALIZATION` guidelines

이 검사는 로컬라이제이션 간에 [이미지와 다른 에셋을 복사하지 않기](/docs/contributing/localization/#images)처럼, 기계적으로 확인할 수 있으면서 다른 검사가 다루지 않는 [로컬라이제이션 지침](/docs/contributing/localization/)을 강제한다.

이 검사가 실패하면 로컬에서 `npm run fix:l10n`을 실행하고 변경 사항을 새 커밋으로 push한다.

### `TEST (excluding test:base)`

`npm run test:compound-tests`를 실행하며, 이는 복합 `test:*-*` NPM 스크립트(예: Netlify edge function 테스트)를 실행한다. `test:base`는 실행하지 **않는다**.
