---
title: 블루프린트와 참조 구현
description: 일반적인 환경에서 OpenTelemetry를 도입하고 구현할 때의 모범 사례를 담은 블루프린트와 예시 아키텍처
---

대규모로 OpenTelemetry를 도입하는 일은 개별 컴포넌트를 구성하는 것만으로
끝나지 않는다. 여러 팀과 시스템에 걸친 조율된 의사결정이 필요하다. 공식 프로젝트
문서는 OpenTelemetry의 각 부분이 어떻게 동작하는지 설명하지만, 많은 도입자는
이 부분들을 일관되고 프로덕션에 바로 쓸 수 있는 아키텍처로 연결하는 데 도움이
필요하다.

이 절에서는 실제 환경에서 OpenTelemetry를 설계하고 운영하기 위한 큰 틀의 가이드와
아키텍처 패턴을 제공한다. 조직이 겪는 과제에 초점을 맞추고, 이 과제를 각자의
환경에 적용할 수 있는 검증된 접근 방식과 모범 사례에 연결한다.

OpenTelemetry를 배포하는 “올바른” 방법이 하나만 있는 것은 아니다. 따라서 이
가이드는 특정 조직 구조를 강요하지 않고 모든 조직 구조를 다루려 한다. 이런
유연성을 염두에 두고, 이 절에는 두 가지 유형의 참고 문서가 있다.

- **블루프린트**는 특정 환경에서 흔히 겪는 도입·구현 과제를 해결하는, 계속
  갱신되는 문서다. 각 블루프린트는 특정 과제를 다루도록 범위를 좁게 잡았으므로
  환경에 따라 여러 블루프린트를 참고해야 할 수 있다.
- **참조 구현**은 실제 조직이 OpenTelemetry로 애플리케이션 텔레메트리를
  옵저버빌리티 백엔드에 보내는 확장 가능하고 복원력 있는 파이프라인을 어떻게
  구축하는지 보여주는 특정 시점의 스냅숏이다.

<a id="how-to-contribute"></a>

## 기여 방법

조직에서 OpenTelemetry를 구현했고 그 경험이 다른 사람에게 도움이 될 것 같거나,
새로운 환경에 OpenTelemetry를 도입하는 모범 사례를 공유할 블루프린트를 제안하고
싶다면 꼭 알려 주기 바란다!

[End User SIG 리포지터리](https://github.com/open-telemetry/sig-end-user)에서
다음 이슈 템플릿으로 이슈를 등록해 새 블루프린트나 참조 구현을 제안할 수
있다.

- [블루프린트](https://github.com/open-telemetry/sig-end-user/issues/new?template=blueprint_proposal.yml)
- [참조 구현](https://github.com/open-telemetry/sig-end-user/issues/new?template=reference_implementation.yml)

End User SIG 구성원이
[표준 템플릿](https://github.com/open-telemetry/sig-end-user/tree/main/architecture)에
따라 수준 높은 문서를 작성하는 것부터 최종적으로 공식 문서에 기여하기까지의
과정을 안내한다.

:::note
먼저
[End User SIG 리포지터리](https://github.com/open-telemetry/sig-end-user)에
제안 이슈를 등록하고, 검토와 승인을 받은 뒤에
[opentelemetry.io 리포지터리](https://github.com/open-telemetry/opentelemetry.io)에
문서 풀 리퀘스트를 연다. 제안부터 게시까지의 전체 기여 절차는
[블루프린트와 참조 구현 기여 절차](https://github.com/open-telemetry/sig-end-user/blob/main/architecture/README.md)에
설명되어 있다.
:::
