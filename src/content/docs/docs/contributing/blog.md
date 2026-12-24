---
title: 블로그
description: 블로그 글을 제출하는 방법을 알아본다.
---

[OpenTelemetry 블로그](/blog/)는 릴리스, 마일스톤, Special Interest Group(SIG) 소식 같은 프로젝트 및 조직 공지를 최종 사용자와 개발자를 포함한 OpenTelemetry 커뮤니티에 전달한다. 블로그 글은 [OpenTelemetry GitHub 조직의 구성원](https://github.com/open-telemetry/community/blob/main/community-membership.md)이 제출해야 한다. 전체 요건은 아래를 읽는다.

<a id="documentation-or-blog-post"></a>

## 문서인가 블로그 글인가?

블로그 글을 쓰기 전에 그 내용이 문서에 추가하기에도 좋은지 따져 본다. 답이 "그렇다"면 내용을 담은 새 이슈나 풀 리퀘스트(PR)를 만들어 문서에 추가한다.

OpenTelemetry 웹사이트의 메인테이너와 승인자는 프로젝트 문서 개선에 집중하므로, 블로그 글은 리뷰 우선순위가 낮다는 점에 유의한다.

## 소셜 미디어 콘텐츠 요청

블로그 대신 OpenTelemetry의 소셜 미디어 채널에 게시를 요청하려면 [소셜 미디어 요청을 제출](https://github.com/open-telemetry/community/issues/new?template=social-media-request.yml)한다.

<a id="announcing"></a>

## 블로그 글 알리기

블로그 글이 게시되면 [opentelemetry-announcements](https://github.com/open-telemetry/opentelemetry-announcements)에 풀 리퀘스트가 자동으로 열려, 메인테이너가 OpenTelemetry의 소셜 미디어 채널과 메일링 리스트에 알릴 수 있다. 알림 내용은 "New on the OpenTelemetry blog: _title_"에 짧은 문구와 글 링크를 덧붙인 것이다.

기본적으로 짧은 문구는 글 제목이다. 더 나은 문구를 쓰려면 front matter에 `announcement` 키를 추가한다.

```yaml
announcement:
  Cardinality limits keep your metrics pipeline healthy. Learn how to set them
  up.
```

Bluesky는 300자를 허용하고 링크가 그중 약 34자를 차지하므로 약 260자 이내로 쓴다. 알림을 건너뛰려면 `announcement: false`를 사용한다. 문구는 머지하기 전까지 알림 풀 리퀘스트에서 수정할 수 있다.

## 블로그 글을 제출하기 전에

블로그 글은 상업적 성격이 아니어야 하며, OpenTelemetry 커뮤니티에 폭넓게 적용되는 독창적인 콘텐츠여야 한다. 블로그 글은 [소셜 미디어 가이드](https://github.com/open-telemetry/community/blob/main/social-media-guide.md)에 정리된 정책을 따라야 한다.

### GitHub 리포지터리 링크

불안정한 GitHub `blob`/`tree` 링크를 막기 위해 블로그 글은 [markdownlint로 검사](/docs/contributing/pr-checks/#markdown-linter)(`gh-url-hash`)한다.

검사에서 문제가 보고되면 다음과 같이 한다.

- 기본 브랜치 참조(예: `main`/`master`)를 태그/릴리스나 커밋
  해시로 바꾼다.
- 40자 전체 커밋 해시를 사용한다(짧은 해시는 지적된다).
- `npm run fix:markdown`을 실행해 자동으로 고칠 수 있는 것을 고친 뒤, 남은
  보고된 링크는 직접 수정한다.

<a id="who-can-submit"></a>

### 제출 자격

제출하는 작성자는 [OpenTelemetry GitHub 조직의 구성원](https://github.com/open-telemetry/community/blob/main/community-membership.md)**이어야 한다**. 공동 작성자는 구성원이 아니어도 된다.

<a id="what-we-publish"></a>

### 게시하는 글

블로그는 다음과 같은 프로젝트 및 조직 공지 글을 크게 선호한다.

- 릴리스와 그 밖의 프로젝트 마일스톤
- 새로운 OpenTelemetry 기능
- SIG 결성, 진행 상황, 그 밖의 소식
- [기여자 모집](#call-for-contributors)

튜토리얼, 연습, 사용법 콘텐츠는 보통 [문서](#documentation-or-blog-post)에 두는 것이 맞다. 사용자와 사용자가 쓰는 도구가 그곳에서 가장 잘 찾을 수 있기 때문이다. OpenTelemetry 커뮤니티에 폭넓게 적용되는 다른 글도 받을 수 있지만 우선순위는 낮다.

적합하지 않은 콘텐츠는 다음과 같다.

- 벤더 제품 홍보

이 요건을 충족한다면 먼저 다음 내용을 담아 **반드시** [이슈를 등록](https://github.com/open-telemetry/opentelemetry.io/issues/new?template=BLOG_POST.yml)해야 한다.

- 블로그 글 제목
- 블로그 글의 짧은 설명과 개요
- 해당하는 경우 블로그 글에서 사용하는 기술 목록. 모두 오픈
  소스여야 하며, CNCF가 아닌 프로젝트보다 CNCF 프로젝트를 우선한다
  (예: 트레이스 시각화에는 Jaeger, 메트릭 시각화에는 Prometheus를
  사용)
- 블로그 글을 후원할 의향이 있는 [SIG](https://github.com/open-telemetry/community/)의
  이름. **SIG 후원자는 필수다.**
- 해당 SIG의 후원자(메인테이너 또는 승인자) 이름. Comms SIG가 글을
  리뷰하기 전에 이 후원자가 1차 리뷰를 한다. 후원자는 **반드시**
  작성자와 다른 회사 소속이어야 한다.

**풀 리퀘스트를 제출하기 전에 반드시 이슈를 열어야 한다.** 승인된 이슈 없이 올린 블로그 글 풀 리퀘스트는 추가 리뷰 없이 닫힐 수 있다.

SIG Communication의 메인테이너가 블로그 글이 승인 요건을 모두 충족하는지 확인한다. Comms SIG가 글을 살펴보기 전에 SIG 후원자가 리뷰를 마쳐야 한다. 후원자를 찾는 것은 블로그 글 작성자의 책임이다.

이슈에 필요한 내용이 모두 있으면 메인테이너가 확인한 뒤 블로그 글을 제출해도 된다고 알려준다.

<a id="call-for-contributors"></a>

### 기여자 모집

새 프로젝트나 SIG 생성을 제안하거나 OpenTelemetry 프로젝트에 기증을 제안하는 경우, 제안이 성공하려면 추가 기여자가 필요하다. 이를 위해 "기여자 모집(Call for Contributors, CfC)" 블로그 글을 제안할 수 있다.

이 경우 [새 프로젝트](https://github.com/open-telemetry/community/blob/main/project-management.md)와 [기증](https://github.com/open-telemetry/community/blob/main/guides/contributor/donations.md) 절차를 따라야 한다.

## 블로그 글 제출

블로그 글은 이 리포지터리를 포크해 로컬에서 작성하거나 GitHub UI를 사용해 제출할 수 있다. 두 경우 모두 [블로그 글 템플릿](https://github.com/open-telemetry/opentelemetry.io/tree/main/archetypes/blog.md)의 안내를 따른다.

### 포크 후 로컬에서 작성

로컬 포크를 설정하고 나면 템플릿으로 블로그 글을 만들 수 있다. 다음 단계에 따라 템플릿에서 글을 만든다.

1. 리포지터리 루트에서 다음 명령을 실행한다.

   ```sh
   npm exec --no -- hugo new content/en/blog/$(date +%Y)/short-name-for-post.md
   ```

   글에 이미지나 그 밖의 에셋이 있으면 다음 명령을 실행한다.

   ```sh
   npm exec --no -- hugo new content/en/blog/$(date +%Y)/short-name-for-post/index.md
   ```

2. 앞 명령에서 지정한 경로의 Markdown 파일을 편집한다. 이 파일은
   [archetypes](https://github.com/open-telemetry/opentelemetry.io/tree/main/archetypes/) 아래의
   blog-post 스타터로 초기화되어 있다.

3. 이미지나 다른 파일 같은 에셋을 만든 폴더에 넣는다.

4. 글이 준비되면 풀 리퀘스트로 제출한다.

### GitHub UI 사용

로컬 포크를 만들고 싶지 않으면 GitHub UI로 새 글을 만들 수 있다. 다음 단계에 따라 UI에서 글을 추가한다.

1.  [블로그 글 템플릿](https://github.com/open-telemetry/opentelemetry.io/tree/main/archetypes/blog.md)으로
    이동해 메뉴 오른쪽 위의 **Copy raw content**를 클릭한다.

1.  [Create a new file](https://github.com/open-telemetry/opentelemetry.io/new/main)을
    선택한다.

1.  첫 번째 단계에서 복사한 템플릿 내용을 붙여넣는다.

1.  파일 이름을 정한다. 예를 들면 다음과 같다(`YYYY`는 올해 연도).

    `content/en/blog/YYYY/short-name-for-your-blog-post/index.md`.

1.  GitHub에서 Markdown 파일을 편집한다.

1.  글이 준비되면 **Propose changes**를 선택하고 안내를
    따른다.

## 게시 일정

OpenTelemetry 블로그는 엄격한 게시 일정을 따르지 않는다. 즉 다음과 같다.

- 블로그 글은 필요한 승인을 모두 받으면 게시된다.
- 필요하면 게시를 연기할 수 있지만, 메인테이너는 특정 날짜나 그 이전에
  게시하겠다고 보장할 수 없다.
- 일부 블로그 글(주요 발표)은 우선순위가 높아 내 블로그 글보다 먼저 게시될
  수 있다.

## 블로그 콘텐츠 교차 게시

OpenTelemetry 블로그 글을 다른 플랫폼에 공유해도 좋다. 다만 다음을 염두에 둔다.

- 어느 버전을 대표(canonical) 글로 할지 정한다(보통 원본 OpenTelemetry
  블로그 글).
- 다른 버전의 글은 다음을 지켜야 한다.
  - 원문이 OpenTelemetry 블로그에 게시되었음을 분명히 밝힌다.
  - 페이지 위나 아래에 원문으로 돌아가는 링크를 넣는다.
  - 플랫폼이 지원하면 OpenTelemetry 블로그 글을 가리키는 canonical URL 태그를
    설정한다.

이렇게 하면 출처를 제대로 밝히고 SEO 모범 사례를 따르며 콘텐츠 중복을 피할 수 있다.

<a id="old-blogs-are-not-updated"></a>

## 오래된 블로그는 갱신하지 않음

블로그 글은 역사적 기록으로 간주하며, 1년 정도가 지나면 갱신하지 않는다(사이트 빌드를 위해 꼭 필요한 변경은 제외). 오래된 블로그 글 상단에는 내용이 오래되었을 수 있고 일부 링크가 유효하지 않을 수 있다고 알리는 배너가 있다.

오래된 글은 [린트도 링크 검사도 하지 않는다](/docs/contributing/pr-checks/#checks)는 점에도 유의한다.
