---
title: 사이트 로컬라이제이션
description: 영어 외 로컬라이제이션의 사이트 페이지를 만들고 유지 관리한다.
sidebar:
  label: 로컬라이제이션
---

OTel 웹사이트는 페이지 로컬라이제이션을 지원하기 위해 Hugo의 [다국어 프레임워크](https://gohugo.io/content-management/multilingual/)를 사용한다. 영어가 기본 언어이고, 미국 영어가 기본(암시적) 로컬라이제이션이다. 상단 내비게이션의 언어 드롭다운 메뉴에서 볼 수 있듯, 점점 더 많은 다른 로컬라이제이션을 지원한다.

## 번역 지침

영어 웹사이트 페이지를 번역할 때는 이 섹션의 안내를 따를 것을 권장한다.

### Summary

<a id="do"></a>

#### ✅ 해야 할 일

<div class="border-start border-success bg-success-subtle">

- **번역한다**:
  - 다음을 포함한 페이지 콘텐츠:
    - Mermaid [다이어그램](#images)의 텍스트 필드
    - 코드 발췌의 코드 주석(선택)
  - `title`, `linkTitle`, `description`의 [front matter](https://gohugo.io/content-management/front-matter/) 필드 값
  - 별도 표시가 없는 한 **모든** 페이지 콘텐츠와 front matter
- 원문의 _내용_, _의미_, *스타일*을 **유지한다**
- [작은 풀 리퀘스트](#small-prs)로 작업을 **_점진적으로_ 제출한다**
- 의문이나 질문이 있으면 다음을 통해 [메인테이너](https://github.com/orgs/open-telemetry/teams/docs-maintainers)에게 **묻는다**.
  - [Slack](https://slack.cncf.io/)의 `#otel-docs-localization` 또는 `#otel-comms` 채널
  - [Discussion](https://github.com/open-telemetry/opentelemetry.io/discussions?discussions_q=is%3Aopen+label%3Ai18n), 이슈, PR 댓글

</div>

<a id="do-not"></a>

#### ❌ 하지 말아야 할 일

<div class="border-start border-warning bg-warning-subtle">

- **번역하지 않는다**:
  - `TIP`, `WARNING` 같은 [알림 유형](/docs/contributing/style-guide/#alerts). 이는
    [`MARKDOWN` linter][] 규칙으로 강제한다.
  - 코드 블록과 인라인 코드(`inline code example`
    같은 것)를 포함한 코드
  - 이 리포지터리 리소스의 **파일 또는 디렉터리** 이름
  - [해야 할 일](#do)에 나열한 것 외의 [front matter](https://gohugo.io/content-management/front-matter/) 필드. 특히
    `aliases`는 번역하지 않는다. 확실하지 않으면 메인테이너에게 묻는다.
  - [링크](#links). [제목 ID](#headings)도 포함한다 [^*]
  - `notranslate`(보통 CSS 클래스)로 표시한 Markdown 요소. 특히
    [제목](#headings)
- [이미지 안의 텍스트를 로컬라이즈](#images)하는 경우가 아니면 **이미지와 다른 에셋의
  사본**을 만들지 않는다
- 로컬라이즈한 페이지를 <strong>[초안](#drafts)</strong>으로 표시하지 않는다
- 다음을 새로 추가하거나 변경하지 않는다.
  - 원래 의도한 의미와 달라지는 **콘텐츠**
  - _서식_, _레이아웃_, _디자인_ 스타일(예: 타이포그래피, 대소문자, 간격)을
    포함한 표현 **스타일**.

[^*]: 예외가 가능한 경우는 [링크](#links)를 참고한다.

</div>

<a id="ai-tools"></a>

#### AI 도구 사용

번역에 생성형 AI 도구(ChatGPT, Gemini 등)를 사용한다면 OpenTelemetry [생성형 AI 기여 정책](https://github.com/open-telemetry/community/blob/main/policies/genai.md)과 Linux Foundation의 [생성형 AI 정책](https://www.linuxfoundation.org/legal/generative-ai)을 따라야 한다. 특히 다음을 지킨다.

- [풀 리퀘스트 템플릿](https://github.com/open-telemetry/opentelemetry.io/blob/main/.github/PULL_REQUEST_TEMPLATE.md)의 해당 항목에 체크해 AI를 사용했음을 **밝힌다**.
- AI가 생성한 번역은 모두 정확성을 **검토하고 검증한다**. 제출하는 콘텐츠의
  책임은 제출자에게 있다.
- 직접 검토하고 확인할 수 없는 AI 생성 번역(예: 능숙하지 않은 언어의
  제출물)은 **제출하지 않는다**. 이런 제출물은
  리뷰에 큰 병목을 만들며, 메인테이너의 여력을 지키기 위해
  PR이 닫힐 수 있다.

<a id="headings"></a>

### 제목 ID

로컬라이제이션 전반에서 제목 앵커 대상이 일치하도록, 제목을 번역할 때는 다음을 지킨다.

- 제목에 명시적 ID가 있으면 유지한다. [제목 ID 문법](https://github.com/yuin/goldmark/blob/master/README.md#headings)은
  제목 텍스트 뒤에 `{ #some-id }` 같은 형태로 쓴다.
- ID가 없으면 원래 영어 제목의 자동 생성 ID에 해당하는 제목 ID를 명시적으로
  선언한다.

<a id="links"></a>

### 링크

링크 참조는 번역하지 **않는다**. 외부 링크와, 웹사이트 페이지 및 [이미지와 다른 에셋](#images) 같은 섹션 로컬 리소스의 경로에 모두 해당한다.

유일한 예외는 로케일 전용 버전이 있는 외부 페이지(<https://en.wikipedia.org> 같은) 링크다. 대개 URL의 `en`을 해당 로케일의 언어 코드로 바꾸면 된다.

:::note
OTel 웹사이트 리포지터리에는 Hugo가 문서 페이지를 가리키는 절대 링크 경로를 변환할 때 쓰는 사용자 정의 render-link 훅이 있다. **`/docs/some-page` 형태의 링크는** 링크를 렌더링할 때 경로 앞에 페이지 언어 코드를 붙여 **로케일별 링크가 된다**. 예를 들어 앞의 예시 경로는 일본어 페이지에서 렌더링하면 `/ja/docs/some-page`가 된다.
:::

<a id="link-labels"></a>

### 링크 정의 레이블

로케일 작성자는 Markdown [링크 정의](https://spec.commonmark.org/0.31.2/#link-reference-definitions)의 [레이블](https://spec.commonmark.org/0.31.2/#link-label)을 번역할지 말지 선택할 수 있다. 영어 레이블을 유지하기로 했다면 이 섹션의 지침을 따른다.

예를 들어 다음 Markdown을 보자.

```markdown
[Hello], world! Welcome to the [OTel website][].

[hello]: https://code.org/helloworld
[OTel website]: https://opentelemetry.io
```

프랑스어로는 다음과 같이 번역한다.

```markdown
[Bonjour][hello], le monde! Bienvenue sur le [site OTel][OTel website].

[hello]: https://code.org/helloworld
[OTel website]: https://opentelemetry.io
```

<a id="images"></a>

### 이미지와 기타 에셋

- 파일 자체의 텍스트를 로컬라이즈하는 경우가 아니면 이미지, 동영상, 기타
  비콘텐츠 에셋 파일의 사본을 만들지 **않는다**.
  - Hugo는 사이트 로컬라이제이션 간에 공유되는 이미지 파일을 똑똑하게
    렌더링한다. 즉 Hugo는 이미지 파일을 _하나만_ 출력해
    로케일 간에 공유한다. 자세한 내용은 [Page bundles](https://gohugo.io/content-management/multilingual/#page-bundles)를 참고한다.
  - 이는 [`LOCALIZATION` guidelines](/docs/contributing/pr-checks/#localization-guidelines) 검사로 강제한다.

- [Mermaid](https://mermaid.js.org) 다이어그램의 텍스트는 번역**한다**.

<a id="drafts"></a>

### 초안 페이지

영어 페이지가 초안이더라도 로컬라이즈한 페이지를 초안(`draft: true`)으로 표시하지 **않는다**. 문서 페이지의 경우 해당 로케일에 번역이 없으면 사이트는 같은 경로에서 영어 페이지를 제공한다(영어 **폴백**). 로컬라이즈한 초안은 그 경로를 차지하지만 프로덕션 빌드에서는 빠지므로, 영어 페이지가 게시되고 나면 해당 로케일의 독자는 영어 페이지 대신 404를 보게 된다. 영어 페이지의 초안 여부와 관계없이 이 규칙을 적용하므로, 영어 페이지를 게시할 때 로컬라이즈한 초안이 남는 일은 없다. 영어 버전이 게시된 뒤에 페이지를 번역한다.

이는 [`WARNINGS in build log?`](/docs/contributing/pr-checks/#localized-drafts) 검사로 강제한다. 지적된 페이지를 고치는 방법은 다음과 같다. 영어 페이지가 게시되었으면 `draft: true`를 제거하고, 같은 변경에서 동기화하지 않는 한 해당 페이지를 [패치됨(patched)](#patched)으로 표시한다. 그렇지 않으면 영어 페이지가 게시될 때까지 로컬라이즈한 페이지를 제거한다.

<a id="includes"></a>

### Include 파일

`_includes` 디렉터리 아래의 페이지 조각은 다른 페이지 콘텐츠와 똑같이 번역**한다**.

### 숏코드

:::note
2025년 2월 현재, 공유 페이지 콘텐츠를 지원하는 수단을 숏코드에서 [include 파일](#includes)로 이전하는 중이다.
:::

기본 숏코드 일부에는 로컬라이즈해야 할 수 있는 영어 텍스트가 들어 있다. 특히 [layouts/_shortcodes/docs](https://github.com/open-telemetry/opentelemetry.io/tree/main/layouts/_shortcodes/docs)에 있는 것들이 그렇다.

숏코드의 로컬라이즈 버전을 만들어야 한다면 `layouts/_shortcodes/xx` 아래에 둔다. 여기서 `xx`는 로컬라이제이션의 언어 코드다. 그 아래에서는 원래 기본 숏코드와 같은 상대 경로를 사용한다.

<a id="track-changes"></a>

## 로컬라이즈 페이지의 드리프트 추적

로컬라이즈 페이지를 유지 관리할 때 가장 큰 어려움 중 하나는 해당 영어 페이지가 언제 갱신되었는지 파악하는 것이다. 이 섹션에서는 이를 처리하는 방법을 설명한다.

### `default_lang_commit` front matter 필드

`content/zh/<some-path>/page.md` 같은 로컬라이즈 페이지를 작성하면, 그 번역은 `content/en/<some-path>/page.md`에 있는 해당 영어 버전의 특정 [`main` 브랜치 커밋](https://github.com/open-telemetry/opentelemetry.io/commits/main/)을 기준으로 한다. 이 리포지터리의 모든 로컬라이즈 페이지는 다음과 같이 로컬라이즈 페이지의 front matter에 영어 페이지 커밋을 표시한다.

```markdown
---
title: Your localized page title
# ...
default_lang_commit: <most-recent-commit-hash-of-default-language-page>
---
```

위의 front matter는 `content/zh/<some-path>/page.md`에 있게 된다. 커밋 해시는 `main` 브랜치에 있는 `content/en/<some-path>/page.md`의 최신 커밋에 해당한다.

### 영어 페이지 변경 추적

영어 페이지가 갱신되면, 다음 명령을 실행해 갱신이 필요한 해당 로컬라이즈 페이지를 추적할 수 있다.

```console
$ npm run check:i18n
> Drifted file: content/zh/docs/platforms/kubernetes/_index.md
...
DRIFTED files: 361 out of 990
```

다음처럼 경로를 지정해 대상 페이지를 하나 이상의 로컬라이제이션으로 제한할 수 있다.

```sh
npm run check:i18n -- content/zh
```

### 변경 내용 보기

갱신이 필요한 로컬라이즈 페이지에 대해, `diff` 하위 명령에 로컬라이즈 페이지 경로를 지정하면 해당 영어 페이지의 diff를 볼 수 있다. 예를 들면 다음과 같다.

```console
$ npm run check:i18n -- diff content/zh/docs/platforms/kubernetes
# content/zh/docs/platforms/kubernetes/_index.md: drifted from 1ca30b4d
diff --git a/content/en/docs/platforms/kubernetes/_index.md b/content/en/docs/platforms/kubernetes/_index.md
index 3592df5d..c7980653 100644
--- a/content/en/docs/platforms/kubernetes/_index.md
+++ b/content/en/docs/platforms/kubernetes/_index.md
@@ -1,7 +1,7 @@
 ---
 title: OpenTelemetry with Kubernetes
 linkTitle: Kubernetes
-weight: 11
+weight: 350
 description: Using OpenTelemetry with Kubernetes
 ---
```

### 새 페이지에 `default_lang_commit` 추가

로컬라이제이션 페이지를 만들 때는 `main`의 적절한 커밋 해시와 함께 페이지 front matter에 `default_lang_commit`을 추가하는 것을 잊지 않는다.

페이지 번역이 `main`의 `<HASH>`에 있는 영어 페이지를 기준으로 한다면, 다음 명령을 실행해 커밋 `<HASH>`를 사용한 `default_lang_commit`을 페이지 파일의 front matter에 자동으로 추가한다. 페이지가 `HEAD`의 `main`과 동기화되어 있다면 인수로 `HEAD`를 지정할 수 있다. 예를 들면 다음과 같다.

```sh
npm run check:i18n -- commit 1ca30b4d --new content/ja
npm run check:i18n -- commit HEAD --new content/zh/docs/concepts
```

해시 키가 없는 로컬라이제이션 페이지 파일을 나열하려면 다음을 실행한다.

```sh
npm run check:i18n -- --new
```

<a id="updating-default_lang_commit-for-existing-pages"></a>

### 기존 페이지의 `default_lang_commit` 갱신

해당 영어 페이지의 변경에 맞춰 로컬라이즈 페이지를 갱신할 때는 `default_lang_commit` 커밋 해시도 함께 갱신해야 한다.

:::tip
로컬라이즈 페이지가 이제 `HEAD`의 `main`에 있는 영어 버전에 해당하면 `npm run check:i18n -- commit HEAD <PATH-TO-YOUR-PAGE>`를 실행한다. 한 번의 쓰기로 `default_lang_commit` 해시가 갱신되고 페이지의 [드리프트 상태](#drift-status)가 해제된다.
:::

드리프트된 로컬라이제이션 페이지를 모두 일괄 갱신했다면, `commit` 하위 명령 뒤에 커밋 해시나 `main@HEAD`를 뜻하는 'HEAD'를 붙여 이 파일들의 커밋 해시를 갱신할 수 있다.

```sh
npm run check:i18n -- commit <HASH> <PATH-TO-YOUR-UPDATED-FILES>
npm run check:i18n -- commit HEAD <PATH-TO-YOUR-UPDATED-FILES>
```

:::note[중요]
해시 지정자로 `HEAD`를 사용하면 스크립트는 **로컬 환경**의 `main` HEAD 해시를 사용한다. HEAD가 GitHub의 `main`에 대응하게 하려면 `main`을 fetch하고 pull했는지 확인한다.
:::

<a id="patched"></a>

### 로컬라이즈 페이지 패치

일부 수정은 영어 원본과 동기화하지 않고 로컬라이즈 페이지를 편집한다. 공유 숏코드가 바뀐 뒤 숏코드 호출을 고치는 것 같은 [빌드 수정](#keep-checks-green)이나, [초안](#drafts) 플래그 제거처럼 검사가 요구하는 수정이 여기에 해당한다. 이렇게 고친 로컬라이즈 페이지는 수정이 여러 로케일에 걸치는지와 관계없이 각각 **patched**로 표시한다.

- 수정에 꼭 필요한 편집만 하고, 페이지의 다른 부분은 바꾸지 않는다.
- 페이지의 `default_lang_commit` 줄에 `# patched` YAML 주석을 덧붙인다.

  ```yaml
  default_lang_commit: abc4567... # patched
  ```

이 표시는 이런 기계적인 수정에만 사용하며, [의미 변경](#semantic-changes)에는 절대 사용하지 않는다. 이 표시는 페이지의 로케일 팀에게 페이지가 동기화 없이 수정되었음을 알린다. 해시는 여전히 마지막 동기화 지점을 기록한다. 표시는 다음번에 페이지의 해시를 [갱신](#updating-default_lang_commit-for-existing-pages)할 때 제거된다.

<a id="drift-status"></a>

### 드리프트 상태

`drifted_from_default` front matter 필드는 로컬라이즈 페이지가 드리프트되었음을 표시한다. 해당 페이지에는 "outdated" 배너가 표시되고, 드리프트된 페이지의 오래된 링크 때문에 CI가 실패하지 않도록 링크 검사기가 건너뛴다. 링크 검사기는 이 필드를 기다리지 않는다. 마지막 트리 전체 상태 동기화 이후 변경된 영어 페이지의 로케일 사본도 [드리프트 대기(drift pending)](/site/build/link-checking/#configuration) 상태로 건너뛴다.

매일 실행되는 [Housekeeping 실행](/site/build/ci-workflows/#housekeeping)이 트리 전체에서 이 필드를 동기화한다. PR은 다른 변경이 없는 페이지의 상태는 갱신하지 않는다. PR이 **실제로** 변경하는 페이지는 `I18N check`가 강제하는 대로 정확한 드리프트 상태로 PR을 마쳐야 한다. 페이지를 영어 원본과 동기화하고 [고정 값을 갱신](#updating-default_lang_commit-for-existing-pages)하거나(한 번의 쓰기로 상태가 해제된다), `npm run fix:i18n:status -- <PATHS>`로 남은 드리프트를 기록한다. 고정 값은 `main`의 커밋만 가리킬 수 있으므로, 같은 PR에서 이루어진 영어 변경에 동기화한 페이지는 그 변경이 머지될 때까지 남은 드리프트를 기록한다.

### 스크립트 도움말

스크립트의 자세한 내용은 `npm run check:i18n -- -h`를 실행해 확인한다.

## 새 로컬라이제이션

OTel 웹사이트의 새 로컬라이제이션을 시작하고 싶은가? GitHub discussion이나 Slack `#otel-docs-localization` 채널 등을 통해 메인테이너에게 의사를 전한다. 이 섹션에서는 새 로컬라이제이션을 시작하는 단계를 설명한다.

:::note
기존 OpenTelemetry 프로젝트 기여자가 아니어도 새 로컬라이제이션을 시작할 수 있다. 다만 [멤버십 지침](https://github.com/open-telemetry/community/blob/main/guides/contributor/membership.md)에 정리된 정식 구성원 및 승인자 요건을 충족하기 전까지는 [OpenTelemetry GitHub 조직](https://github.com/open-telemetry/)의 구성원이나 해당 로컬라이제이션 승인자 그룹의 구성원으로 추가될 수 없다.

승인자 지위를 얻기 전에는 로컬라이제이션 PR에 "LGTM"(Looks Good To Me) 댓글을 달아 승인 의사를 표시할 수 있다. 이 초기 단계에서는 메인테이너가 그 리뷰를 이미 승인자인 것처럼 취급한다.
:::

<a id="team"></a>

### 1. 로컬라이제이션 팀 구성

로컬라이제이션을 만드는 일은 활발하고 서로 돕는 커뮤니티를 키우는 일이다. OpenTelemetry 웹사이트의 새 로컬라이제이션을 시작하려면 다음이 필요하다.

1. [CNCF Glossary](https://glossary.cncf.io/)의 [활동 중인 승인자](https://github.com/cncf/glossary/blob/main/CODEOWNERS)나 [Kubernetes 웹사이트](https://github.com/kubernetes/website) 승인자처럼 해당 언어에 익숙한
   **로컬라이제이션 멘토**.
2. 잠재 기여자 최소 두 명.

<a id="kickoff"></a>

### 2. 로컬라이제이션 시작: 이슈 생성

[로컬라이제이션 팀](#team)이 갖춰졌거나 모이는 중이면, 아래 작업 목록을 담은 이슈를 만든다.

1. 추가하려는 언어의 공식 [ISO 639-1 코드](https://en.wikipedia.org/wiki/ISO_639-1)를 찾는다.
   이 섹션의 나머지에서는 이 언어 코드를 `LANG_ID`로
   부른다. 어떤 태그를 쓸지, 특히 하위 지역 선택이 확실하지 않으면
   메인테이너에게 묻는다.

2. [멘토와 잠재 기여자](#team)의 GitHub 핸들을
   확인한다.

3. 첫 댓글에 다음 작업 목록을 담아 [새 이슈](https://github.com/open-telemetry/opentelemetry.io/issues/new)를
   만든다.

   ```markdown
   - [ ] Language info:
     - ISO 639-1 language code: `LANG_ID`
     - Language name: ADD_NAME_HERE
   - [ ] Locale team info:
     - [ ] Locale mentor: @GITHUB_HANDLE1, @GITHUB_HANDLE2, ...
     - [ ] Contributors: @GITHUB_HANDLE1, @GITHUB_HANDLE2, ...
   - [ ] Read through [Localization][] and all other pages in the Contributing
         section
   - [ ] Localize site homepage (only) to YOUR_LANGUAGE_NAME and submit a PR.
         For details, see [Localize the homepage][].
   - [ ] OTel maintainers, per the [new-locale setup guide][]:
     - [ ] Update Hugo config for `LANG_ID`
     - [ ] Configure cSpell and other tooling support
     - [ ] Create an issue label for `lang:LANG_ID`
     - [ ] Add the locale to `data/locale-teams.yaml` and run
           `npm run fix:codeowners`
     - [ ] Create the org-level teams for `LANG_ID` approvers and maintainers,
           grant the approvers team write access, and verify ([GitHub org-level
           setup][])
   - [ ] Create an issue to track the localization of the **glossary**. Add the
         issue number here. For details, see [Localize the glossary][].

   [GitHub org-level setup]:
     https://opentelemetry.io/site/build/localization/#gh-org
   [Localization]: https://opentelemetry.io/docs/contributing/localization/
   [Localize the glossary]:
     https://opentelemetry.io/docs/contributing/localization/#glossary
   [Localize the homepage]:
     https://opentelemetry.io/docs/contributing/localization/#homepage
   [new-locale setup guide]: https://opentelemetry.io/site/build/localization/
   ```

<a id="homepage"></a>

### 3. 홈페이지 로컬라이즈

웹사이트 [홈페이지](https://github.com/open-telemetry/opentelemetry.io/blob/main/content/en/_index.md) 번역만 담고 _다른 것은 넣지 않은_ 상태로 `content/LANG_ID/_index.md` 파일에 작성해 [풀 리퀘스트를 제출](/docs/contributing/pull-requests/)한다. 메인테이너는 로컬라이제이션 프로젝트를 시작하는 데 필요한 추가 변경을 PR에 더하므로, PR을 편집할 권한을 메인테이너에게 주어야 한다.

첫 PR이 머지되면 메인테이너가 이슈 레이블과 조직 수준 팀을 설정한다.

<a id="glossary"></a>

### 4. 용어집 로컬라이즈

두 번째로 로컬라이즈할 페이지는 [용어집](/docs/concepts/glossary/)이다. 옵저버빌리티, 특히 OpenTelemetry에서 쓰는 핵심 용어를 정의하므로 로컬라이즈 독자에게 **매우 중요한** 페이지다. 해당 언어에 그런 용어가 없다면 특히 중요하다.

참고 자료로 Ali Dowair가 Write the Docs 2024에서 한 발표의 [동영상](https://youtu.be/HY3LZOQqdig)을 볼 수 있다. 제목은 [The art of translation: How to localize technical content](https://www.writethedocs.org/conf/atlantic/2024/speakers/#speaker-ali-dowair-what-s-in-a-word-lessons-from-localizing-kubernetes-documentation-to-arabic-ali-dowair)다.

<a id="rest"></a>

### 5. 나머지 사이트 페이지를 조금씩 로컬라이즈

용어가 정해졌으면 이제 나머지 사이트 페이지를 로컬라이즈할 수 있다.

:::note[작은 PR 제출 <a id="small-prs"></a>]
로컬라이제이션 팀은 작업을 **조금씩** 제출해야 한다. 즉 [PR](/docs/contributing/pull-requests/)을 작게 유지하고, 가급적 작은 파일 하나 또는 몇 개로 제한한다. 작은 PR은 리뷰하기 쉬워 대개 더 빨리 머지된다.
:::

### OTel 메인테이너 체크리스트

#### Hugo

`LANG_ID`에 맞게 Hugo 구성을 갱신한다. 다음 위치에 `LANG_ID`의 적절한 항목을 추가한다.

- `config/_default/hugo.yaml`의 `languages`
- `config/_default/module-template.yaml`을 통한 `module.mounts`. 최소한
  `content`에 대한 `source`-`target` 항목 하나를 추가한다. `en` 폴백 페이지
  항목은 로케일에 콘텐츠가 충분해진 뒤에만 추가를 검토한다.

#### 맞춤법

NPM 패키지 [@cspell/dict-LANG_ID](https://www.npmjs.com/search?q=%40cspell%2Fdict)로 제공되는 [cSpell 사전](https://github.com/streetsidesoftware/cspell-dicts)을 찾는다. 해당 방언이나 지역의 사전이 없으면 가장 가까운 지역을 선택한다.

- **사전이 있는 경우**:
  - NPM 패키지를 개발 의존성으로 추가한다. 예:
    `npm install --save-dev @cspell/dict-bn`.
  - [`.cspell.yml`][]의 `import:` 아래에 패키지의 `cspell-ext.json`을 추가하고,
    `dictionaries:` 아래에 사전 ID(예: `bn`, `es-es`, `pl_pl`)를
    추가한다.
- 해당 언어의 **사전이 없는 경우**, `import`를 추가하지 않는다. cSpell이 해당
  로케일의 Markdown을 영어로 맞춤법 검사하지 않도록 [`.cspell.yml`][]의
  `ignorePaths` 목록에 `content/LANG_ID`를 추가한다.

#### 단어 목록

**맞춤법**에 추가할 자연어 사전이 없더라도, 새 로케일마다 `.cspell/LANG_ID-words.txt`를 만든다(처음에는 비워 둔다).

- [`.cspell.yml`][]에 파일을 등록하고 활성화한다.
  - `dictionaryDefinitions` 아래에 `name`(예: `LANG_ID-words`)과 `path`(예:
    `.cspell/LANG_ID-words.txt`)가 있는 항목을 추가한다.
  - `dictionaries` 아래에 위 단계와 같은 `name` 값을 추가한다(파일 경로가
    아니다).

#### 팀과 코드 소유자

새 로케일을 [`data/locale-teams.yaml`][]에 추가하고 `npm run fix:codeowners`를 실행해 CODEOWNERS의 로케일 섹션을 다시 생성한다. 이 변경은 해당 로케일의 첫 PR에 포함한다. CI는 레지스트리가 `content/` 아래의 로케일 디렉터리와 일치할 것을 요구한다. 새 로케일은 보통 [담당자 없음](#locale-teams) 상태로 시작하므로, 로케일이 [졸업](#locale-teams)할 때까지 CODEOWNERS의 해당 줄에는 `docs-approvers` 폴백이 붙는다.

#### 그 밖의 도구 지원

- Prettier 지원: Prettier가 `LANG_ID`를 제대로 지원하지 않으면
  `.prettierignore`에 무시 규칙을 추가한다

## 승인자 및 메인테이너 지침

<a id="locale-teams"></a>

### 로케일 팀, 코드 소유자, 인력 배치

각 로케일에는 `docs-LANG_ID-approvers`와 `docs-LANG_ID-maintainers` GitHub 팀이 있으며, 메인테이너는 승인자이기도 하다. 승인자 팀은 해당 로케일 경로의 [코드 소유자](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)이므로, 로케일 승인자의 리뷰가 로케일 전용 PR의 필수 코드 소유자 리뷰를 충족한다. 로케일 메인테이너는 이런 PR을 [자동 머지](#auto-merge)할 수도 있다.

로케일 팀의 예정 구성원은 [`data/locale-teams.yaml`][] 레지스트리에 기록하며, 이 레지스트리가 리포지터리 [CODEOWNERS](https://github.com/open-telemetry/opentelemetry.io/blob/main/.github/CODEOWNERS) 파일의 로케일 섹션도 결정한다. 구성원 변경은 감사 추적이 남도록 레지스트리에 대한 PR로 제안하고, 조직 관리자가 실제 팀에 적용한다. 생성기와 생성기에 반영된 규칙은 [locale-codeowners README](https://github.com/open-telemetry/opentelemetry.io/tree/main/scripts/gh/locale-codeowners)를 참고한다.

메인테이너가 없는 로케일은 **담당자 없음(unstaffed)** 상태다. CODEOWNERS의 해당 줄에는 폴백 소유자로 `@open-telemetry/docs-approvers`가 표시되므로, 문서 승인자가 해당 로케일의 PR을 리뷰해 진행되게 할 수 있다. [자동 머지](#auto-merge)에는 로케일 메인테이너가 필요하므로, 이런 PR은 문서 메인테이너가 수동으로 머지한다.

담당자 없는 로케일에 메인테이너가 생기면, 이를 기록하고 CODEOWNERS의 로케일 섹션을 다시 생성하는(`npm run fix:codeowners`) 레지스트리 PR을 제출한다. 그러면 해당 로케일 줄에서 `docs-approvers` 폴백이 사라지고, 그때부터 로케일 팀이 자체 PR의 관문이 된다. 즉 로케일이 **졸업**한 것이다. 예시는 [zh 졸업 PR](https://github.com/open-telemetry/opentelemetry.io/pull/11516)을 참고한다. 나중에 로케일 팀이 활동을 멈추면 레지스트리를 반대로 변경해 폴백을 복원한다.

<a id="auto-merge"></a>

### 로케일 전용 PR의 자동 머지 활성화

로케일 메인테이너 팀의 구성원은 로케일 전용 PR에 `/auto-merge`(또는 `/auto-merge:enable`, 끄려면 `/auto-merge:disable`) 댓글을 달아 [GitHub 자동 머지](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/automatically-merging-a-pull-request)를 활성화할 수 있다. 지시문은 앞에 텍스트나 공백 없이 단독 줄에 써야 하며, 댓글의 비어 있지 않은 첫 줄이나 마지막 줄이어야 한다. 최대 한 번만 쓸 수 있다. 예를 들면 다음과 같이 쓴다.

```text
LGTM
/auto-merge
```

이렇게 하면 자리 잡은 로컬라이제이션 팀이 문서 메인테이너를 기다리지 않고 자체 PR을 반영할 수 있다. 머지는 여전히 GitHub, 브랜치 보호, CODEOWNERS 규칙의 관문을 거친다. 필요한 리뷰가 모두 완료되고 검사를 통과해야 PR이 머지된다.

자동 머지 댓글은 변경된 모든 파일이 본인이 유지 관리하는 로케일 소유일 때만 적용되므로, 공유 콘텐츠나 영어 콘텐츠를 바꾸는 데는 사용할 수 없다. 자격 규칙과 명령의 자세한 내용은 [헬퍼 README](https://github.com/open-telemetry/opentelemetry.io/tree/main/scripts/gh/locale-auto-merge)를 참고한다.

<a id="prs-should-not-span-locales"></a>

### PR은 여러 로케일에 걸치지 않아야 함

일반적으로 PR은 여러 로케일에 걸치지 않아야 한다. 즉 최대 한 로케일의 페이지만 변경해야 한다. 예외는 이 섹션에서 설명하는 경우뿐이다.

<a id="semantic-changes"></a>

#### 의미 변경

승인자는 문서 페이지에 **의미** 변경을 가하는 [PR](/docs/contributing/pull-requests/)이 여러 로케일에 걸치지 않도록 해야 한다. 의미 변경이란 페이지 콘텐츠의 _의미_, 곧 독자가 이해하고 실행하는 내용에 영향을 주는 변경이다. 코드 블록, 명령, 구성 샘플도 콘텐츠의 일부다. [번역](#do-not)하지는 않지만 이를 편집하는 것 역시 의미 변경이다. 문서 [로컬라이제이션 절차](/docs/contributing/localization/)에 따라 로케일 승인자가 때가 되면 영어 변경 사항을 검토해, 해당 로케일에 적합한지와 어떻게 반영하는 것이 가장 좋은지 판단한다. 변경이 필요하면 로케일 승인자가 자체 로케일 PR로 반영한다.

:::note[콘텐츠 중립적 유지 관리]
로케일 범위 규칙은 페이지 **콘텐츠**에 적용된다. 메인테이너는 여러 로케일에 걸칠 수밖에 없는 콘텐츠 중립적 변경을 제출하기도 한다. 사이트 전체의 도구, 구성, front matter, 마크업 갱신과 [드리프트 상태](#drift-status) 관리(자동 PR과 상태만 바꾸는 수동 편집 모두)가 여기에 해당한다. 이런 변경은 로컬라이즈 페이지의 의미를 바꾸지 않는다.
:::

<a id="keep-checks-green"></a>

#### 빌드 유지

로컬라이즈 페이지 **콘텐츠**를 변경하는 PR은 사이트 빌드를 정상으로 유지하기 위해 꼭 필요한 경우에만 여러 로케일에 걸칠 수 있다. 이런 **빌드 수정**은 예를 들어 공유 숏코드, include 파일, 데이터 소스가 바뀐 뒤 로컬라이즈 페이지에서 사이트 빌드가 깨지는 것을 고친다. 페이지의 [드리프트 상태](#drift-status)는 링크 검사만 면제할 뿐 Hugo 빌드는 면제하지 않는다. 수정한 로컬라이즈 페이지는 모두 [패치됨](#patched)으로 표시한다.

로컬라이즈 페이지의 링크 검사 실패는 이런 경우에 해당하지 **않는다**. 해결 방법은 [링크 수정과 리소스 갱신](#link-fixes-and-resource-updates)을 참고한다.

드리프트 상태 관리에도 같은 최소 수정 규칙을 적용한다. 실패한 검사가 `drifted_from_default` 갱신을 요구하면 검사가 보고한 페이지만 갱신한다. 나머지는 매일 실행되는 [Housekeeping 실행](/site/build/ci-workflows/#housekeeping)이 처리한다. 상태만 바꾸는 편집은 [콘텐츠 중립적 유지 관리](#semantic-changes)다.

로컬라이즈 페이지 콘텐츠의 그 밖의 모든 변경은 해당 로케일의 **의미** 변경으로 취급한다. 새 용어집 항목 추가처럼 드리프트된 페이지에 특정 콘텐츠를 추가하는 경우도 포함한다.

<a id="link-fixes-and-resource-updates"></a>

#### 링크 수정과 리소스 갱신

영어 문서를 변경하면 영어 외 로케일에서 링크 검사가 실패할 수 있다. 문서 페이지나 그 안의 섹션을 옮기거나 삭제할 때 이런 일이 생기며, 이동한 외부 리소스의 링크도 비슷하게 실패할 수 있다. 이런 실패는 영어 페이지에서만 고친다. **링크를 고치려고 로컬라이즈 페이지 콘텐츠를 편집해서는 절대 안 된다**. [드리프트 추적](#track-changes)이 오래된 로컬라이즈 사본을 해당 로케일 팀에 알려 주며, 링크 수정을 포함한 정합 작업은 각 팀에 맡긴다.

먼저 실패하는 링크를 고쳐 영어 쪽에서 영향을 차단한다. 대상의 상황에 따라 추가로 완화할 방법이 있다.

- **페이지를 옮긴 경우**: 옮긴 영어 페이지가 이전 경로의
  [별칭(alias)](https://gohugo.io/content-management/urls/#aliases)을 선언하도록 한다. 별칭은 이전에 게시된 페이지 링크가
  계속 동작하게 하지만, 사이트 방문자에게만 해당한다. 별칭은 서버 측
  리디렉션으로 게시되며, 링크 검사기는 빌드된 사이트의 정식 페이지 경로를
  기준으로 링크를 확인한다. 따라서 이전 경로를 가리키는 링크는 영어 페이지에서
  여전히 고쳐야 한다.
- **섹션을 페이지 안에서 옮긴 경우**: 섹션 링크가 계속 동작하도록
  [제목 ID](#headings)를 유지한다. 이 경우 별칭은 도움이 되지 않는다. 별칭은
  프래그먼트가 아니라 페이지 경로를 리디렉션한다.

그 밖의 상황, 즉 섹션을 다른 페이지로 옮겼거나, 외부 리소스가 이동했거나, 대상이 삭제된 경우에는 이런 완화책이 없다. 영어 링크를 고치는 것이 영어 쪽에서 할 수 있는 전부다. 대상이 삭제되었다면 링크가 있는 각 페이지에서 대체 대상을 고르거나 참조를 제거한다.

그런 다음 로컬라이즈 페이지는 드리프트 처리에 맡긴다. 영어 페이지를 고치면 로컬라이즈 사본이 [드리프트](#drift-status)되고, 링크 검사기는 드리프트된 사본을 건너뛴다. 로컬라이즈 페이지가 여전히 링크 검사에 실패하면 드리프트 상태를 직접 갱신한다.

```sh
npm run fix:i18n:status -- PATHS_TO_FAILING_LOCALIZED_PAGES
```

드물게 실패하는 링크가 로컬라이즈 페이지에만 있다면, 이를 보고하고 해당 로케일 팀과 수정을 조율한다.

마지막으로 `npm run check:links`를 다시 실행해 링크 실패가 남아 있지 않은지 확인한다.
