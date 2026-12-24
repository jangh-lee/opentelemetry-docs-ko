---
title: 에이전트 배포 패턴
description: 시그널을 컬렉터로 보낸 뒤 백엔드로 내보내기
sidebar:
  label: 에이전트 패턴
---

에이전트 배포 패턴에서 텔레메트리 시그널은 다음에서 올 수 있다.

- [OpenTelemetry 프로토콜(OTLP)](/docs/specs/otel/protocol/)을 사용하는
  OpenTelemetry SDK로 [계측](/docs/languages/)한 애플리케이션.
- OTLP 익스포터를 사용하는 컬렉터.

시그널은 사이드카(sidecar)나 데몬셋(DaemonSet)처럼 애플리케이션과 함께 또는 같은 호스트에서 실행되는 [컬렉터](/docs/collector/) 인스턴스로 전송된다.

각 클라이언트 측 SDK나 다운스트림 컬렉터에는 컬렉터 인스턴스의 주소를 구성한다.

![분산형 컬렉터 배포 개념](../../../../../assets/docs/collector/img/otel-agent-sdk.svg)

1. 애플리케이션에서 SDK는 OTLP 데이터를 컬렉터로 보내도록 구성한다.
1. 컬렉터는 텔레메트리 데이터를 하나 이상의 백엔드로 보내도록 구성한다.

## 예시

이 에이전트 배포 패턴 예시에서는 먼저 OpenTelemetry Java SDK를 사용해 [메트릭을 내보내는 Java 애플리케이션](/docs/languages/java/api/#meterprovider)을 수동으로 계측한다. 여기에는 기본 `OTEL_METRICS_EXPORTER` 값인 `otlp`가 포함된다. 다음으로 [OTLP 익스포터](/docs/specs/otel/protocol/exporter/)에 컬렉터 주소를 구성한다. 예를 들면 다음과 같다.

```shell
export OTEL_EXPORTER_OTLP_ENDPOINT=http://collector.example.com:4318
```

다음으로 `collector.example.com:4318`에서 실행 중인 컬렉터를 다음과 같이 구성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-1" id="tab-1-1" checked /><label for="tab-1-1">Traces</label>
<section>

```yaml
receivers:
  otlp: # the OTLP receiver the app is sending traces to
    protocols:
      http:
        endpoint: 0.0.0.0:4318

exporters:
  otlp/jaeger: # Jaeger supports OTLP directly
    endpoint: https://jaeger.example.com:4317
    sending_queue:
      batch:

service:
  pipelines:
    traces/dev:
      receivers: [otlp]
      exporters: [otlp/jaeger]
```

</section>
<input type="radio" name="tabs-1" id="tab-1-2" /><label for="tab-1-2">Metrics</label>
<section>

```yaml
receivers:
  otlp: # the OTLP receiver the app is sending metrics to
    protocols:
      http:
        endpoint: 0.0.0.0:4318

exporters:
  prometheus_remote_write: # the PRW exporter, to ingest metrics to backend
    endpoint: https://prw.example.com/v1/api/remote_write
    sending_queue:
      batch:

service:
  pipelines:
    metrics/prod:
      receivers: [otlp]
      exporters: [prometheus_remote_write]
```

</section>
<input type="radio" name="tabs-1" id="tab-1-3" /><label for="tab-1-3">Logs</label>
<section>

```yaml
receivers:
  otlp: # the OTLP receiver the app is sending logs to
    protocols:
      http:
        endpoint: 0.0.0.0:4318

exporters:
  file: # the File Exporter, to ingest logs to local file
    path: ./app42_example.log
    rotation:

service:
  pipelines:
    logs/dev:
      receivers: [otlp]
      exporters: [file]
```

</section>
</div>

이 패턴을 처음부터 끝까지 살펴보려면 [Java](https://github.com/open-telemetry/opentelemetry-java-docs/tree/main/otlp) 또는 [Python](https://opentelemetry-python.readthedocs.io/en/stable/examples/metrics/instruments/README.html) 예시를 참고한다.

## 장단점

에이전트 컬렉터를 사용할 때의 주요 장단점은 다음과 같다.

장점:

- 시작하기 쉽다
- 애플리케이션과 컬렉터의 일대일 대응이 명확하다

단점:

- 팀과 인프라 리소스 측면에서 확장성이 제한된다
- 복잡하거나 변화하는 배포에는 유연하지 않다
