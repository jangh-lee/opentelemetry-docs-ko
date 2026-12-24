---
title: Target Allocator
description: 배포된 모든 컬렉터 인스턴스에 PrometheusReceiver의 타깃을 분배하는 도구
---

OpenTelemetry Operator에는 선택적 컴포넌트인
[Target Allocator](https://github.com/open-telemetry/opentelemetry-operator/tree/main/cmd/otel-allocator)(TA)가
함께 제공된다. TA는 간단히 말해 Prometheus의 서비스 디스커버리와 메트릭 수집 기능을 분리해 각각 독립적으로 스케일할 수 있게 하는 메커니즘이다. 컬렉터(Collector)는 Prometheus를 설치하지 않고도 Prometheus 메트릭을 관리한다. TA는 컬렉터의 Prometheus 리시버 구성을 관리한다.

TA는 두 가지 기능을 수행한다.

1. Prometheus 타깃을 컬렉터 풀에 고르게 분배
2. Prometheus 사용자 정의 리소스 검색

## 시작하기

OpenTelemetryCollector 사용자 정의 리소스(CR)를 생성하면서 TA를 활성화하면, Operator는 해당 CR의 일부로 각 컬렉터 파드에 특정 `http_sd_config` 지시어를 제공하는 디플로이먼트(Deployment)와 서비스를 새로 생성한다. 또한 CR의 Prometheus 리시버 구성을 변경해 TA의 [http_sd_config](https://prometheus.io/docs/prometheus/latest/http_sd/)를 사용하게 한다. 다음은 Target Allocator를 시작하는 방법을 보여 주는 예제다.

```yaml
apiVersion: opentelemetry.io/v1alpha1
kind: OpenTelemetryCollector
metadata:
  name: collector-with-ta
spec:
  mode: statefulset
  targetAllocator:
    enabled: true
  config: |
    receivers:
      prometheus:
        config:
          scrape_configs:
          - job_name: 'otel-collector'
            scrape_interval: 10s
            static_configs:
            - targets: [ '0.0.0.0:8888' ]
            metric_relabel_configs:
            - action: labeldrop
              regex: (id|name)
              replacement: $$1
            - action: labelmap
              regex: label_(.+)
              replacement: $$1

    exporters:
      # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
      debug:

    service:
      pipelines:
        metrics:
          receivers: [prometheus]
          processors: []
          exporters: [debug]
```

내부적으로 OpenTelemetry Operator는 조정(reconciliation)이 끝난 뒤 컬렉터 구성을 다음과 같이 변환한다.

```yaml
receivers:
  prometheus:
    config:
      scrape_configs:
        - job_name: otel-collector
          scrape_interval: 10s
          http_sd_configs:
            - url: http://collector-with-ta-targetallocator:80/jobs/otel-collector/targets?collector_id=$POD_NAME
          metric_relabel_configs:
            - action: labeldrop
              regex: (id|name)
              replacement: $$1
            - action: labelmap
              regex: label_(.+)
              replacement: $$1

exporters:
  debug:

service:
  pipelines:
    metrics:
      receivers: [prometheus]
      processors: []
      exporters: [debug]
```

Operator가 `scrape_configs` 섹션에서 기존 서비스 디스커버리 구성(예: `static_configs`, `file_sd_configs` 등)을 모두 제거하고, 직접 프로비저닝한 Target Allocator 인스턴스를 가리키는 `http_sd_configs` 구성을 추가하는 점에 주목한다.

TargetAllocator의 자세한 내용은 [TargetAllocator](https://github.com/open-telemetry/opentelemetry-operator/tree/main/cmd/otel-allocator)를 참고한다.
