---
title: Kubernetes용 OpenTelemetry Operator
description: OpenTelemetry 계측 라이브러리를 사용해 컬렉터와 워크로드의 자동 계측을 관리하는 Kubernetes 오퍼레이터 구현.
sidebar:
  label: Kubernetes Operator
---

## 소개

[OpenTelemetry Operator](https://github.com/open-telemetry/opentelemetry-operator)는 [Kubernetes 오퍼레이터](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) 구현이다.

이 오퍼레이터는 다음을 관리한다.

- [OpenTelemetry 컬렉터](https://github.com/open-telemetry/opentelemetry-collector)
- [OpenTelemetry 계측 라이브러리를 사용한 워크로드의 자동 계측](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/auto-instrumentation/README.md)

## 시작하기

기존 클러스터에 오퍼레이터를 설치하려면 [`cert-manager`](https://cert-manager.io/docs/installation/)가 설치되어 있는지 확인한 뒤 다음을 실행한다.

```bash
kubectl apply -f https://github.com/open-telemetry/opentelemetry-operator/releases/latest/download/opentelemetry-operator.yaml
```

`opentelemetry-operator` 디플로이먼트가 준비되면 다음과 같이 OpenTelemetry 컬렉터(otelcol) 인스턴스를 만든다.

```sh
kubectl apply -f - <<EOF
apiVersion: opentelemetry.io/v1beta1
kind: OpenTelemetryCollector
metadata:
  name: simplest
spec:
  config:
    receivers:
      otlp:
        protocols:
          grpc:
            endpoint: 0.0.0.0:4317
          http:
            endpoint: 0.0.0.0:4318
    processors:
      memory_limiter:
        check_interval: 1s
        limit_percentage: 75
        spike_limit_percentage: 15

    exporters:
      # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
      debug: {}

    service:
      pipelines:
        traces:
          receivers: [otlp]
          processors: [memory_limiter]
          exporters: [debug]
EOF
```

:::note
기본적으로 `opentelemetry-operator`는 [`opentelemetry-collector` 이미지](https://github.com/open-telemetry/opentelemetry-collector-releases/pkgs/container/opentelemetry-collector-releases%2Fopentelemetry-collector)를 사용한다. [Helm 차트](/docs/platforms/kubernetes/helm/)로 오퍼레이터를 설치하면 [`opentelemetry-collector-k8s` 이미지](https://github.com/open-telemetry/opentelemetry-collector-releases/pkgs/container/opentelemetry-collector-releases%2Fopentelemetry-collector-k8s)를 사용한다. 이 릴리스에 없는 컴포넌트가 필요하면 [자체 컬렉터를 빌드](/docs/collector/extend/ocb/)해야 할 수 있다.
:::

더 많은 구성 옵션과 OpenTelemetry 계측 라이브러리를 사용한 워크로드 자동 계측 주입 설정은 [Kubernetes용 OpenTelemetry Operator](https://github.com/open-telemetry/opentelemetry-operator/blob/main/README.md)를 참고한다.
