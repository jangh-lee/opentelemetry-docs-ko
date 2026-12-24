---
title: 이슈
description: 기존 이슈를 해결하거나 버그, 보안 위험, 개선 가능성을 보고하는 방법.
---

<a id="fixing-an-existing-issue"></a>

## 기존 이슈 해결

문서 개선을 돕는 가장 좋은 방법 중 하나는 기존 이슈를 해결하는 것이다.

1. [이슈](https://github.com/open-telemetry/opentelemetry.io/issues) 목록을 살펴본다.
2. 작업하고 싶은 이슈를 선택한다.

   :::caution[중요!]
   OpenTelemetry **경험**과 **이해도**에 맞는 [이슈를 고른다](https://github.com/open-telemetry/opentelemetry.io/issues). 능력 밖의 이슈는 맡지 않는다. [`CI/infra` 레이블이 붙은 이슈는 메인테이너 전용이다](#ci-infra).
   :::

3. 이슈 댓글이 있으면 모두 읽는다.
4. 이 이슈가 아직 유효한지 메인테이너에게 묻고, 명확히 해야 할 사항은
   이슈에 댓글을 남겨 질문한다.
5. 이슈를 작업하겠다는 의사를 댓글로
   남겨 알린다.
6. 이슈를 해결하는 작업을 한다. 문제가 생기면 메인테이너에게 알린다.
7. 준비가 되면 [풀 리퀘스트(PR)로 작업을 제출](/docs/contributing/pull-requests/)한다.

<a id="ci-infra"></a>

## CI 및 인프라 이슈

[CI/infra](https://github.com/open-telemetry/opentelemetry.io/labels/CI%2Finfra) 레이블이 붙은 이슈는 **메인테이너 전용**이다. 리포지터리 자체의 워크플로, 필수 검사, 도구, 설정에 관한 것이기 때문이다. 콘텐츠 및 로컬라이제이션 작업과 다른 점은 다음과 같다.

- 이 영역의 변경은 메인테이너가 아니면 의미 있게 테스트할 수 없다. 예를
  들어 실패 양상은 업스트림 CI와 머지 시점의 동작에서 드러난다.
- 작업은 메인테이너의 로드맵과 이슈 본문에 보이지 않는 맥락에 의존하는
  경우가 많다.
- 일부 맥락은 의도적으로 비공개다. 사이트의 보안 태세에 영향을 주는
  작업(강화 및 개선 수정)은 머지되기 전에는 공개적으로
  논의하지 않는다.

이런 이슈의 `triage:accepted`는 문제가 확인되었다는 뜻이지, 누구나 가져가 작업할 수 있다는 뜻이 아니라는 점에 유의한다.

## 이슈 보고

오류를 발견했거나 기존 콘텐츠의 개선을 제안하고 싶다면 이슈를 연다.

1. 아무 문서에서나 **Create documentation issue** 링크를 클릭한다. 일부 헤더가
   미리 채워진 GitHub 이슈 페이지로 이동한다.
2. 이슈나 개선 제안을 설명한다. 가능한 한 자세한 내용을
   적는다.
3. **Create**를 클릭한다.

제출한 뒤에는 가끔 이슈를 확인하거나 GitHub 알림을 켠다. 메인테이너와 승인자가 응답하기까지 며칠이 걸릴 수 있다. 리뷰어나 다른 커뮤니티 구성원이 이슈를 처리하기 전에 질문할 수도 있다.

## 새 콘텐츠나 기능 제안

새 콘텐츠나 기능에 대한 아이디어가 있지만 어디에 넣어야 할지 모르겠더라도 이슈를 등록할 수 있다. 버그와 보안 취약점도 보고할 수 있다.

1. GitHub로 이동해 **Issues** 탭에서 <strong>[New issue](https://github.com/open-telemetry/opentelemetry.io/issues/new/)</strong>를 선택한다.
2. 요청이나 궁금한 점에 가장 잘 맞는 이슈 유형을 선택한다.
3. 템플릿을 작성한다.
4. 이슈를 제출한다.

### 좋은 이슈 작성법

이슈를 등록할 때는 다음을 염두에 둔다.

- 이슈를 명확하게 설명한다. 무엇이 빠졌고, 오래되었고, 잘못되었고, 개선이
  필요한지 구체적으로 적는다.
- 이슈가 사용자에게 주는 구체적인 영향을 설명한다.
- 이슈의 범위를 적절한 작업 단위로 제한한다. 범위가 큰 문제는 더 작은
  이슈로 나눈다. 예를 들어 "Fix the security docs"는 너무 광범위하지만, "Add
  details to the 'Restricting network access' topic"은 실행에 옮길 수 있을
  만큼 구체적이다.
- 기존 이슈를 검색해 새 이슈와 관련 있거나 비슷한 것이 있는지
  확인한다.
- 새 이슈가 다른 이슈나 풀 리퀘스트와 관련이 있으면 전체 URL이나 `#`
  문자를 앞에 붙인 이슈 또는 풀 리퀘스트 번호로 참조한다. 예:
  `Introduced by #987654`.
- [행동 강령](https://github.com/open-telemetry/community/blob/main/code-of-conduct.md)을 따른다. 동료 기여자를 존중한다. 예를 들어
  "The docs are terrible" 같은 말은 도움이 되지도 정중하지도 않은 피드백이다.

<a id="parked"></a>

## 보류(parked) 이슈

일부 이슈는 *not planned*로 닫히고 `parked` 레이블이 붙는다. 메인테이너가 지금은 더 진행할 여력이 없지만, 거절한 이슈는 아니다.

메인테이너는 여력이 생기면 [보류 이슈](https://github.com/open-telemetry/opentelemetry.io/issues?q=is%3Aissue+is%3Aclosed+label%3Aparked)를 다시 연다.
