---
title: OpenTelemetry Demo 차트
sidebar:
  label: Demo 차트
---

[OpenTelemetry Demo](/docs/demo/)는 실제에 가까운 환경에서 OpenTelemetry 구현을 보여주기 위한 마이크로서비스 기반 분산 시스템이다. 이 작업의 일환으로 OpenTelemetry 커뮤니티는 Kubernetes에 쉽게 설치할 수 있도록 [OpenTelemetry Demo Helm 차트](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-demo)를 만들었다.

## 구성

Demo Helm 차트의 기본 `values.yaml`은 바로 설치할 수 있는 상태다. 모든 컴포넌트는 성능을 최적화하도록 메모리 한도를 조정해 두었으므로, 클러스터가 충분히 크지 않으면 문제가 생길 수 있다. 전체 설치는 약 4기가바이트 메모리로 제한되지만 더 적게 사용할 수도 있다.

차트에서 사용할 수 있는 모든 구성 옵션(주석 포함)은 [`values.yaml` 파일](https://github.com/open-telemetry/opentelemetry-helm-charts/blob/main/charts/opentelemetry-demo/values.yaml)에서 볼 수 있으며, 자세한 설명은 [차트의 README](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-demo#chart-parameters)에서 확인할 수 있다.

## 설치

OpenTelemetry Helm 리포지터리를 추가한다.

```shell
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```

릴리스 이름 `my-otel-demo`로 차트를 설치하려면 다음 명령을 실행한다.

```sh
helm install my-otel-demo open-telemetry/opentelemetry-demo
```

설치한 뒤 다음 명령을 실행하면 모든 서비스를 Frontend 프록시(<http://localhost:8080>)를 통해 사용할 수 있다.

```sh
kubectl port-forward svc/my-otel-demo-frontendproxy 8080:8080
```

프록시를 노출하면 다음 경로에도 접속할 수 있다.

| 컴포넌트 | 경로 |
| ----------------- | --------------------------------- |
| Web store         | <http://localhost:8080>           |
| Grafana           | <http://localhost:8080/grafana>   |
| Feature Flags UI  | <http://localhost:8080/feature>   |
| Load Generator UI | <http://localhost:8080/loadgen>   |
| Jaeger UI         | <http://localhost:8080/jaeger/ui> |

웹 스토어의 스팬을 수집하려면 OpenTelemetry 컬렉터의 OTLP/HTTP 리시버를 노출해야 한다.

```sh
kubectl port-forward svc/my-otel-demo-otelcol 4318:4318
```

Kubernetes에서 데모를 사용하는 방법은 [Kubernetes 배포](/docs/demo/kubernetes-deployment/)를 참고한다.
