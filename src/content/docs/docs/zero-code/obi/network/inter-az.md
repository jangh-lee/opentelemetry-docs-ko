---
title: 클라우드 가용 영역 간 트래픽 측정
description: 서로 다른 클라우드 가용 영역 사이의 네트워크 트래픽을 측정하는 방법
---

:::note
이 기능은 현재 Kubernetes 클러스터에서만 사용할 수 있다.
:::

클라우드 가용 영역 사이의 트래픽에는 추가 비용이 들 수 있다. OBI는 일반 네트워크 메트릭에 `src.zone`과 `dst.zone` 속성을 추가하거나, 별도의 `obi.network.inter.zone.bytes`(OTel) / `obi_network_inter_zone_bytes_total`(Prometheus) 메트릭을 제공해 이를 측정할 수 있다.

## 일반 네트워크 메트릭에 `src.zone`과 `dst.zone` 속성 추가

송신지와 수신지 가용 영역 속성은 OBI에서 기본적으로 비활성화되어 있다. 활성화하려면 OBI YAML 구성의 포함할 네트워크 속성 목록에 명시적으로 추가한다.

```yaml
attributes:
  select:
    obi_network_flow_bytes:
      include:
        - k8s.src.owner.name
        - k8s.src.namespace
        - k8s.dst.owner.name
        - k8s.dst.namespace
        - k8s.cluster.name
        - src.zone
        - dst.zone
```

이 구성을 사용하면 `src_zone`과 `dst_zone` 속성이 서로 다른 `obi_network_flow_bytes_total` 메트릭마다 영역 간 트래픽이 보인다.

영역 간 트래픽을 더 세밀하게(예: 송신/수신 파드나 노드 단위로) 측정해야 하는 경우, 영역 속성을 추가하면 같은 가용 영역 안의 트래픽에서도 메트릭의 카디널리티에 영향을 준다.

## `obi.network.inter.zone.bytes` 메트릭 사용

영역 간 트래픽에 별도 메트릭을 사용하면 `src.zone`과 `dst.zone` 속성을 일반 네트워크 메트릭에 추가하지 않으므로, 이 데이터를 수집할 때 메트릭 카디널리티에 미치는 영향이 줄어든다.

`obi.network.inter.zone.bytes` 메트릭을 활성화하려면 [OTEL_EBPF_METRICS_FEATURES](/docs/zero-code/obi/configure/export-data/) 구성 옵션이나 그에 해당하는 YAML 옵션에 `network_inter_zone` 옵션을 추가한다. 예를 들어 OBI가 OpenTelemetry로 메트릭을 내보내도록 구성된 경우는 다음과 같다.

```yaml
metrics:
  features:
    - network
    - network_inter_zone
```

## 영역 간 트래픽을 측정하는 PromQL 쿼리

`network`와 `network_inter_zone` 메트릭 패밀리가 모두 활성화되어 있다고 가정하면, 다음 PromQL 쿼리로 영역 간 트래픽을 측정할 수 있다.

전체 영역 간 트래픽 처리량:

```text
sum(rate(obi_network_inter_zone_bytes_total[$__rate_interval]))
```

송신 영역과 수신 영역별로 요약한 영역 간 트래픽 처리량:

```text
sum(rate(obi_network_inter_zone_bytes_total[$__rate_interval])) by(src_zone,dst_zone)
```

전체 동일 영역 트래픽 처리량:

```text
sum(rate(obi_network_flow_bytes_total[$__rate_interval]))
  - sum(rate(obi_network_inter_zone_bytes_total[$__rate_interval]))
```

전체 대비 영역 간 트래픽 비율:

```text
100 * sum(rate(obi_network_inter_zone_bytes_total[$__rate_interval]))
  / sum(rate(obi_network_flow_bytes_total[$__rate_interval]))
```
