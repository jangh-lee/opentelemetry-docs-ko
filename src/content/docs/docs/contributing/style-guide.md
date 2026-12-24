---
title: 문서 스타일 가이드
description: OpenTelemetry 문서를 작성할 때의 용어와 스타일.
sidebar:
  label: 스타일 가이드
---

아직 공식 스타일 가이드는 없지만, 현재 OpenTelemetry 문서 스타일은 다음 스타일 가이드를 참고했다.

- [Google Developer Documentation Style Guide](https://developers.google.com/style)
- [Kubernetes Style Guide](https://kubernetes.io/docs/contribute/style/style-guide/)

다음 섹션에는 OpenTelemetry 프로젝트에 해당하는 지침을 담았다.

:::note
스타일 가이드의 많은 요건은 자동화를 실행해 강제할 수 있다. [풀 리퀘스트](https://docs.github.com/en/get-started/learning-about-github/github-glossary#pull-request)(PR)를 제출하기 전에 로컬 컴퓨터에서 `npm run fix:all`을 실행하고 변경 사항을 커밋한다.

오류나 [PR 검사 실패](/docs/contributing/pr-checks/)가 발생하면, 스타일 가이드를 읽고 흔한 문제를 고치는 방법을 알아본다.
:::

<a id="opentelemetryio-word-list"></a>

## OpenTelemetry.io 단어 목록

사이트 전체에서 일관되게 사용할 OpenTelemetry 고유 용어와 단어 목록이다.

- [OpenTelemetry](/docs/concepts/glossary/#opentelemetry)와
  [OTel](/docs/concepts/glossary/#otel)
- [Collector](/docs/concepts/glossary/#collector)
- [OTEP](/docs/concepts/glossary/#otep)
- [OpAMP](/docs/concepts/glossary/#opamp)

OpenTelemetry 용어와 정의의 전체 목록은 [용어집](/docs/concepts/glossary/)을 참고한다.

다른 CNCF 프로젝트나 서드파티 도구 같은 고유명사는 올바르게 쓰고 원래의 대소문자 표기를 사용한다. 예를 들어 "postgre"가 아니라 "PostgreSQL"로 쓴다. 전체 목록은 [`.textlintrc.yml`](https://github.com/open-telemetry/opentelemetry.io/blob/main/.textlintrc.yml) 파일을 확인한다.

## Markdown

사이트 페이지는 [Goldmark](https://gohugo.io/configuration/markup/#goldmark) Markdown 렌더러가 지원하는 Markdown 문법으로 작성한다. 지원하는 Markdown 확장의 전체 목록은 [Goldmark](https://gohugo.io/configuration/markup/#goldmark)를 참고한다.

다음 Markdown 확장도 사용할 수 있다.

- [알림](#alerts)
- [이모지](https://gohugo.io/quick-reference/emojis/): 사용할 수 있는 이모지의 전체 목록은 Hugo 문서의
  [Emojis](https://gohugo.io/quick-reference/emojis/)를 참고한다.

<a id="alerts"></a>

### 알림

다음 확장 문법으로 알림을 작성할 수 있다.

- [GitHub-flavored Markdown](https://github.github.com/gfm/)(GFM) [알림](https://docs.github.com/en/contributing/style-guide-and-content-model/style-guide#alerts)
- 사용자 정의 알림 제목을 위한 [Obsidian callout](https://help.obsidian.md/callouts) 문법

각각의 예는 다음과 같다.

```markdown
> [!TIP]
>
> If you are writing new content, generally prefer using this blockquote alert
> syntax instead of the Docsy
> [alert shortcode](https://www.docsy.dev/docs/content/shortcodes/#alert).

> [!WARNING] :warning: Blank line required!
>
> This site uses the [Prettier] formatter, and it requires an empty line
> separating the alert tag/title from the alert body.
```

렌더링 결과는 다음과 같다.

:::tip
새 콘텐츠를 작성한다면 일반적으로 Docsy의 [alert 숏코드](https://www.docsy.dev/docs/content/shortcodes/#alert) 대신 이 인용 블록 알림 문법을 사용하는 편이 좋다.
:::

:::caution[⚠️ 빈 줄 필수!]
이 사이트는 [Prettier](https://prettier.io) 포매터를 사용하며, 알림 태그/제목과 알림 본문 사이에 빈 줄이 있어야 한다.
:::

인용 블록 알림 문법의 자세한 내용은 Docsy 문서의 [Alerts](https://www.docsy.dev/docs/content/adding-content/#alerts)를 참고한다.

### 링크 참조

Markdown [참조 링크](https://spec.commonmark.org/0.31.2/#reference-link)를 사용할 때는 _축약(shortcut)_ 형식 `[text]`보다 _접힌(collapsed)_ 형식 `[text][]`를 우선한다. 둘 다 유효한 [CommonMark](https://spec.commonmark.org/0.31.2/#reference-link)이지만, 축약 형식은 모든 Markdown 도구가 일관되게 인식하지는 않는다. 특히 `[example]`을 쓰고 정의를 빠뜨려도 [markdownlint](https://github.com/DavidAnson/markdownlint) 린터는 경고하지 않는다[^md052]. 텍스트는 링크 대신 문자 그대로의 `[example]`로 조용히 렌더링된다. 접힌 형식 `[example][]`를 사용하면 린터가 빠진 정의를 바로 잡아낸다.

[^md052]:
    구체적으로 내장 [MD052](https://github.com/DavidAnson/markdownlint/blob/main/doc/md052.md) 규칙(`reference-links-images`)은 기본적으로
    접힌 형식과 전체 참조 형식만 검사한다. `shortcut_syntax` 옵션으로 축약
    참조를 포함할 수 있지만 실제로는 잘
    동작하지 않는다.

이는 `no-shortcut-ref-link` 사용자 정의 규칙으로 강제한다. `npm run fix:markdown`을 실행하면 축약 참조를 자동으로 변환한다.

<a id="markdown-standards"></a>

### Markdown 검사

Markdown 파일의 표준과 일관성을 지키기 위해 모든 파일은 [markdownlint](https://github.com/DavidAnson/markdownlint)가 강제하는 특정 규칙을 따라야 한다. 전체 목록은 [.markdownlint.yaml](https://github.com/open-telemetry/opentelemetry.io/blob/main/.markdownlint.yaml)과 [.markdownlint-cli2.yaml](https://github.com/open-telemetry/opentelemetry.io/blob/main/.markdownlint-cli2.yaml) 파일을 확인한다.

규칙에 정당한 예외가 있으면 `markdownlint-disable` 지시문으로 규칙 경고를 억제한다. 자세한 내용은 [markdownlint 문서](https://github.com/DavidAnson/markdownlint#configuration)를 참고한다.

Markdown [파일 형식](#file-format)도 강제하며 파일의 줄 끝 공백을 제거한다. 따라서 공백 2개 이상을 사용하는 [줄 바꿈 문법](https://www.markdownguide.org/basic-syntax/#line-breaks)은 쓸 수 없다. 대신 `<br>`을 쓰거나 텍스트 형식을 다시 잡는다.

<a id="spell-checking"></a>

## 맞춤법 검사

[CSpell](https://github.com/streetsidesoftware/cspell)을 사용해 모든 텍스트의 철자가 올바른지 확인한다.

`cspell`이 "Unknown word"를 보고하면 단어를 올바르게 썼는지 확인한다. 올바르면 다음 위치 중 하나에 단어를 추가한다.

- 페이지 front matter의 페이지 로컬 `cSpell:ignore` 목록. 자세한 내용은 아래를
  참고한다.
- 로케일별 단어 목록 파일
- 공통 [all-words.txt](https://github.com/open-telemetry/opentelemetry.io/blob/main/.cspell/all-words.txt) 단어 목록

### 페이지 로컬 `cSpell:ignore` 목록

모르는 단어가 한 페이지나 몇 페이지에만 나오면, 페이지 front matter의 페이지 로컬 `cSpell:ignore` 목록에 추가한다.

```markdown
---
title: PageTitle
cSpell:ignore: <word>
---
```

Markdown이 아닌 파일에는 파일에 맞는 주석 줄에 `cSpell:ignore <word>`를 추가한다. 예를 들어 [레지스트리](/ecosystem/registry/) 항목 YAML 파일에서는 다음과 같은 모습이다.

```yaml
# cSpell:ignore <word>
title: registryEntryTitle
```

### 단어 목록 파일

모르는 단어가 여러 페이지에 나오거나 기술 용어라면 로케일별 단어 목록 파일에 추가한다. 단어 목록 파일은 [.cspell/](https://github.com/open-telemetry/opentelemetry.io/blob/main/.cspell/) 디렉터리에 있다.

`opamp`처럼 모든 로케일에서 철자가 올바른 단어는 [all-words.txt](https://github.com/open-telemetry/opentelemetry.io/blob/main/.cspell/all-words.txt) 파일에 추가한다.

<a id="file-format"></a>

## 파일 형식

파일 서식은 [Prettier](https://prettier.io)로 강제한다. 다음과 같이 실행한다.

- 모든 파일의 서식을 맞추려면 `npm run fix:format`
- 마지막 커밋 이후 변경된 파일만 서식을 맞추려면
  `npm run fix:format:diff`
- 다음 커밋을 위해 스테이징한 파일만 서식을 맞추려면
  `npm run fix:format:staged`

<a id="file-names"></a>

## 파일 이름

모든 파일 이름은 [케밥 케이스(kebab case)](https://en.wikipedia.org/wiki/Letter_case#Kebab_case)여야 한다.

## 유효성 검사 문제 고치기

유효성 검사 문제를 고치는 방법은 [풀 리퀘스트 검사](/docs/contributing/pr-checks/)를 참고한다.
