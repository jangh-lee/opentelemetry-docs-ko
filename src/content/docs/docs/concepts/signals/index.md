---
title: 시그널
description: OpenTelemetry가 지원하는 텔레메트리 범주를 알아본다
---

OpenTelemetry의 목적은 [시그널](/docs/specs/otel/glossary/#signals)을 수집, 처리, 내보내는 것이다. 시그널은 플랫폼에서 실행되는 운영 체제와 애플리케이션의 기저 활동을 설명하는 시스템 출력이다. 시그널은 온도나 메모리 사용량처럼 특정 시점에 측정하려는 것일 수도 있고, 트레이싱하려는 분산 시스템의 컴포넌트를 거치는 이벤트일 수도 있다. 여러 시그널을 묶어 같은 기술의 내부 동작을 여러 각도에서 관찰할 수 있다.

OpenTelemetry는 현재 다음을 지원한다.

- [트레이스](/docs/concepts/signals/traces/)
- [메트릭](/docs/concepts/signals/metrics/)
- [로그](/docs/concepts/signals/logs/)
- [배기지](/docs/concepts/signals/baggage/)

다음은 개발 중이거나 [제안](https://github.com/open-telemetry/opentelemetry-specification/tree/main/oteps/#readme) 단계다.

- [이벤트](/docs/specs/otel/logs/data-model/#events): [로그](/docs/concepts/signals/logs/)의 특수한 유형
- [프로파일](/docs/concepts/signals/profiles/)
