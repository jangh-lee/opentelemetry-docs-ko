---
title: 시작하기
---

이 페이지에서는 OpenTelemetry로 Kubernetes 클러스터 모니터링을 가장 빠르게 시작하는 방법을 안내한다. Kubernetes 클러스터, 노드, 파드, 컨테이너의 메트릭과 로그 수집, 그리고 OTLP 데이터를 내보내는 서비스를 클러스터에서 지원하게 하는 방법에 초점을 맞춘다.

Kubernetes에서 OpenTelemetry가 동작하는 모습을 보고 싶다면 [OpenTelemetry Demo](/docs/demo/kubernetes-deployment/)부터 시작하는 것이 가장 좋다. 이 데모는 OpenTelemetry 구현을 보여주기 위한 것이며, Kubernetes 자체를 모니터링하는 방법의 예시는 아니다. 이 연습을 마친 뒤 데모를 설치해 모든 모니터링이 실제 동작하는 워크로드에 어떻게 반응하는지 살펴보는 것도 재미있는 실험이 될 수 있다.

Prometheus에서 OpenTelemetry로 마이그레이션을 시작하려 하거나 OpenTelemetry 컬렉터로 Prometheus 메트릭을 수집하는 데 관심이 있다면 [Prometheus Receiver](/docs/platforms/kubernetes/collector/components/#prometheus-receiver)를 참고한다.

## 개요

Kubernetes는 여러 방식으로 중요한 텔레메트리를 많이 노출한다. 로그, 이벤트, 다양한 오브젝트의 메트릭, 워크로드가 생성하는 데이터가 있다.

이 모든 데이터를 수집하기 위해 [OpenTelemetry 컬렉터(Collector)](/docs/collector/)를 사용한다. 컬렉터에는 이 데이터를 효율적으로 수집하고 의미 있게 보강할 수 있는 다양한 도구가 있다.

모든 데이터를 수집하려면 컬렉터를 두 번 설치해야 한다. 하나는 [데몬셋](/docs/collector/deploy/agent/)으로, 다른 하나는 [디플로이먼트](/docs/collector/deploy/gateway/)로 설치한다. 데몬셋으로 설치한 컬렉터는 서비스가 내보내는 텔레메트리, 로그, 그리고 노드, 파드, 컨테이너의 메트릭을 수집한다. 디플로이먼트로 설치한 컬렉터는 클러스터 메트릭과 이벤트를 수집한다.

컬렉터 설치에는 [OpenTelemetry Collector Helm 차트](/docs/platforms/kubernetes/helm/collector/)를 사용한다. 이 차트에는 컬렉터 구성을 쉽게 해 주는 몇 가지 구성 옵션이 있다. Helm이 익숙하지 않다면 [Helm 프로젝트 사이트](https://helm.sh/)를 확인한다. Kubernetes 오퍼레이터를 사용하려면 [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)를 참고할 수 있지만, 이 가이드는 Helm 차트에 초점을 맞춘다.

## 준비

이 가이드는 [Kind 클러스터](https://kind.sigs.k8s.io/)를 사용한다고 가정하지만, 적합하다고 판단하는 Kubernetes 클러스터라면 무엇이든 사용해도 된다.

[Kind가 설치](https://kind.sigs.k8s.io/#installation-and-usage)되어 있다고 가정하고, 새 kind 클러스터를 만든다.

```sh
kind create cluster
```

[Helm이 설치](https://helm.sh/docs/intro/install/)되어 있다고 가정하고, 나중에 설치할 수 있도록 OpenTelemetry Collector Helm 차트를 추가한다.

```sh
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```

## 데몬셋 컬렉터

Kubernetes 텔레메트리 수집의 첫 단계는 OpenTelemetry 컬렉터의 데몬셋 인스턴스를 배포해 노드와 노드에서 실행되는 워크로드의 텔레메트리를 모으는 것이다. 데몬셋을 사용하면 이 컬렉터 인스턴스가 모든 노드에 설치되도록 보장할 수 있다. 데몬셋의 각 컬렉터 인스턴스는 자신이 실행되는 노드의 데이터만 수집한다.

이 컬렉터 인스턴스는 다음 컴포넌트를 사용한다.

- [OTLP Receiver](https://github.com/open-telemetry/opentelemetry-collector/tree/main/receiver/otlpreceiver):
  애플리케이션의 트레이스, 메트릭, 로그를 수집한다.
- [Kubernetes Attributes Processor](/docs/platforms/kubernetes/collector/components/#kubernetes-attributes-processor):
  들어오는 애플리케이션 텔레메트리에 Kubernetes 메타데이터를 추가한다.
- [Kubeletstats Receiver](/docs/platforms/kubernetes/collector/components/#kubeletstats-receiver):
  kubelet의 API 서버에서 노드, 파드, 컨테이너 메트릭을 가져온다.
- [Filelog Receiver](/docs/platforms/kubernetes/collector/components/#filelog-receiver):
  Kubernetes 로그와 stdout/stderr에 기록되는 애플리케이션 로그를 수집한다.

하나씩 살펴보자.

### OTLP Receiver

[OTLP Receiver](https://github.com/open-telemetry/opentelemetry-collector/tree/main/receiver/otlpreceiver)는 [OTLP 형식](/docs/specs/otel/protocol/)의 트레이스, 메트릭, 로그를 수집하는 가장 좋은 방법이다. 애플리케이션 텔레메트리를 다른 형식으로 내보낸다면 [컬렉터에 해당 리시버가 있을](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/receiver) 가능성이 높지만, 이 튜토리얼에서는 텔레메트리가 OTLP 형식이라고 가정한다.

필수는 아니지만, 노드에서 실행되는 애플리케이션이 같은 노드에서 실행되는 컬렉터로 트레이스, 메트릭, 로그를 내보내는 것이 일반적인 관행이다. 그러면 네트워크 상호작용이 단순해지고 `k8sattributes` 프로세서로 Kubernetes 메타데이터를 쉽게 연관 지을 수 있다.

### Kubernetes Attributes Processor

[Kubernetes Attributes Processor](/docs/platforms/kubernetes/collector/components/#kubernetes-attributes-processor)는 Kubernetes 파드에서 텔레메트리를 받는 모든 컬렉터에 강력히 권장하는 컴포넌트다. 이 프로세서는 Kubernetes 파드를 자동으로 발견하고 파드 이름이나 노드 이름 같은 메타데이터를 추출해, 추출한 메타데이터를 스팬, 메트릭, 로그에 리소스 속성으로 추가한다. Kubernetes Attributes Processor는 텔레메트리에 Kubernetes 컨텍스트를 추가하므로, 애플리케이션의 트레이스, 메트릭, 로그 시그널을 파드 메트릭과 트레이스 같은 Kubernetes 텔레메트리와 연관 지을 수 있다.

### Kubeletstats Receiver

[Kubeletstats Receiver](/docs/platforms/kubernetes/collector/components/#kubeletstats-receiver)는 노드 메트릭을 수집하는 리시버다. 컨테이너 메모리 사용량, 파드 CPU 사용량, 노드 네트워크 오류 같은 메트릭을 수집한다. 모든 텔레메트리에는 파드 이름이나 노드 이름 같은 Kubernetes 메타데이터가 포함된다. Kubernetes Attributes Processor를 사용하므로 애플리케이션의 트레이스, 메트릭, 로그를 Kubeletstats Receiver가 생성한 메트릭과 연관 지을 수 있다.

### Filelog Receiver

[Filelog Receiver](/docs/platforms/kubernetes/collector/components/#filelog-receiver)는 Kubernetes가 `/var/log/pods/*/*/*.log`에 기록하는 로그를 tail로 읽어 stdout/stderr에 기록된 로그를 수집한다. 대부분의 로그 tail 도구처럼 filelog 리시버는 필요한 대로 파일을 파싱할 수 있는 강력한 작업 집합을 제공한다.

언젠가 Filelog Receiver를 직접 구성해야 할 수도 있지만, 이 연습에서는 OpenTelemetry Helm 차트가 복잡한 구성을 모두 처리해 준다. 또한 파일 이름을 바탕으로 유용한 Kubernetes 메타데이터도 추출한다. Kubernetes Attributes Processor를 사용하므로 애플리케이션의 트레이스, 메트릭, 로그를 Filelog Receiver가 생성한 로그와 연관 지을 수 있다.

---

OpenTelemetry Collector Helm 차트를 사용하면 데몬셋으로 설치한 컬렉터에서 이 모든 컴포넌트를 쉽게 구성할 수 있다. RBAC, 마운트, 호스트 포트 같은 Kubernetes 관련 세부 사항도 모두 처리해 준다.

한 가지 주의할 점은 차트가 기본적으로는 데이터를 어떤 백엔드로도 보내지 않는다는 것이다. 원하는 백엔드에서 실제로 데이터를 사용하려면 익스포터를 직접 구성해야 한다.

다음 `values.yaml`을 사용한다.

```yaml
mode: daemonset

image:
  repository: otel/opentelemetry-collector-k8s

presets:
  # k8sattributesprocessor를 활성화하고 트레이스, 메트릭, 로그 파이프라인에 추가한다
  kubernetesAttributes:
    enabled: true
  # kubeletstatsreceiver를 활성화하고 메트릭 파이프라인에 추가한다
  kubeletMetrics:
    enabled: true
  # filelogreceiver를 활성화하고 로그 파이프라인에 추가한다
  logsCollection:
    enabled: true
## The chart only includes the debugexporter by default
## If you want to send your data somewhere you need to
## configure an exporter, such as the otlp exporter
# config:
#   exporters:
#     otlp:
#       endpoint: "<SOME BACKEND>"
#   service:
#     pipelines:
#       traces:
#         exporters: [ otlp ]
#       metrics:
#         exporters: [ otlp ]
#       logs:
#         exporters: [ otlp ]
```

이 `values.yaml`을 차트에 사용하려면 원하는 파일 위치에 저장한 다음 다음 명령을 실행해 차트를 설치한다.

```sh
helm install otel-collector open-telemetry/opentelemetry-collector --values <path where you saved the chart>
```

이제 클러스터에 OpenTelemetry 컬렉터가 데몬셋으로 설치되어 각 노드의 텔레메트리를 수집하고 있을 것이다!

## 디플로이먼트 컬렉터

Kubernetes 텔레메트리 수집의 다음 단계는 컬렉터의 디플로이먼트 인스턴스를 배포해 클러스터 전체의 텔레메트리를 모으는 것이다. 레플리카가 정확히 하나인 디플로이먼트를 사용하면 중복 데이터가 생기지 않는다.

이 컬렉터 인스턴스는 다음 컴포넌트를 사용한다.

- [Kubernetes Cluster Receiver](/docs/platforms/kubernetes/collector/components/#kubernetes-cluster-receiver):
  클러스터 수준 메트릭과 엔티티 이벤트를 수집한다.
- [Kubernetes Objects Receiver](/docs/platforms/kubernetes/collector/components/#kubernetes-objects-receiver):
  Kubernetes API 서버에서 이벤트 같은 오브젝트를 수집한다.

하나씩 살펴보자.

### Kubernetes Cluster Receiver

[Kubernetes Cluster Receiver](/docs/platforms/kubernetes/collector/components/#kubernetes-cluster-receiver)는 클러스터 전체 상태의 메트릭을 수집하는 컬렉터의 솔루션이다. 이 리시버는 노드 상태(condition), 파드 단계(phase), 컨테이너 재시작, 사용 가능한 디플로이먼트와 원하는 디플로이먼트 등의 메트릭을 수집할 수 있다.

### Kubernetes Objects Receiver

[Kubernetes Objects Receiver](/docs/platforms/kubernetes/collector/components/#kubernetes-objects-receiver)는 Kubernetes 오브젝트를 로그로 수집하는 컬렉터의 솔루션이다. 어떤 오브젝트든 수집할 수 있지만, 흔하고 중요한 유스케이스는 Kubernetes 이벤트 수집이다.

---

OpenTelemetry Collector Helm 차트는 디플로이먼트로 설치한 컬렉터에서 이 모든 컴포넌트의 구성을 간소화한다. RBAC, 마운트 같은 Kubernetes 관련 세부 사항도 모두 처리해 준다.

한 가지 주의할 점은 차트가 기본적으로는 데이터를 어떤 백엔드로도 보내지 않는다는 것이다. 원하는 백엔드에서 실제로 데이터를 사용하려면 익스포터를 직접 구성해야 한다.

다음 `values.yaml`을 사용한다.

```yaml
mode: deployment

image:
  repository: otel/opentelemetry-collector-k8s

# 이 컬렉터는 하나만 있어야 한다. 더 있으면 중복 데이터가 생긴다
replicaCount: 1

presets:
  # k8sclusterreceiver를 활성화하고 메트릭 파이프라인에 추가한다
  clusterMetrics:
    enabled: true
  # 이벤트만 수집하도록 k8sobjectsreceiver를 활성화하고 로그 파이프라인에 추가한다
  kubernetesEvents:
    enabled: true
## The chart only includes the debugexporter by default
## If you want to send your data somewhere you need to
## configure an exporter, such as the otlp exporter
# config:
# exporters:
#   otlp:
#     endpoint: "<SOME BACKEND>"
# service:
#   pipelines:
#     traces:
#       exporters: [ otlp ]
#     metrics:
#       exporters: [ otlp ]
#     logs:
#       exporters: [ otlp ]
```

이 `values.yaml`을 차트에 사용하려면 원하는 파일 위치에 저장한 다음 다음 명령을 실행해 차트를 설치한다.

```sh
helm install otel-collector-cluster open-telemetry/opentelemetry-collector --values <path where you saved the chart>
```

이제 클러스터에 디플로이먼트로 설치한 컬렉터가 실행되어 클러스터 메트릭과 이벤트를 수집하고 있을 것이다!
