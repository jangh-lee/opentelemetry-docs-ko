---
title: 승인자와 메인테이너를 위한 SIG 운영 관행
description: 승인자와 메인테이너가 이슈와 기여를 관리하는 방법을 알아본다.
sidebar:
  label: SIG 운영 관행
---

이 페이지에는 승인자와 메인테이너가 사용하는 지침과 일반적인 관행을 담았다.

## 온보딩

기여자가 문서에 대해 더 큰 책임을 지는 역할(승인자, 메인테이너)을 맡겠다고 나서면, 기존 승인자와 메인테이너가 온보딩한다.

- `docs-approvers`(또는 `docs-maintainers`) 그룹에 추가된다.
- `#otel-comms`, `#otel-maintainers`, 팀 내부 비공개 Slack 채널에
  추가된다.
- [SIG Comms 회의](https://groups.google.com/a/opentelemetry.io/g/calendar-comms)와
  [메인테이너 회의](https://groups.google.com/a/opentelemetry.io/g/calendar-maintainer-meeting)의
  캘린더 초대에 등록하도록
  요청받는다.
- SIG Comms의 현재 회의 시간이 본인에게 맞는지 확인하고, 맞지 않으면 기존
  승인자 및 메인테이너와 협력해 모두에게 맞는 시간을 찾도록
  요청받는다.
- 기여자를 위한 다음 리소스를 검토하도록 요청받는다.
  - [커뮤니티 리소스](https://github.com/open-telemetry/community/), 특히
    [커뮤니티 멤버십](https://github.com/open-telemetry/community/blob/main/community-membership.md)
    문서와
    [소셜 미디어 가이드](https://github.com/open-telemetry/community/blob/main/social-media-guide.md).
  - [기여 지침](/docs/contributing/). 이 과정에서 해당 문서들을 검토하고
    이슈나 풀 리퀘스트를 통해 개선 피드백을
    제공한다.

그 밖에 검토하면 좋은 리소스는 다음과 같다.

- [Hugo 문서](https://gohugo.io/documentation/)
- [Docsy 문서](https://www.docsy.dev/docs/)
- Linux Foundation의 브랜딩과
  [상표 사용 지침](https://www.linuxfoundation.org/legal/trademark-usage)을 포함한
  [마케팅 지침](/community/marketing-guidelines/).
  레지스트리, 통합, 벤더, 도입 사례, 배포판 항목을 리뷰할 때 특히
  유용하다.

## 협업

- 승인자와 메인테이너는 근무 일정과 상황이 저마다 다르다. 그래서 모든
  소통은 비동기라고 가정하며, 평소 일정 밖에 답해야 한다고
  느낄 필요는 없다.
- 승인자나 메인테이너가 긴 기간(며칠 또는 일주일 이상) 기여할 수 없거나 그
  기간에 자리를 비우게 되면,
  [#otel-comms](https://cloud-native.slack.com/archives/C02UN96HZH6) 채널로 알리고
  GitHub 상태를 갱신해야 한다.
- 승인자와 메인테이너는
  [OTel 행동 강령](https://github.com/open-telemetry/community/?tab=coc-ov-file#opentelemetry-community-code-of-conduct)과
  [커뮤니티 가치](/community/mission/#community-values)를 지킨다. 기여자에게
  친절하고 도움이 되게 대한다. 갈등, 오해, 그 밖에
  승인자/메인테이너가 불편함을 느끼는 상황이 생기면 대화, 이슈, PR에서
  물러나 다른 승인자/메인테이너에게 대신 맡아 달라고 요청할 수 있다.

## 분류(Triage)

### 이슈

- 들어오는 이슈는 `@open-telemetry/docs-triagers` 팀이 분류한다.
- 첫 단계로 분류 담당자가 이슈 제목과 설명을 읽고 다음 레이블을
  적용한다.
  - 필수: 이슈의 (공동) 소유권을 정하는 `sig:*`, `lang:*` 또는 문서 팀
    레이블:
    - 이슈가 SIG가 공동 소유하는 콘텐츠나 질문과 관련되면 `sig:*`
      레이블(예: 컬렉터에 관한 질문에는 `sig:collector`
      레이블을 붙인다).
    - 이슈가 특정 로컬라이제이션과 관련된 콘텐츠나 질문이면 `lang:*`
      레이블.
    - 이슈가 문서 팀(SIG Comms)만 소유하는 콘텐츠나 질문과 관련되면 문서 팀
      레이블(`docs`, `blog`, `docs:*`):
      - `docs`
      - `blog`
      - `docs:admin`
      - `docs:accessibility`
      - `docs:analytics-and-seo`
      - `docs:IA`
      - `docs:cleanup/refactoring`
      - `docs:upstream`, `docs:upstream/docsy`
      - `docs:javascript`
      - `docs:mobile`
      - `docs:registry`
      - `docs:ux`
  - 필수: `triage:*` 레이블:
    - `triage:accepted`, `triage:accepted:needs-pr`
    - `triage:deciding`, `triage:deciding:blocked`, `triage:deciding:needs-info`
    - `triage:rejected`, `triage:rejected:duplicate`, `triage:rejected:invalid`,
      `triage:rejected:wontfix`
  - 필수: 이슈의 "type"을 다음과 같이 설정한다.
    - 버그는 이슈 유형 `Bug`
    - 기능 요청은 이슈 유형 `Feature`
    - 그 밖의 실행 가능한 작업은 이슈 유형 `Task`
    - 질문은 `type:question` 레이블
    - 교정은 `type:copyedit` 레이블
    - 페이지 피드백은 `type:feedback` 레이블
    - 처리할 수 없는 열린 결말의 대화로 보이면 이슈를 "discussions"로
      옮긴다
  - 선택: 해당하면 추정 레이블:
    - `e0-minutes`
    - ...
    - `e4-months`
  - 선택(메인테이너만 설정): 우선순위 레이블:
    - `p0-critical`
    - `p1-high`
    - `p2-medium`
    - `p3-low`
  - 선택: 다음 특수 태그 중 해당하는 것:
    - `good first issue`
    - `help wanted`
    - `contribfest`
    - `maintainers only`
    - `blocked`
    - `forever`
    - `stale`
    - `parked`(아래 참고)
- 이슈 양식이 이 레이블과 유형 중 일부(`docs`, `blog`,
  `type:feedback`, `Bug`, `Feature`)를 미리 적용한다. 이를 확인하고, 양식이
  적용하지 못한 것(외부 작성자의 이슈에는 레이블이 빠질 수 있다)을 추가하거나
  교체한다.
- 자동화는 이슈가 14일 동안 활동이 없으면 재분류를 위해 `triage:deciding`
  상태의 이슈에 `triage:followup`을 표시한다. `triage:followup` 레이블은 7일
  이내에 제거해야 한다. 참여자를 호출하고 레이블을 제거하면
  충분한 활동이다.
- 이슈는 요청이 이행된 경우에만 *completed*로, 다른 이슈와 중복되면
  *duplicate*로 닫는다. 그 밖에는 다음 레이블 중 하나를 붙여 *not
  planned*로 닫는다.
  - `parked`: 지금은 이슈를 더 진행할 여력이 있는 사람이 없다. 레이블을
    추가하고 다른 레이블은 그대로 둔 채 댓글을 남긴다. `CI/infra` 레이블이
    없는 이슈의 예:
    > This issue isn't declined; we're parking it for lack of capacity. To pick
    > it up, comment here. For details, see
    > [parked issues](/docs/contributing/issues/#parked).
  - `triage:rejected*`: 요청을 거절한다. [거절된 이슈](https://github.com/open-telemetry/opentelemetry.io/issues?q=is%3Aissue+is%3Aclosed+label%3Atriage%3Arejected%2Ctriage%3Arejected%3Awontfix)를
    확인하는 분류 담당자를 위해 짧은 근거를 남긴다.
- [보류 이슈](https://github.com/open-telemetry/opentelemetry.io/issues?q=is%3Aissue+label%3Aparked)를 주기적으로 검토한다.

### PR

- PR에는 `triage:accepted` 레이블이 붙은 이슈가 연결되어 있어야 한다. 예외는
  다음과 같다.
  - 자동 PR
  - 메인테이너/승인자의 핫픽스
- 자동화가 PR에
  [레이블](https://github.com/open-telemetry/opentelemetry.io/blob/main/.github/component-label-map.yml)을 붙이고
  적절한 공동 소유 SIG나 로컬라이제이션 팀에
  [할당](https://github.com/open-telemetry/opentelemetry.io/blob/main/.github/component-owners.yml)한다.
- PR에는 이슈와 같은 공동 소유권 레이블이 있어야 한다
- SIG가 공동 소유하는 PR은 해당 그룹이 1차 리뷰를 맡아 콘텐츠가 기술적으로
  정확한지 확인한다.
- 언어 팀이 공동 소유하는 PR은 해당 그룹이 콘텐츠 번역이 올바른지
  확인할 책임이 있다.
- 문서 팀의 주된 책임은 PR이 프로젝트의 전체 목표에 맞고, 구조 안의 올바른
  위치에 놓였으며, 프로젝트의 스타일 및 콘텐츠 가이드를 따르는지 확인하는
  것이다.
- 머지에 필요한 것이 빠진 PR에는 그에 맞는 레이블을 붙여야 한다.
  - `missing:cla`
  - `missing:docs-approval`
  - `missing:sig-approval`
  - `blocked`
- 자동화는 21일 동안 활동이 없으면 재리뷰를 요청하기 위해 PR을 `stale`로
  표시한다. `stale` 레이블은 14일 이내에 제거해야 한다. 참여자를 호출하고
  레이블을 제거하면 충분한 활동이다.
- PR은 자동으로 닫지 않는다.

## 코드 리뷰

### 일반

- PR 브랜치가 `out-of-date with the base branch`여도 계속 갱신할 필요는 없다.
  갱신할 때마다 모든 PR CI 검사가 실행된다! 대개 머지하기 전에 갱신하면
  충분하다.
- 메인테이너가 아닌 사람의 PR은 git 서브모듈을 **절대** 갱신해서는 안 된다.
  가끔 실수로 이런 일이 생긴다. PR 작성자에게 걱정하지 말라고, 머지 전에
  우리가 고치겠지만 앞으로는 최신 포크에서 작업하는지 확인해야 한다고
  알려 준다.
- 기여자가 CLA 서명에 어려움을 겪거나 커밋 중 하나에 실수로 잘못된 이메일을
  사용했다면, 문제를 고치거나 풀 리퀘스트를 rebase해 달라고 요청한다. 최악의
  경우에는 PR을 닫았다가 다시 열어 새 CLA 검사를
  실행한다.
- cSpell이 모르는 단어는 다음 세 곳 중 하나의 무시 목록에 추가할 수
  있다.
  - **페이지 front matter**: 다른 곳에 나올 가능성이 낮은 일회성 단어에
    대체로 권장한다. [맞춤법 검사](/docs/contributing/style-guide/#spell-checking)를 참고한다.
  - **로케일 사전**: `.cspell/en-words.txt`처럼 같은 언어의 여러 페이지에서
    쓰일 가능성이 있는 단어에 권장한다.
  - **공유(전체 로케일) 단어 목록**: `.cspell/all-words.txt`. 제품 이름이나
    사람 이름처럼 모든 언어에서 철자가 유효한 용어에
    권장한다. [맞춤법 검사](/docs/contributing/style-guide/#spell-checking)를 참고한다.

  리뷰어와 승인자는 리뷰 과정에서 배치 위치가 적절한지 판단할 수 있다.

### 공동 소유 PR

SIG(컬렉터, demo, 언어별 SIG 등)가 공동 소유하는 문서를 변경하는 PR은 문서 승인자와 SIG 승인자에게 각각 하나씩, 두 건의 승인을 받는 것을 목표로 한다.

- 문서 승인자는 이런 PR에 `sig:<name>` 레이블을 붙이고 해당 PR에서 SIG의
  `-approvers` 그룹을 태그한다.
- 문서 승인자가 PR을 리뷰해 승인한 뒤에는
  [`sig-approval-missing`](https://github.com/open-telemetry/opentelemetry.io/labels/sig-approval-missing) 레이블을 추가할 수 있다.
  이는 SIG에게 해당 PR을 처리해야 한다는 신호다.
- 일정 유예 기간(일반적으로 2주, 긴급한 경우에는 더 짧을 수 있음) 안에 SIG
  승인이 없으면, 문서 메인테이너가 자체 판단으로 해당 PR을
  머지할 수 있다.

### 봇이 만든 PR

봇이 만든 PR은 다음 관행에 따라 머지할 수 있다.

- 레지스트리의 버전을 자동 갱신하는 PR은 바로 고치고, 승인하고, 머지할 수
  있다.
- SDK, 제로 코드 계측, 컬렉터의 버전을 자동 갱신하는 PR은 해당 SIG가 머지를
  연기해야 한다고 알리는 경우를 제외하고 승인해 머지할 수
  있다.
- 명세 버전을 자동 갱신하는 PR은 CI 검사를 통과시키려면 스크립트를 갱신해야
  하는 경우가 많다. 그런 경우에는
  [@chalin](https://github.com/chalin/)이 PR을 처리한다. 그 밖에는 해당 SIG가
  머지를 연기해야 한다고 알리는 경우를 제외하고 승인해 머지할 수
  있다.

### 번역 PR

번역을 변경하는 PR은 문서 승인자와 번역 승인자에게 각각 하나씩, 두 건의 승인을 받는 것을 목표로 한다. 공동 소유 PR에 제안한 것과 비슷한 관행을 적용한다.

## PR 머지

메인테이너는 다음 워크플로로 PR을 머지할 수 있다.

- PR에 필요한 승인이 모두 있고 모든 CI 검사가 통과했는지 확인한다.
- 브랜치가 최신이 아니면 GitHub UI에서 rebase 방식으로 갱신한다.
- 갱신하면 모든 CI 검사가 다시 실행되므로, 통과를 기다리거나 다음과 같은
  스크립트를 실행해 백그라운드에서 처리한다.

  ```shell
  export PR=<ID OF THE PR>; gh pr checks ${PR} --watch && gh pr merge ${PR} --squash
  ```

<a id="spec-integration-branches"></a>

## 명세 PR과 통합 브랜치

웹사이트는 [opentelemetry-specification](https://github.com/open-telemetry/opentelemetry-specification) 및 [semantic-conventions](https://github.com/open-telemetry/semantic-conventions) 리포지터리의 미출시 변경 사항을 지속적으로 통합한다. 두 개의 예약 워크플로([자세히](/site/build/ci-workflows/#spec-integration-branches))가 매일 실행되어 초안 상태의 "통합" PR을 다음 dev 버전에 맞춰 최신으로 유지한다.

- 브랜치 패턴: `otelbot/spec-integration-vX.Y.Z-dev`와
  `otelbot/semconv-integration-vX.Y.Z-dev`.
- 활성 브랜치 목록: [spec](https://github.com/open-telemetry/opentelemetry.io/branches/all?query=spec-integration) · [semconv](https://github.com/open-telemetry/opentelemetry.io/branches/all?query=semconv-integration).

### Spec / semconv SIG 메인테이너

릴리스를 만들기 직전:

1. 앞 섹션의 링크에서 해당 명세의 최신 통합 브랜치를
   찾는다(예: `otelbot/spec-integration-v1.56.0-dev`).
2. 연결된 PR을 연다(브랜치 페이지에 링크가 있다).
3. 최신 변경 사항을 가져오도록 [specs-integration.yml](https://github.com/open-telemetry/opentelemetry.io/actions/workflows/specs-integration.yml) 워크플로를 새로
   실행한다.
4. PR 검사가 통과하면 명세를 릴리스해도 안전하다. 그렇지 않으면 릴리스 전에
   깨진 부분을 처리할 수 있도록
   `@open-telemetry/docs-maintainers`를 호출한다.

### Comms SIG 메인테이너

한 달 내내 통합 PR을 정기적으로 확인하고, CI 검사가 통과 상태를 유지하도록 점진적인 수정을 커밋한다. 업스트림 변경 묶음이 아직 작을 때 깨진 부분을 일찍 잡는 것이 릴리스 당일에 급히 수습하는 것보다 훨씬 쉽다.
