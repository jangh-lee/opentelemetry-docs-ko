---
title: 계측
description: OpenTelemetry가 계측을 지원하는 방식
---

시스템에 [옵저버빌리티](/docs/concepts/observability-primer/#what-is-observability)가 있으려면 **계측**해야 한다. 즉, 시스템 컴포넌트의 코드가 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/) 같은 [시그널](/docs/concepts/signals/)을 내보내야 한다.

OpenTelemetry로 코드를 계측하는 주요 방법은 두 가지다.

1. 공식 [대부분의 언어용 API와 SDK](/docs/languages/)를 사용하는
   [코드 기반 솔루션](/docs/concepts/instrumentation/code-based/)
2. [제로 코드 솔루션](/docs/concepts/instrumentation/zero-code/)

**코드 기반** 솔루션은 애플리케이션 자체에서 더 깊은 통찰과 풍부한 텔레메트리를 얻게 해 준다. OpenTelemetry API로 애플리케이션에서 텔레메트리를 생성할 수 있으며, 이는 제로 코드 솔루션이 생성하는 텔레메트리를 보완하는 필수 요소다.

**제로 코드** 솔루션은 처음 시작할 때나 텔레메트리를 얻어야 하는 애플리케이션을 수정할 수 없을 때 유용하다. 사용하는 라이브러리나 애플리케이션이 실행되는 환경에서 풍부한 텔레메트리를 제공한다. 달리 말하면 애플리케이션의 _가장자리에서_ 일어나는 일에 관한 정보를 제공한다.

두 솔루션을 동시에 사용할 수 있다.

기대한 애플리케이션 작업이 관측되는지 확인하려면 [누락된 텔레메트리를 감지하는 계측 설계](/docs/concepts/instrumentation/telemetry-completeness/)를 참고한다.

## OpenTelemetry의 추가 이점

OpenTelemetry는 제로 코드와 코드 기반 텔레메트리 솔루션만 제공하지 않는다. 다음도 OpenTelemetry의 일부다.

- 라이브러리는 OpenTelemetry API를 의존성으로 활용할 수 있다. OpenTelemetry
  SDK를 가져오지 않는 한 그 라이브러리를 사용하는 애플리케이션에는 영향이 없다.
- 각 [시그널](/docs/concepts/signals/)마다 생성, 처리, 내보내기를 위한 여러
  방법이 있다.
- 구현에 내장된 [컨텍스트 전파](/docs/concepts/context-propagation/)를 사용하면
  시그널을 어디에서 생성했는지와 관계없이 연관 지을 수 있다.
- [리소스](/docs/concepts/resources/)와
  [계측 범위](/docs/concepts/instrumentation-scope/)를 사용하면
  [호스트](/docs/specs/semconv/resource/host/),
  [운영 체제](/docs/specs/semconv/resource/os/),
  [K8s 클러스터](/docs/specs/semconv/resource/k8s/#cluster) 같은 다양한 개체별로
  시그널을 묶을 수 있다
- API와 SDK의 언어별 구현은
  [OpenTelemetry 명세](/docs/specs/otel/)의 요구 사항과 기대 사항을 따른다.
- [시맨틱 컨벤션](/docs/concepts/semantic-conventions/)은 코드베이스와 플랫폼
  전반의 표준화에 사용할 수 있는 공통 명명 체계를 제공한다.
