---
title: 명세 상태 요약
sidebar:
  label: 상태
---

OpenTelemetry는 시그널 단위로 개발된다. 트레이싱, 메트릭, 배기지(baggage), 로깅이 시그널의 예다. 시그널은 분산 시스템 전반의 데이터를 연관 짓는 공통 메커니즘인 컨텍스트 전파 위에 구축된다.

각 시그널은 네 가지 [핵심 컴포넌트](/docs/concepts/components/)로 구성된다.

- API
- SDK
- [OpenTelemetry Protocol](/docs/specs/otlp/)(OTLP)
- [컬렉터](/docs/collector/)

시그널에는 플러그인과 계측의 생태계인 contrib 컴포넌트도 있다. 모든 계측은 같은 시맨틱 컨벤션을 공유해, HTTP 요청 같은 일반적인 작업을 관측할 때 동일한 데이터를 생성하게 한다.

시그널과 컴포넌트를 자세히 알아보려면 OTel 명세의 [개요](/docs/specs/otel/overview/)를 참고한다.

## 컴포넌트 라이프사이클

컴포넌트는 Draft, Experimental, Stable, Deprecated, Removed로 이어지는 개발 라이프사이클을 따른다.

- **Draft** 컴포넌트는 설계 중이며 아직 명세에 추가되지 않았다.
- **Experimental** 컴포넌트는 릴리스되어 베타 테스트에 사용할 수 있다.
- **Stable** 컴포넌트는 하위 호환되며 장기 지원 대상이다.
- **Deprecated** 컴포넌트는 안정적이지만 결국 제거될 수 있다.

라이프사이클과 장기 지원의 전체 정의는 [버전 관리와 안정성](/docs/specs/otel/versioning-and-stability/)을 참고한다.

## 현재 상태

다음은 현재 사용할 수 있는 시그널의 개략적인 상태 보고다. OpenTelemetry 클라이언트는 공통 명세를 따르지만 각각 독립적으로 개발된다.

각 클라이언트의 현재 상태는 해당 [GitHub 리포지터리](https://github.com/open-telemetry)의 README에서 확인하기를 권장한다. 특정 기능의 클라이언트 지원 여부는 [명세 준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md)에서 확인할 수 있다.

다음 각 섹션에서 **컬렉터** 상태는 **프로토콜** 상태와 같다.

### 트레이싱

- [명세](/docs/specs/otel/trace/)
- **[API](/docs/specs/otel/trace/api/):** stable
- **[SDK](/docs/specs/otel/trace/sdk/):** stable
- **[프로토콜](/docs/specs/otlp/):** stable
- 참고:
  - 트레이싱 명세는 이제 완전히 안정화되었으며 장기 지원 대상이다.
  - 트레이싱 명세는 여전히 확장할 수 있지만, 하위 호환되는 방식으로만 가능하다.
  - OpenTelemetry 클라이언트는 트레이싱 구현이 완료되면 v1.0으로 버전이 매겨진다.

### 메트릭

- [명세](/docs/specs/otel/metrics/)
- **[API](/docs/specs/otel/metrics/api/):** stable
- **[SDK](/docs/specs/otel/metrics/sdk/):** mixed
- **[프로토콜](/docs/specs/otlp/):** stable
- 참고:
  - OpenTelemetry 메트릭은 현재 활발히 개발 중이다.
  - 데이터 모델은 안정 상태이며 OTLP 프로토콜의 일부로 릴리스되었다.
  - 컬렉터에서 메트릭 파이프라인을 실험적으로 지원한다.
  - 컬렉터의 Prometheus 지원은 Prometheus 커뮤니티와 협력해 개발 중이다.

### 배기지

- [명세](/docs/specs/otel/baggage/)
- **[API](/docs/specs/otel/baggage/api/):** stable
- **SDK:** stable
- **프로토콜:** N/A
- 참고:
  - OpenTelemetry 배기지는 이제 완전히 안정화되었다.
  - 배기지는 옵저버빌리티 도구가 아니라, 다운스트림 서비스가 접근할 수 있도록 트랜잭션에 임의의 키와 값을 붙이는 시스템이다. 따라서 배기지에는 OTLP나 컬렉터 컴포넌트가 없다.

### 로깅

- [명세](/docs/specs/otel/logs/)
- **[Bridge API](/docs/specs/otel/logs/api/):** stable
- **[SDK](/docs/specs/otel/logs/sdk/):** stable
- **[프로토콜](/docs/specs/otlp/):** stable
- 참고:
  - [로그 데이터 모델](/docs/specs/otel/logs/data-model/)은 OpenTelemetry Protocol의 일부로 릴리스되었다.
  - Stanza가 OpenTelemetry 프로젝트에 기부된 덕분에 여러 데이터 형식의 로그 처리가 컬렉터에 추가되었다.
  - OpenTelemetry Log Bridge API를 사용하면 기존 로그 프레임워크의 로그를 OpenTelemetry로 연결하는 appender를 작성할 수 있다. Logs Bridge API는 최종 사용자가 직접 호출하도록 만든 것이 아니다. 여러 언어에서 로그 appender를 개발 중이다.
  - OpenTelemetry Log SDK는 Log Bridge API의 표준 구현이다. 애플리케이션은 SDK를 구성해 로그를 처리하고 내보내는 방식(예: OTLP 사용)을 지정한다.
  - OpenTelemetry Log Bridge API에는 [이벤트 시맨틱 컨벤션](/docs/specs/semconv/general/events/)을 따르는 로그 레코드를 내보내는 실험적 지원이 포함되어 있다.

### 프로파일

- [명세](/docs/specs/otel/profiles/)
- **[프로토콜](/docs/specs/otlp/):** development
