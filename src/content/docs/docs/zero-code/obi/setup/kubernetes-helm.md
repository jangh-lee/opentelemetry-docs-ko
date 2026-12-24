---
title: Helm으로 Kubernetes에 OBI 배포
description: Kubernetes에 OBI를 Helm 차트로 배포하는 방법을 알아본다.
sidebar:
  label: Helm 차트
---

:::note
다양한 Helm 구성 옵션은 [OBI Helm 차트 문서](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-ebpf-instrumentation)를 확인하거나 [Artifact Hub](https://artifacthub.io/packages/helm/opentelemetry-helm/opentelemetry-ebpf-instrumentation)에서 차트를 살펴본다. 상세한 구성 파라미터는 [values.yaml](https://github.com/open-telemetry/opentelemetry-helm-charts/blob/main/charts/opentelemetry-ebpf-instrumentation/values.yaml) 파일을 참고한다.
:::

목차:

- [Helm으로 OBI 배포](#deploying-obi-from-helm)
- [OBI 구성](#configuring-obi)
- [OBI 메타데이터 구성](#configuring-obi-metadata)
- [k8s-cache로 Kubernetes 메타데이터 중앙화](#centralizing-kubernetes-metadata-with-k8s-cache)
- [Helm 구성에 시크릿 제공](#providing-secrets-to-the-helm-configuration)

<a id="deploying-obi-from-helm"></a>

## Helm으로 OBI 배포

먼저 OpenTelemetry Helm 리포지터리를 Helm에 추가해야 한다.

```sh
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```

다음 명령은 `obi` 네임스페이스에 기본 구성으로 OBI DaemonSet을 배포한다.

```sh
helm install obi -n obi --create-namespace open-telemetry/opentelemetry-ebpf-instrumentation
```

기본 OBI 구성은 다음과 같다.

- 파드 HTTP 포트 `9090`의 `/metrics` 경로에서 Prometheus 메트릭으로 메트릭을
  내보낸다.
- 클러스터의 모든 애플리케이션을 계측하려고 시도한다.
- 애플리케이션 수준 메트릭만 제공하며
  [네트워크 수준 메트릭](/docs/zero-code/obi/network/)은 기본적으로 제외한다
- `k8s.namespace.name`이나 `k8s.pod.name` 같은 Kubernetes 메타데이터 레이블을
  메트릭에 덧붙이도록 OBI를 구성한다

<a id="configuring-obi"></a>

## OBI 구성

OBI의 기본 구성을 재정의하고 싶을 수 있다. 예를 들어 메트릭과 스팬을 Prometheus 대신 OpenTelemetry로 내보내거나, 계측할 서비스 수를 제한하는 경우이다.

기본 [OBI 구성 옵션](/docs/zero-code/obi/configure/)을 원하는 값으로 재정의할 수 있다.

예를 들어 사용자 정의 구성을 담은 `helm-obi.yml` 파일을 만든다.

```yaml
config:
  data:
    # 실제 OBI 구성 파일의 내용
    discovery:
      instrument:
        - k8s_namespace: demo
        - k8s_namespace: blog
    routes:
      unmatched: heuristic
```

`config.data` 섹션에는 OBI 구성 파일이 들어가며, [OBI 구성 옵션 문서](/docs/zero-code/obi/configure/options/)에 설명되어 있다.

그런 다음 재정의한 구성을 `-f` 플래그로 `helm` 명령에 전달한다. 예:

```sh
helm install obi open-telemetry/opentelemetry-ebpf-instrumentation -f helm-obi.yml
```

OBI 차트를 이전에 배포했다면 다음과 같이 한다.

```sh
helm upgrade obi open-telemetry/opentelemetry-ebpf-instrumentation -f helm-obi.yml
```

<a id="configuring-obi-metadata"></a>

## OBI 메타데이터 구성

OBI가 Prometheus 익스포터로 데이터를 내보내면, Prometheus 스크레이퍼가 발견할 수 있도록 OBI 파드 어노테이션을 재정의해야 할 수 있다. 예시 `helm-obi.yml` 파일에 다음 섹션을 추가할 수 있다.

```yaml
podAnnotations:
  prometheus.io/scrape: 'true'
  prometheus.io/path: '/metrics'
  prometheus.io/port: '9090'
```

마찬가지로 Helm 차트에서는 서비스 어카운트, 클러스터 롤, 보안 컨텍스트 등 OBI 배포에 관련된 여러 리소스의 이름, 레이블, 어노테이션을 재정의할 수 있다. 다양한 구성 옵션은 [OBI Helm 차트 문서](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-ebpf-instrumentation)에 설명되어 있다.

<a id="centralizing-kubernetes-metadata-with-k8s-cache"></a>

## k8s-cache로 Kubernetes 메타데이터 중앙화

기본적으로 각 OBI 파드는 로컬 노드뿐 아니라 K8s 클러스터 전체의 파드, 노드, 서비스 메타데이터를 감시하기 위해 Kubernetes API 서버에 자체 연결을 연다. 이는 요청의 송신지뿐 아니라 수신지 정보도 보강하기 위해서이다(예: 아웃바운드 HTTP 요청에 [peer](/docs/specs/semconv/registry/service/#service.peer.name) 속성을 추가하려고 서비스 이름을 가져오거나, [서비스 그래프](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/servicegraphconnector) 메트릭의 수신지를 파악한다). 대규모 클러스터에서 각 OBI 파드가 K8s 클러스터 전체 메타데이터를 조회하면 API 서버에 과부하를 주고 클러스터 전체에 영향을 줄 수 있다.

이를 피하기 위해 OBI Helm 차트는 `k8s-cache`라는 작은 보조 서비스를 배포할 수 있다. 캐시는 모든 OBI 파드를 대신해 Kubernetes API를 한 번만 감시하고 gRPC로 메타데이터를 스트리밍한다. 그러면 API 서버로 가는 OBI의 파드별 인포머 트래픽이 없어져 API 부하가 크게 줄어든다.

활성화하려면 `helm-obi.yml`에서 `k8sCache.replicas`를 0이 아닌 값으로 설정한다.

```yaml
k8sCache:
  replicas: 1
```

대개 레플리카 하나면 충분하다. 고가용성이 필요하거나 클러스터가 매우 크면 레플리카 수를 늘린다. OBI 파드는 캐시 `Service`를 통해 레플리카에 부하를 분산하며, 장애가 나면 정상 레플리카에 다시 연결한다.

`k8sCache.replicas`가 `0`(기본값)이면 캐시를 배포하지 않으며 각 OBI 파드는 자체 로컬 인포머를 사용한다.

`k8s-cache`가 무엇이고 언제 사용하는지는 [Kubernetes 설정 가이드](/docs/zero-code/obi/setup/kubernetes/#centralizing-kubernetes-metadata-with-k8s-cache)를 참고한다. 캐시 구성 옵션은 [Kubernetes 데코레이터](/docs/zero-code/obi/configure/metrics-traces-attributes/#kubernetes-decorator)를 참고한다.

<a id="providing-secrets-to-the-helm-configuration"></a>

## Helm 구성에 시크릿 제공

OpenTelemetry 엔드포인트를 통해 메트릭과 트레이스를 옵저버빌리티 백엔드에 직접 전송하면, `OTEL_EXPORTER_OTLP_HEADERS` 환경 변수로 자격 증명을 제공해야 할 수 있다.

이런 값은 Kubernetes 시크릿(Secret)에 저장한 뒤 Helm 구성에서 이를 참조하는 환경 변수를 지정하는 방법을 권장한다.

예를 들어 다음 시크릿을 배포한다.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: obi-secret
type: Opaque
stringData:
  otlp-headers: 'Authorization=Basic ....'
```

그런 다음 `helm-config.yml` 파일의 `envValueFrom` 섹션에서 이를 참조한다.

```yaml
env:
  OTEL_EXPORTER_OTLP_ENDPOINT: '<...your OTLP endpoint URL...>'
envValueFrom:
  OTEL_EXPORTER_OTLP_HEADERS:
    secretKeyRef:
      key: otlp-headers
      name: obi-secret
```
