---
title: OBI 내부 메트릭 리포터 구성
description: 자동 계측 도구의 내부 동작에 대한 메트릭을 프로메테우스 형식으로 보고하는 선택적 내부 메트릭 리포터 컴포넌트의 보고 방식을 구성한다.
sidebar:
  label: 내부 메트릭 리포터
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

YAML 섹션: `internal_metrics`

이 컴포넌트는 자동 계측 도구의 동작에 대한 내부 메트릭을 보고한다. [프로메테우스](https://prometheus.io/)나 [OpenTelemetry](/)로 이 메트릭을 내보낼 수 있다.

프로메테우스로 메트릭을 내보내려면 `internal_metrics` 섹션에서 `exporter`를 `prometheus`로 설정한다. 그런 다음 `prometheus` 하위 섹션에서 `port`를 설정한다.

OpenTelemetry로 메트릭을 내보내려면 `internal_metrics` 섹션에서 `exporter`를 `otel`로 설정한다. 그런 다음 `otel_metrics_export`에 엔드포인트를 설정한다.

예:

```yaml
internal_metrics:
  exporter: prometheus
  prometheus:
    port: 6060
    path: /internal/metrics
```

## 구성 요약

| YAML | 환경 변수 | 타입 | 기본값 | 요약 |
| --------------------------- | ------------------------------------------------------ | ------- | ------------------- | -------------------------------------------------------------------- |
| `exporter` | `OTEL_EBPF_INTERNAL_METRICS_EXPORTER` | string | `disabled` | [내부 메트릭 익스포터를 선택한다.](#internal-metrics-exporter) |
| `prometheus.port` | `OTEL_EBPF_INTERNAL_METRICS_PROMETHEUS_PORT` | int | (미설정) | [프로메테우스 스크레이프 엔드포인트의 HTTP 포트.](#prometheus-port) |
| `prometheus.path` | `OTEL_EBPF_INTERNAL_METRICS_PROMETHEUS_PATH` | string | `/internal/metrics` | [프로메테우스 메트릭의 HTTP 쿼리 경로.](#prometheus-path) |
| `avoided_services.disabled` | `OTEL_EBPF_INTERNAL_METRICS_AVOIDED_SERVICES_DISABLED` | boolean | `false` | avoided-services 메트릭을 비활성화한다. |
| `avoided_services.limit` | `OTEL_EBPF_INTERNAL_METRICS_AVOIDED_SERVICES_LIMIT` | int | `2000` | overflow 시계열을 포함한 avoided-services 시계열 수를 제한한다. |

---

<a id="internal-metrics-exporter"></a>

## 내부 메트릭 익스포터

내부 메트릭 익스포터를 설정한다. `disabled`, `prometheus`, `otel`을 사용할 수 있다.

---

<a id="prometheus-port"></a>

## 프로메테우스 포트

프로메테우스 스크레이프 엔드포인트의 HTTP 포트를 설정한다. 설정하지 않거나 0으로 설정하면 OBI는 프로메테우스 엔드포인트를 열지 않고 메트릭을 보고하지 않는다.

[`prometheus_export.port`](/docs/zero-code/obi/configure/export-data/#prometheus-exporter-component)와 같은 값을 사용할 수도 있고(두 메트릭 패밀리가 같은 HTTP 서버를 공유하되 경로는 다르게 사용한다), 다른 값을 사용할 수도 있다(OBI는 메트릭 패밀리별로 HTTP 서버 두 개를 연다).

---

<a id="prometheus-path"></a>

## 프로메테우스 경로

프로메테우스 메트릭을 가져오는 HTTP 쿼리 경로를 설정한다.

[`prometheus_export.port`](/docs/zero-code/obi/configure/export-data/#prometheus-exporter-component)와 `internal_metrics.prometheus.port`가 같은 값이면, `internal_metrics.prometheus.path`를 `prometheus_export.path`와 다른 값으로 설정해 메트릭 패밀리를 분리하거나, 같은 값을 사용해 두 메트릭 패밀리를 같은 스크레이프 엔드포인트에 나열할 수 있다.

## avoided-services 카디널리티

OTLP 메트릭 `obi.avoided.services`(프로메테우스에서는 `obi_avoided_services`)는 서비스가 OpenTelemetry 데이터를 직접 내보내는 것을 감지한 뒤 OBI가 중복 텔레메트리 생성을 피한 서비스를 보고한다. 시계열에는 서비스 이름, 서비스 네임스페이스, 피한 시그널(`metrics` 또는 `traces`)이 포함되지만, 카디널리티가 높은 서비스 인스턴스 ID는 포함되지 않는다.

`avoided_services.limit`은 시계열 수를 제한한다. 추가 서비스는 `otel.metric.overflow=true`(프로메테우스: `otel_metric_overflow="true"`)가 붙은 시계열 하나로 합쳐진다. 한도를 `0`으로 설정하면 OpenTelemetry SDK의 기본 메트릭 카디널리티 한도를 사용하고, `disabled: true`를 설정하면 이 메트릭을 생략한다.
