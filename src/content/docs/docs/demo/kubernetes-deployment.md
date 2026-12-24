---
title: Kubernetes 배포
sidebar:
  label: 쿠버네티스
---

데모를 기존 Kubernetes 클러스터에 배포할 수 있도록 [OpenTelemetry Demo Helm 차트](/docs/platforms/kubernetes/helm/demo/)를 제공한다.

차트를 사용하려면 [Helm](https://helm.sh)을 설치해야 한다. 시작하려면 Helm [문서](https://helm.sh/docs/)를 참고한다.

## 사전 요구 사항

- Kubernetes 1.24+
- 애플리케이션용 여유 RAM 6 GB
- Helm 3.14+(Helm 설치 방식만 해당)

## Helm으로 설치

OpenTelemetry Helm 리포지터리를 추가한다.

```shell
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```

릴리스 이름 my-otel-demo로 차트를 설치하려면 다음 명령을 실행한다.

```shell
helm install my-otel-demo open-telemetry/opentelemetry-demo
```

:::note
OpenTelemetry Demo Helm 차트는 한 버전에서 다른 버전으로의 업그레이드를 지원하지 않는다. 차트를 업그레이드해야 한다면 먼저 기존 릴리스를 삭제한 다음 새 버전을 설치해야 한다.
:::

:::note
아래에 언급한 모든 사용 방법을 수행하려면 OpenTelemetry Demo Helm 차트 버전 0.11.0 이상이 필요하다.
:::

### Helm으로 Kubernetes 매니페스트 생성

다음 명령은 필요한 모든 리소스의 정의가 담긴 단일 Kubernetes 매니페스트 파일을 생성한다. 생성한 뒤 `kubectl apply -f opentelemetry-demo.yaml`로 이 매니페스트를 적용할 수 있다.

```shell
helm template opentelemetry-demo open-telemetry/opentelemetry-demo --namespace otel-demo > opentelemetry-demo.yaml
```

:::note
OpenTelemetry Demo Kubernetes 매니페스트는 한 버전에서 다른 버전으로의 업그레이드를 지원하지 않는다. 데모를 업그레이드해야 한다면 먼저 기존 리소스를 삭제한 다음 새 버전을 설치해야 한다.
:::

## 데모 사용

데모 애플리케이션을 사용하려면 서비스를 Kubernetes 클러스터 밖으로 노출해야 한다. `kubectl port-forward` 명령을 사용하거나, 선택적으로 배포한 ingress 리소스와 함께 서비스 유형(예: LoadBalancer)을 구성해 로컬 시스템에 서비스를 노출할 수 있다.

### kubectl port-forward로 서비스 노출

frontend-proxy 서비스를 노출하려면 다음 명령을 사용한다(`default`는 Helm 차트 릴리스의 네임스페이스에 맞게 바꾼다).

```shell
kubectl --namespace default port-forward svc/frontend-proxy 8080:8080
```

:::note
`kubectl port-forward`는 프로세스가 종료될 때까지 포트를 프록시한다. `kubectl port-forward`를 사용할 때마다 별도의 터미널 세션을 만들어야 할 수 있으며, 끝나면 <kbd>Ctrl-C</kbd>로 프로세스를 종료한다.
:::

frontend-proxy 포트 포워딩을 설정하면 다음에 접근할 수 있다.

- 웹 스토어: <http://localhost:8080/>
- Grafana: <http://localhost:8080/grafana/>
- Load Generator UI: <http://localhost:8080/loadgen/>
- Jaeger UI: <http://localhost:8080/jaeger/ui/>
- Flagd configurator UI: <http://localhost:8080/feature>

### 서비스 또는 ingress 구성으로 데모 컴포넌트 노출

:::note
추가 구성 옵션을 지정하려면 Helm 차트를 설치할 때 values 파일을 사용하는 것을 권장한다.
:::

#### ingress 리소스 구성

:::note
Kubernetes 클러스터에 LoadBalancer 서비스 유형이나 ingress 리소스를 활성화하는 데 필요한 인프라 컴포넌트가 없을 수 있다. 이 구성 옵션을 사용하기 전에 클러스터가 제대로 지원하는지 확인한다.
:::

각 데모 컴포넌트(예: frontend-proxy)는 Kubernetes 서비스 유형을 구성하는 방법을 제공한다. 기본적으로는 생성되지 않지만, 각 컴포넌트의 `ingress` 속성으로 활성화하고 구성할 수 있다.

frontend-proxy 컴포넌트가 ingress 리소스를 사용하도록 구성하려면 values 파일에 다음을 지정한다.

```yaml
components:
  frontend-proxy:
    ingress:
      enabled: true
      annotations: {}
      hosts:
        - host: otel-demo.my-domain.com
          paths:
            - path: /
              pathType: Prefix
              port: 8080
```

일부 ingress 컨트롤러는 특별한 어노테이션이나 서비스 유형이 필요하다. 자세한 내용은 사용하는 ingress 컨트롤러 문서를 참고한다.

#### 서비스 유형 구성

각 데모 컴포넌트(예: frontend-proxy)는 Kubernetes 서비스 유형을 구성하는 방법을 제공한다. 기본값은 `ClusterIP`이지만 각 컴포넌트의 `service.type` 속성으로 바꿀 수 있다.

frontend-proxy 컴포넌트가 LoadBalancer 서비스 유형을 사용하도록 구성하려면 values 파일에 다음을 지정한다.

```yaml
components:
  frontend-proxy:
    service:
      type: LoadBalancer
```

#### 브라우저 텔레메트리 구성

브라우저의 스팬과 로그를 제대로 수집하려면 OpenTelemetry 컬렉터가 노출된 위치도 지정해야 한다. frontend-proxy는 경로 접두사 `/otlp-http`로 컬렉터에 대한 라우트를 정의한다. frontend 컴포넌트에 다음 환경 변수를 설정해 컬렉터 엔드포인트를 구성할 수 있다.

```yaml
components:
  frontend:
    envOverrides:
      - name: PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT
        value: http://otel-demo.my-domain.com/otlp-http/v1/traces
      - name: PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT
        value: http://otel-demo.my-domain.com/otlp-http/v1/logs
```

## 자체 백엔드 사용

이미 가진 옵저버빌리티 백엔드(예: 기존 Jaeger, Zipkin 인스턴스나 [원하는 벤더](/ecosystem/vendors/))의 데모 애플리케이션으로 웹 스토어를 사용하고 싶을 수 있다.

OpenTelemetry 컬렉터의 구성은 Helm 차트에 노출되어 있다. 추가하는 내용은 기본 구성에 병합된다.

사용자 정의 파일(예: `my-values-file.yaml`)을 만들어 원하는 파이프라인에 자신의 익스포터를 추가할 수 있다.

```yaml
opentelemetry-collector:
  config:
    exporters:
      otlphttp/example:
        endpoint: <your-endpoint-url>

    service:
      pipelines:
        traces:
          exporters: [spanmetrics, otlphttp/example]
```

:::note
Helm에서 YAML 값을 병합할 때 객체는 병합되고 배열은 대체된다. `traces` 파이프라인의 익스포터 배열을 재정의한다면 `spanmetrics` 익스포터를 반드시 포함해야 한다. 이 익스포터를 넣지 않으면 오류가 발생한다.
:::

벤더 백엔드는 인증을 위한 추가 파라미터가 필요할 수 있으므로 해당 벤더 문서를 확인한다. 일부 백엔드는 다른 익스포터가 필요하며, 해당 익스포터와 문서는 [opentelemetry-collector-contrib/exporter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter)에서 찾을 수 있다.

사용자 정의 `my-values-file.yaml` values 파일로 Helm 차트를 설치하려면 다음과 같이 한다.

```shell
helm install my-otel-demo open-telemetry/opentelemetry-demo --values my-values-file.yaml
```
