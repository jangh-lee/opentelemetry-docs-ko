---
title: 선언적 구성
---

<?code-excerpt path-base="content-modules/opentelemetry-configuration"?>

선언적 구성은 환경 변수 대신 YAML 파일을 사용한다.

이 방식은 다음과 같은 경우에 유용하다.

- 설정할 구성 옵션이 많다.
- 환경 변수로 제공되지 않는 구성 옵션을 사용하려
  한다.

:::caution
선언적 구성 스키마는 안정(stable) 상태다. 아직 실험적인 부분에는 `/development` 접미사가 붙는다. 여러 구현의 선언적 구성 지원은 아직 실험적이다.
:::

## 지원 언어

선언적 구성 지원 수준은 언어마다 다르다. 각 OpenTelemetry 언어 구현의 현재 상태는 [준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md#declarative-configuration)를 참고한다.

## 시작하기

1. 다음 구성 파일을 `otel-config.yaml`로 저장한다.
2. 환경 변수 `OTEL_CONFIG_FILE=/path/to/otel-config.yaml`을 설정한다.

권장 구성 파일은 다음과 같다.

<?code-excerpt "examples/otel-getting-started.yaml"?>
```yaml
# otel-getting-started.yaml은 OTLP로 localhost에 내보내는 설정을 포함해
# SDK를 구성하기 위한 좋은 출발점이다.
#
# 참고: 환경 변수 치환 구문(예: ${MY_ENV})을 제외하면, SDK는 구성 파일을 해석할 때
# 환경 변수를 무시한다. 다음 문서에 정의된 모든 환경 변수도 무시한다.
# https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/.
#
# 필수 속성, 의미, 기본 동작 등을 포함한 스키마 문서는 다음을 참고한다.
# 참고: https://opentelemetry.io/docs/specs/otel-config/types/

file_format: "1.2"

resource:
  # OTEL_RESOURCE_ATTRIBUTES 환경 변수에서 리소스 속성을 읽는다.
  # OpenTelemetry Operator 및 다른 배포 방식과 잘 맞는다.
  attributes_list: ${OTEL_RESOURCE_ATTRIBUTES}
  detection/development: # /development properties may not be supported in all SDKs
    detectors:
      - service: # will add "service.instance.id" and "service.name" from the OTEL_SERVICE_NAME env var
      - host:
      - process:
      - container:

propagator:
  composite:
    - tracecontext:
    - baggage:

# OTEL_EXPORTER_OTLP_ENDPOINT 환경 변수에서 백엔드 엔드포인트를 읽는다.
# OpenTelemetry Operator 및 다른 배포 방식과 잘 맞는다.

tracer_provider:
  sampler:
    parent_based:
      root:
        always_on:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4318}/v1/traces

meter_provider:
  readers:
    - periodic:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4318}/v1/metrics

logger_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4318}/v1/logs
```

## 환경 변수

- 선언적 구성은 **환경 변수**를 읽는 구문을 지원한다.
- 모든 환경 변수는 **구성 파일에 명시적으로 추가하지 않으면
  무시된다**.

예를 들어 다음과 같이 설정하면,

```shell
OTEL_RESOURCE_ATTRIBUTES=service.version=1.1,deployment.environment.name=staging
```

다음 구성은 `service.version=1.1`과 `deployment.environment.name=staging`을 가진 리소스를 만든다.

```yaml
resource:
  attributes_list: ${OTEL_RESOURCE_ATTRIBUTES}
```

:::caution
모든 환경 변수는 구성 파일에 명시적으로 추가하지 않으면 무시된다.
:::

## 마이그레이션 구성

기존 구성이 환경 변수에 의존한다면, [마이그레이션 구성](https://github.com/open-telemetry/opentelemetry-configuration/blob/main/examples/otel-sdk-migration-config.yaml)을 출발점으로 삼아 선언적 구성으로 마이그레이션할 수 있다.

## 사용할 수 있는 구성 옵션

구성 예시는 [otel-sdk-config.yaml](https://github.com/open-telemetry/opentelemetry-configuration/blob/v1.2.0/examples/otel-sdk-config.yaml)에서 볼 수 있다. 구성 옵션의 전체 목록은 [구성 타입 레퍼런스](/docs/specs/otel-config/types/)를 참고한다.

## 시그널별 엔드포인트

트레이스, 메트릭, 로그의 엔드포인트가 서로 다르고 `otlp_http`를 사용한다면 다음 구성을 사용한다.

| OTLP HTTP 익스포터 | 엔드포인트 값 |
| ------------------ | -------------------------------------------------------------------------- |
| Traces             | `${OTEL_EXPORTER_OTLP_TRACES_ENDPOINT:-http://localhost:4318/v1/traces}`   |
| Metrics            | `${OTEL_EXPORTER_OTLP_METRICS_ENDPOINT:-http://localhost:4318/v1/metrics}` |
| Logs               | `${OTEL_EXPORTER_OTLP_LOGS_ENDPOINT:-http://localhost:4318/v1/logs}`       |

## gRPC 익스포터

`otlp_http` 대신 `otlp_grpc`를 사용해 gRPC로 내보낼 수도 있다.

```yaml
otlp_grpc:
  endpoint: ${OTEL_EXPORTER_OTLP_ENDPOINT:-http://localhost:4317}
```

## 리소스 속성

리소스 속성은 환경 변수로 설정하는 방식을 권장한다. [Kubernetes용 OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)처럼 환경 변수를 설정하는 도구와 잘 맞기 때문이다.

하지만 구성 파일에 리소스 속성을 직접 설정할 수도 있다.

```yaml
resource:
  attributes:
    - name: service.name
      value: shopping_cart
    - name: deployment.environment.name
      value: staging
```
