---
title: OTLP 메트릭을 Prometheus로 내보내기
sidebar:
  label: OTLP 메트릭 내보내기
---

## 소개

Prometheus는 대상을 발견하고 일정한 간격으로 메트릭 엔드포인트를 스크레이프하는 풀(pull) 기반 모니터링에 맞춰 설계되고 최적화되었다. 이 모델은 아키텍처의 핵심이며, 서비스 디스커버리와 대상 기반의 일관된 수집 같은 기능을 뒷받침한다.

OpenTelemetry 채택이 늘면서 최신 버전의 Prometheus는 OTLP를 통한 푸시 기반 메트릭 수신을 지원하게 되었다. 이 구성에서 OpenTelemetry SDK는 OTLP over HTTP로 메트릭을 내보내고, Prometheus는 메트릭을 스크레이프하는 대신 OTLP 리시버로 동작한다. 이 방식은 단순한 구성, 실험, 로컬 개발 환경에서 사용할 수 있다. 그러나 OpenTelemetry를 사용하는 프로덕션 배포에서는 중간에 [OpenTelemetry 컬렉터](/docs/collector/#when-to-use-a-collector)를 둘 것을 강력히 권장한다.

이 가이드는 OpenTelemetry SDK에서 Prometheus OTLP 엔드포인트로 OTLP 메트릭을 직접 내보내도록 구성하는 방법을 설명한다. 필요한 환경 변수, 익스포터 구성, 그리고 서비스 식별, 내보내기 간격, 운영상의 트레이드오프 같은 주요 고려 사항을 다룬다.

## 사전 요구 사항

시작하기 전에 다음 요구 사항을 충족하는지 확인한다.

- Prometheus를 설정한다. [이 Prometheus 가이드의 prometheus.yml 구성
  예시](https://prometheus.io/docs/guides/opentelemetry/#configuring-prometheus)를
  따른다.
- [OTLP 리시버를 활성화한다](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)

Prometheus를 설정했다면 애플리케이션이 OTLP 수집 엔드포인트로 메트릭을 직접 보내도록 구성한다.

### 환경 변수 사용

OpenTelemetry SDK와 계측 라이브러리는 [표준 환경 변수](/docs/languages/sdk-configuration/)로 구성할 수 있다. 애플리케이션을 시작하기 전에 환경 변수를 설정한다. OpenTelemetry 메트릭을 localhost의 Prometheus 서버로 보내려면 다음 OpenTelemetry 변수가 필요하다.

```bash
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_EXPORTER_OTLP_METRICS_ENDPOINT=http://localhost:9090/api/v1/otlp
```

메트릭만 필요하다면 Prometheus를 사용할 때 트레이스와 로그를 끈다.

```bash
export OTEL_TRACES_EXPORTER=none
export OTEL_LOGS_EXPORTER=none
```

OpenTelemetry 메트릭의 기본 푸시 간격은 60초다. 모니터링 요구 사항에 따라 조정할 수 있다. 예를 들어 15초 간격은 네트워크와 처리 오버헤드가 늘어나는 대신 메트릭 반응이 더 빠르고 알림도 빨라진다.

```bash
export OTEL_METRIC_EXPORT_INTERVAL=15000
```

계측 라이브러리가 `service.name`과 `service.instance.id`를 기본으로 제공하지 않는다면 설정할 것을 강력히 권장한다. 이 속성이 없으면 서비스를 안정적으로 식별하거나 인스턴스를 구분하기 어려워지고, 디버깅과 집계가 훨씬 힘들어진다. 아래 예제는 시스템에 `uuidgen` 명령이 있다고 가정한다.

```bash
export OTEL_SERVICE_NAME="my-example-service"
export OTEL_RESOURCE_ATTRIBUTES="service.instance.id=$(uuidgen)"
```

:::note
`service.instance.id`는 인스턴스마다 고유해야 하며, 리소스 속성이 바뀔 때마다 새 `service.instance.id`를 생성해야 한다. [권장 방법](/docs/specs/semconv/resource/service/#service-instance)은 인스턴스가 시작할 때마다 새 UUID를 생성하는 것이다.
:::

### 텔레메트리 구성

[언어 SDK 문서](/docs/languages/)의 OTLP 설정과 같은 `exporter`와 `reader`를 사용하도록 OpenTelemetry 구성을 갱신한다. 환경 변수를 설정하고 올바르게 로드했다면 OpenTelemetry SDK가 자동으로 읽는다.
