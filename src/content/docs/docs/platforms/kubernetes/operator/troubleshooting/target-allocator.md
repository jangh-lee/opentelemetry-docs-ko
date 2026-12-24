---
title: Target Allocator
---

[OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)에서 [Target Allocator](/docs/platforms/kubernetes/operator/target-allocator/) 서비스 디스커버리를 활성화했는데 Target Allocator가 스크레이프 타깃을 검색하지 못한다면, 상황을 파악하고 정상 동작을 복구하는 데 도움이 되는 몇 가지 문제 해결 단계가 있다.

## 문제 해결 단계

### 모든 리소스를 쿠버네티스에 배포했는가?

첫 단계로 관련 리소스를 모두 쿠버네티스 클러스터에 배포했는지 확인한다.

<a id="do-you-know-if-metrics-are-actually-being-scraped"></a>

### 메트릭이 실제로 스크레이프되고 있는지 아는가?

모든 리소스를 쿠버네티스에 배포한 뒤, Target Allocator가 [`ServiceMonitor`](https://prometheus-operator.dev/docs/getting-started/design/#servicemonitor)나 [PodMonitor](https://prometheus-operator.dev/docs/developer/getting-started/#using-podmonitors)에서 스크레이프 타깃을 검색하는지 확인한다.

다음과 같은 `ServiceMonitor` 정의가 있다고 하자.

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: sm-example
  namespace: opentelemetry
  labels:
    app.kubernetes.io/name: py-prometheus-app
    release: prometheus
spec:
  selector:
    matchLabels:
      app: my-app
  namespaceSelector:
    matchNames:
      - opentelemetry
  endpoints:
    - port: prom
      path: /metrics
    - port: py-client-port
      interval: 15s
    - port: py-server-port
```

그리고 다음 `Service` 정의가 있다.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: py-prometheus-app
  namespace: opentelemetry
  labels:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
spec:
  selector:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
  ports:
    - name: prom
      port: 8080
```

그리고 다음 `OpenTelemetryCollector` 정의가 있다.

```yaml
apiVersion: opentelemetry.io/v1beta1
kind: OpenTelemetryCollector
metadata:
  name: otelcol
  namespace: opentelemetry
spec:
  mode: statefulset
  targetAllocator:
    enabled: true
    serviceAccount: opentelemetry-targetallocator-sa
    prometheusCR:
      enabled: true
      podMonitorSelector: {}
      serviceMonitorSelector: {}
  config:
    receivers:
      otlp:
        protocols:
          grpc: {}
          http: {}
      prometheus:
        config:
          scrape_configs:
            - job_name: 'otel-collector'
              scrape_interval: 10s
              static_configs:
                - targets: ['0.0.0.0:8888']
    exporters:
      debug:
        verbosity: detailed

    service:
      pipelines:
        traces:
          receivers: [otlp]
          exporters: [debug]
        metrics:
          receivers: [otlp, prometheus]
          exporters: [debug]
        logs:
          receivers: [otlp]
          exporters: [debug]
```

먼저 Target Allocator 서비스를 노출할 수 있도록 쿠버네티스에서 `port-forward`를 설정한다.

```shell
kubectl port-forward svc/otelcol-targetallocator -n opentelemetry 8080:80
```

여기서 `otelcol-targetallocator`는 `OpenTelemetryCollector` CR의 `metadata.name` 값에 `-targetallocator` 접미사를 붙인 것이고, `opentelemetry`는 `OpenTelemetryCollector` CR이 배포된 네임스페이스다.

:::tip
서비스 이름은 다음을 실행해서도 얻을 수 있다.

```shell
kubectl get svc -l app.kubernetes.io/component=opentelemetry-targetallocator -n <namespace>
```
:::

다음으로 Target Allocator에 등록된 잡 목록을 가져온다.

```shell
curl localhost:8080/jobs | jq
```

출력 예시는 다음과 비슷해야 한다.

```json
{
  "serviceMonitor/opentelemetry/sm-example/1": {
    "_link": "/jobs/serviceMonitor%2Fopentelemetry%2Fsm-example%2F1/targets"
  },
  "serviceMonitor/opentelemetry/sm-example/2": {
    "_link": "/jobs/serviceMonitor%2Fopentelemetry%2Fsm-example%2F2/targets"
  },
  "otel-collector": {
    "_link": "/jobs/otel-collector/targets"
  },
  "serviceMonitor/opentelemetry/sm-example/0": {
    "_link": "/jobs/serviceMonitor%2Fopentelemetry%2Fsm-example%2F0/targets"
  },
  "podMonitor/opentelemetry/pm-example/0": {
    "_link": "/jobs/podMonitor%2Fopentelemetry%2Fpm-example%2F0/targets"
  }
}
```

여기서 `serviceMonitor/opentelemetry/sm-example/0`은 `ServiceMonitor`가 선택한 `Service` 포트 중 하나를 나타낸다.

- `opentelemetry`는 `ServiceMonitor` 리소스가 있는 네임스페이스다.
- `sm-example`은 `ServiceMonitor`의 이름이다.
- `0`은 `ServiceMonitor`와 `Service` 사이에서 일치한 포트 엔드포인트 중 하나다.

마찬가지로 `PodMonitor`는 `curl` 출력에 `podMonitor/opentelemetry/pm-example/0`으로 나타난다.

이는 스크레이프 구성 디스커버리가 동작한다는 뜻이므로 좋은 신호다.

`otel-collector` 항목이 궁금할 수도 있다. 이 항목은 `OpenTelemetryCollector` 리소스(이름은 `otel-collector`)의 `spec.config.receivers.prometheusReceiver`에 자체 스크레이프가 활성화되어 있어서 나타난다.

```yaml
prometheus:
  config:
    scrape_configs:
      - job_name: 'otel-collector'
        scrape_interval: 10s
        static_configs:
          - targets: ['0.0.0.0:8888']
```

위 출력의 `_link` 값에 `curl`을 실행하면 `serviceMonitor/opentelemetry/sm-example/0`을 더 자세히 살펴보고 어떤 스크레이프 타깃이 선택되는지 확인할 수 있다.

```shell
curl localhost:8080/jobs/serviceMonitor%2Fopentelemetry%2Fsm-example%2F0/targets | jq
```

출력 예시:

```json
{
  "otelcol-collector-0": {
    "_link": "/jobs/serviceMonitor%2Fopentelemetry%2Fsm-example%2F0/targets?collector_id=otelcol-collector-0",
    "targets": [
      {
        "targets": ["10.244.0.11:8080"],
        "labels": {
          "__meta_kubernetes_endpointslice_port_name": "prom",
          "__meta_kubernetes_pod_labelpresent_app_kubernetes_io_name": "true",
          "__meta_kubernetes_endpointslice_port_protocol": "TCP",
          "__meta_kubernetes_endpointslice_address_target_name": "py-prometheus-app-575cfdd46-nfttj",
          "__meta_kubernetes_endpointslice_annotation_endpoints_kubernetes_io_last_change_trigger_time": "2024-06-21T20:01:37Z",
          "__meta_kubernetes_endpointslice_labelpresent_app_kubernetes_io_name": "true",
          "__meta_kubernetes_pod_name": "py-prometheus-app-575cfdd46-nfttj",
          "__meta_kubernetes_pod_controller_name": "py-prometheus-app-575cfdd46",
          "__meta_kubernetes_pod_label_app_kubernetes_io_name": "py-prometheus-app",
          "__meta_kubernetes_endpointslice_address_target_kind": "Pod",
          "__meta_kubernetes_pod_node_name": "otel-target-allocator-talk-control-plane",
          "__meta_kubernetes_pod_labelpresent_pod_template_hash": "true",
          "__meta_kubernetes_endpointslice_label_kubernetes_io_service_name": "py-prometheus-app",
          "__meta_kubernetes_endpointslice_annotationpresent_endpoints_kubernetes_io_last_change_trigger_time": "true",
          "__meta_kubernetes_service_name": "py-prometheus-app",
          "__meta_kubernetes_pod_ready": "true",
          "__meta_kubernetes_pod_labelpresent_app": "true",
          "__meta_kubernetes_pod_controller_kind": "ReplicaSet",
          "__meta_kubernetes_endpointslice_labelpresent_app": "true",
          "__meta_kubernetes_pod_container_image": "otel-target-allocator-talk:0.1.0-py-prometheus-app",
          "__address__": "10.244.0.11:8080",
          "__meta_kubernetes_service_label_app_kubernetes_io_name": "py-prometheus-app",
          "__meta_kubernetes_pod_uid": "495d47ee-9a0e-49df-9b41-fe9e6f70090b",
          "__meta_kubernetes_endpointslice_port": "8080",
          "__meta_kubernetes_endpointslice_label_endpointslice_kubernetes_io_managed_by": "endpointslice-controller.k8s.io",
          "__meta_kubernetes_endpointslice_label_app": "my-app",
          "__meta_kubernetes_service_labelpresent_app_kubernetes_io_name": "true",
          "__meta_kubernetes_pod_host_ip": "172.24.0.2",
          "__meta_kubernetes_namespace": "opentelemetry",
          "__meta_kubernetes_endpointslice_endpoint_conditions_serving": "true",
          "__meta_kubernetes_endpointslice_labelpresent_kubernetes_io_service_name": "true",
          "__meta_kubernetes_endpointslice_endpoint_conditions_ready": "true",
          "__meta_kubernetes_service_annotation_kubectl_kubernetes_io_last_applied_configuration": "{\"apiVersion\":\"v1\",\"kind\":\"Service\",\"metadata\":{\"annotations\":{},\"labels\":{\"app\":\"my-app\",\"app.kubernetes.io/name\":\"py-prometheus-app\"},\"name\":\"py-prometheus-app\",\"namespace\":\"opentelemetry\"},\"spec\":{\"ports\":[{\"name\":\"prom\",\"port\":8080}],\"selector\":{\"app\":\"my-app\",\"app.kubernetes.io/name\":\"py-prometheus-app\"}}}\n",
          "__meta_kubernetes_endpointslice_endpoint_conditions_terminating": "false",
          "__meta_kubernetes_pod_container_port_protocol": "TCP",
          "__meta_kubernetes_pod_phase": "Running",
          "__meta_kubernetes_pod_container_name": "my-app",
          "__meta_kubernetes_pod_container_port_name": "prom",
          "__meta_kubernetes_pod_ip": "10.244.0.11",
          "__meta_kubernetes_service_annotationpresent_kubectl_kubernetes_io_last_applied_configuration": "true",
          "__meta_kubernetes_service_labelpresent_app": "true",
          "__meta_kubernetes_endpointslice_address_type": "IPv4",
          "__meta_kubernetes_service_label_app": "my-app",
          "__meta_kubernetes_pod_label_app": "my-app",
          "__meta_kubernetes_pod_container_port_number": "8080",
          "__meta_kubernetes_endpointslice_name": "py-prometheus-app-bwbvn",
          "__meta_kubernetes_pod_label_pod_template_hash": "575cfdd46",
          "__meta_kubernetes_endpointslice_endpoint_node_name": "otel-target-allocator-talk-control-plane",
          "__meta_kubernetes_endpointslice_labelpresent_endpointslice_kubernetes_io_managed_by": "true",
          "__meta_kubernetes_endpointslice_label_app_kubernetes_io_name": "py-prometheus-app"
        }
      }
    ]
  }
}
```

위 출력의 `_link` 필드에 있는 쿼리 파라미터 `collector_id`는 이 타깃들이 `otelcol-collector-0`(`OpenTelemetryCollector` 리소스용으로 생성된 `StatefulSet`의 이름)에 해당함을 나타낸다.

:::note
`/jobs` 엔드포인트의 자세한 내용은 [Target Allocator readme](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/target-allocator/README.md#endpoints)를 참고한다.
:::

### Target Allocator가 활성화되어 있는가? Prometheus 서비스 디스커버리가 활성화되어 있는가?

위의 `curl` 명령에서 예상한 `ServiceMonitor`와 `PodMonitor` 목록이 보이지 않으면, 해당 값을 채우는 기능이 켜져 있는지 확인해야 한다.

`OpenTelemetryCollector` CR에 `targetAllocator` 섹션을 넣었다고 해서 활성화되는 것은 아니라는 점을 기억한다. 명시적으로 활성화해야 한다. 또한 [Prometheus 서비스 디스커버리](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/target-allocator/README.md#discovery-of-prometheus-custom-resources)를 사용하려면 이것도 명시적으로 활성화해야 한다.

- `spec.targetAllocator.enabled`를 `true`로 설정한다
- `spec.targetAllocator.prometheusCR.enabled`를 `true`로 설정한다

그러면 `OpenTelemetryCollector` 리소스는 다음과 같다.

```yaml
apiVersion: opentelemetry.io/v1beta1
kind: OpenTelemetryCollector
metadata:
  name: otelcol
  namespace: opentelemetry
spec:
  mode: statefulset
  targetAllocator:
    enabled: true
    serviceAccount: opentelemetry-targetallocator-sa
    prometheusCR:
      enabled: true
```

전체 `OpenTelemetryCollector` [리소스 정의는 "메트릭이 실제로 스크레이프되고 있는지 아는가?"](#do-you-know-if-metrics-are-actually-being-scraped)를 참고한다.

<a id="did-you-configure-a-servicemonitor-or-podmonitor-selector"></a>

### ServiceMonitor(또는 PodMonitor) 셀렉터를 구성했는가?

[`ServiceMonitor`](https://observability.thomasriley.co.uk/prometheus/configuring-prometheus/using-service-monitors/) 셀렉터를 구성했다면, Target Allocator는 `metadata.label`이 [`serviceMonitorSelector`](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/api/targetallocators.md#targetallocatorspecprometheuscrservicemonitorselector)의 값과 일치하는 `ServiceMonitors`만 찾는다.

다음 예제처럼 Target Allocator에 [`serviceMonitorSelector`](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/api/targetallocators.md#targetallocatorspecprometheuscrservicemonitorselector)를 구성했다고 하자.

```yaml
apiVersion: opentelemetry.io/v1beta1
kind: OpenTelemetryCollector
metadata:
  name: otelcol
  namespace: opentelemetry
spec:
  mode: statefulset
  targetAllocator:
    enabled: true
    serviceAccount: opentelemetry-targetallocator-sa
    prometheusCR:
      enabled: true
      serviceMonitorSelector:
        matchLabels:
          app: my-app
```

`spec.targetAllocator.prometheusCR.serviceMonitorSelector.matchLabels` 값을 `app: my-app`으로 설정하면, `ServiceMonitor` 리소스의 `metadata.labels`에도 같은 값이 있어야 한다.

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: sm-example
  labels:
    app: my-app
    release: prometheus
spec:
```

전체 `ServiceMonitor` [리소스 정의는 "메트릭이 실제로 스크레이프되고 있는지 아는가?"](#do-you-know-if-metrics-are-actually-being-scraped)를 참고한다.

이 경우 `OpenTelemetryCollector` 리소스의 `prometheusCR.serviceMonitorSelector.matchLabels`는 앞 예제에서 본 것처럼 `app: my-app` 레이블이 있는 `ServiceMonitors`만 찾는다.

`ServiceMonitor` 리소스에 이 레이블이 없으면 Target Allocator는 해당 `ServiceMonitor`에서 스크레이프 타깃을 검색하지 못한다.

:::tip
[PodMonitor](https://prometheus-operator.dev/docs/developer/getting-started/#using-podmonitors)를 사용하는 경우에도 마찬가지다. 이때는 `serviceMonitorSelector` 대신 [`podMonitorSelector`][]를 사용한다.
:::

### serviceMonitorSelector 및/또는 podMonitorSelector 구성을 아예 생략했는가?

["ServiceMonitor 또는 PodMonitor 셀렉터를 구성했는가"](#did-you-configure-a-servicemonitor-or-podmonitor-selector)에서 설명했듯이, `serviceMonitorSelector`와 `podMonitorSelector`에 일치하지 않는 값을 설정하면 Target Allocator는 각각 `ServiceMonitors`와 `PodMonitors`에서 스크레이프 타깃을 검색하지 못한다.

마찬가지로 `OpenTelemetryCollector` CR의 [`v1beta1`](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/api/opentelemetrycollectors.md#opentelemetryiov1beta1)에서 이 구성을 아예 생략해도 Target Allocator는 `ServiceMonitors`와 `PodMonitors`에서 스크레이프 타깃을 검색하지 못한다.

`OpenTelemetryOperator`의 `v1beta1`부터는 사용할 생각이 없더라도 `serviceMonitorSelector`와 `podMonitorSelector`를 다음처럼 반드시 포함해야 한다.

```yaml
prometheusCR:
  enabled: true
  podMonitorSelector: {}
  serviceMonitorSelector: {}
```

이 구성은 모든 `PodMonitor` 및 `ServiceMonitor` 리소스와 일치한다는 뜻이다. [전체 OpenTelemetryCollector 정의는 "메트릭이 실제로 스크레이프되고 있는지 아는가?"](#do-you-know-if-metrics-are-actually-being-scraped)를 참고한다.

### ServiceMonitor와 Service(또는 PodMonitor와 Pod)의 레이블, 네임스페이스, 포트가 일치하는가?

`ServiceMonitor`는 다음 항목이 일치하는 쿠버네티스 [서비스](https://kubernetes.io/docs/concepts/services-networking/service/)를 선택하도록 구성된다.

- 레이블
- 네임스페이스(선택 사항)
- 포트(엔드포인트)

다음과 같은 `ServiceMonitor`가 있다고 하자.

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: sm-example
  labels:
    app: my-app
    release: prometheus
spec:
  selector:
    matchLabels:
      app: my-app
  namespaceSelector:
    matchNames:
      - opentelemetry
  endpoints:
    - port: prom
      path: /metrics
    - port: py-client-port
      interval: 15s
    - port: py-server-port
```

앞의 `ServiceMonitor`는 다음 조건을 갖춘 서비스를 찾는다.

- `app: my-app` 레이블이 있다
- `opentelemetry`라는 네임스페이스에 있다
- `prom`, `py-client-port` _또는_ `py-server-port`라는 이름의 포트가 있다

예를 들어 다음 `Service` 리소스는 위 기준에 맞으므로 `ServiceMonitor`가 선택한다.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: py-prometheus-app
  namespace: opentelemetry
  labels:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
spec:
  selector:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
  ports:
    - name: prom
      port: 8080
```

다음 `Service` 리소스는 선택되지 않는다. `ServiceMonitor`는 `prom`, `py-client-port` _또는_ `py-server-port`라는 이름의 포트를 찾는데, 이 서비스의 포트 이름은 `bleh`이기 때문이다.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: py-prometheus-app
  namespace: opentelemetry
  labels:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
spec:
  selector:
    app: my-app
    app.kubernetes.io/name: py-prometheus-app
  ports:
    - name: bleh
      port: 8080
```

:::tip
`PodMonitor`를 사용하는 경우에도 동일하게 적용된다. 다만 레이블, 네임스페이스, 이름 있는 포트가 일치하는 쿠버네티스 파드를 선택한다.
:::
