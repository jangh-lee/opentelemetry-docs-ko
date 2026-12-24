---
title: 네트워크 메트릭
description: 지점 간 네트워크 메트릭을 관찰하도록 OBI를 구성한다.
sidebar:
  label: 네트워크
---

OpenTelemetry eBPF 계측은 서로 다른 엔드포인트 사이의 네트워크 메트릭을 제공하도록 구성할 수 있다. 예를 들면 물리 노드, 컨테이너, Kubernetes 파드, 서비스 사이 등이다.

## 시작하기

OBI 네트워크 메트릭을 시작하려면 [빠른 시작 설정 문서](/docs/zero-code/obi/network/quickstart/)를, 고급 구성은 [구성 문서](/docs/zero-code/obi/network/config/)를 참고한다.

## 네트워크 메트릭

OBI는 바이트 및 패킷 플로우 메트릭과 영역 간 바이트 메트릭을 제공한다.

**플로우 메트릭**: 애플리케이션 관점에서 서로 다른 엔드포인트 사이에 송수신한 바이트를 캡처한다.

- OpenTelemetry로 내보내면 `obi.network.flow.bytes`.
- Prometheus 엔드포인트로 내보내면 `obi_network_flow_bytes_total`.
- 활성화하려면
  [OTEL_EBPF_METRICS_FEATURES](/docs/zero-code/obi/configure/export-data/) 구성 옵션에 `network` 옵션을
  추가한다.

**플로우 패킷 메트릭**: 엔드포인트 사이에 송수신한 패킷 수를 센다.

- OpenTelemetry로 내보내면 `obi.network.flow.packets`.
- Prometheus 엔드포인트로 내보내면 `obi_network_flow_packets_total`.
- 활성화하려면
  [OTEL_EBPF_METRICS_FEATURES](/docs/zero-code/obi/configure/export-data/)에 `network_flow_packets` 옵션을
  추가한다.

**영역 간 메트릭**: 애플리케이션 관점에서 서로 다른 가용 영역 사이에 송수신한 바이트를 캡처한다.

- OpenTelemetry로 내보내면 `obi.network.inter.zone.bytes`.
- Prometheus 엔드포인트로 내보내면 `obi_network_inter_zone_bytes_total`.
- 활성화하려면
  [OTEL_EBPF_METRICS_FEATURES](/docs/zero-code/obi/configure/export-data/) 구성 옵션에
  `network_inter_zone` 옵션을 추가한다.

:::note
메트릭은 호스트 관점에서 캡처하므로 네트워크 스택의 오버헤드(프로토콜 헤더 등)를 포함한다.
:::

기본적으로 네트워크 플로우 바이트에는 `direction`이 포함된다. Kubernetes 메타데이터가 활성화되면 `k8s.src.owner.name`, `k8s.src.owner.type`, `k8s.src.namespace`, `k8s.dst.owner.name`, `k8s.dst.owner.type`, `k8s.dst.namespace`, `k8s.cluster.name`도 포함된다.

영역 간 바이트 메트릭의 기본 속성은 `k8s.cluster.name`, `src.zone`, `dst.zone`이다.

## 메트릭 속성

네트워크 메트릭에는 다음 속성이 레이블로 붙는다.

| 속성 | 설명 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `direction` | 연결 기준 플로우 방향: `request`, `response`, `unknown` |
| `iface.direction` | 관찰한 네트워크 인터페이스 기준 `ingress` 또는 `egress` |
| `dst.address` | 수신지 IP 주소(egress는 원격, ingress는 로컬) |
| `dst.cidr` | 수신지 CIDR(구성한 경우) |
| `dst.name` | 수신지 서비스 이름(서비스 탐색에서 해석) |
| `dst.port` | 수신지 포트(egress는 원격, ingress는 로컬) |
| `dst.zone` / `dst_zone` | 수신지 클라우드 가용 영역 이름 |
| `iface` | 네트워크 인터페이스 이름 |
| `k8s.cluster.name` / `k8s_cluster_name` | Kubernetes 클러스터 이름. OBI는 노드 레이블, OpenShift 인프라 메타데이터, Google Cloud, Microsoft Azure, Amazon Web Services를 확인한다. 감지를 재정의하려면 `OTEL_EBPF_KUBE_CLUSTER_NAME`을 설정한다. |
| `k8s.dst.name` / `k8s_dst_name` | 수신지 파드 이름 |
| `k8s.dst.namespace` / `k8s_dst_namespace` | 수신지 네임스페이스 이름 |
| `k8s.dst.node.ip` / `k8s_dst_node_ip` | 수신지 노드 IP 주소 |
| `k8s.dst.node.name` / `k8s_dst_node_name` | 수신지 노드 이름 |
| `k8s.dst.owner.name` / `k8s_dst_owner_name` | 수신지 워크로드 소유자 이름 |
| `k8s.dst.owner.type` / `k8s_dst_owner_type` | 수신지 워크로드 소유자 타입: `replicaset`, `deployment`, `statefulset`, `daemonset`, `job`, `cronjob`, `node` |
| `k8s.dst.type` / `k8s_dst_type` | 수신지 워크로드 타입: `pod`, `replicaset`, `deployment`, `statefulset`, `daemonset`, `job`, `cronjob`, `node` |
| `k8s.src.name` / `k8s_src_name` | 송신지 파드 이름 |
| `k8s.src.namespace` / `k8s_src_namespace` | 송신지 네임스페이스 이름 |
| `k8s.src.node.ip` / `k8s_src_node_ip` | 송신지 노드 IP 주소 |
| `k8s.src.node.name` / `k8s_src_node_name` | 송신지 노드 이름 |
| `k8s.src.owner.name` / `k8s_src_owner_name` | 송신지 워크로드 소유자 이름 |
| `k8s.src.owner.type` / `k8s_src_owner_type` | 송신지 워크로드 소유자 타입: `replicaset`, `deployment`, `statefulset`, `daemonset`, `job`, `cronjob`, `node` |
| `k8s.src.type` / `k8s_src_type` | 송신지 워크로드 타입: `pod`, `replicaset`, `deployment`, `statefulset`, `daemonset`, `job`, `cronjob`, `node` |
| `network.protocol.name` / `network_protocol_name` | 네트워크 프로토콜 이름(예: `http`, `https`) |
| `network.type` / `network_type` | 네트워크 타입(예: `ipv4`, `ipv6`) |
| `obi.ip` / `obi_ip` | 메트릭을 생성한 OBI 인스턴스의 로컬 IP 주소 |
| `service.name` | 계측한 엔드포인트와 연결된 로컬 서비스 이름 |
| `service.namespace` | 계측한 엔드포인트와 연결된 로컬 서비스 네임스페이스 |
| `service.peer.name` | 수신지 엔드포인트와 연결된 원격 피어 서비스 이름 |
| `service.peer.namespace` | 수신지 엔드포인트와 연결된 원격 피어 서비스 네임스페이스 |
| `src.address` | 송신지 IP 주소(egress는 로컬, ingress는 원격) |
| `src.cidr` | 송신지 CIDR(구성한 경우) |
| `src.name` | 송신지 서비스 이름(서비스 탐색에서 해석) |
| `src.port` | 송신지 포트(egress는 로컬, ingress는 원격) |
| `src.zone` / `src_zone` | 송신지 클라우드 가용 영역 이름 |
| `transport`                                       | Transport protocol: `tcp`, `udp`                                                                                                                                                                             |

## 메트릭 축소

높은 카디널리티를 줄이려고 네트워크 메트릭은 프로세스 수준에서 사전 집계되어 메트릭 백엔드로 보내는 메트릭 수를 줄인다.

메트릭의 선택된 속성이 집계 키를 결정한다. OBI는 엔드포인트 주소와 포트를 비롯한 많은 고카디널리티 속성을 기본적으로 제외한다. 기본 선택은 [내보내는 메트릭](/docs/zero-code/obi/metrics/) 페이지를 참고한다. 추가 키는 `attributes.select`에서 구성한다.

예를 들어 네트워크 메트릭을 송신지와 수신지의 Kubernetes 소유자 이름 및 타입으로만 집계하려면 다음 구성을 사용한다. 이 구성은 `direction`을 포함한 기본 속성 선택을 대체한다.

```yaml
attributes:
  select:
    obi_network_flow_bytes:
      include:
        - k8s.src.owner.name
        - k8s.dst.owner.name
        - k8s.src.owner.type
        - k8s.dst.owner.type
```

그러면 대응하는 Prometheus 메트릭은 다음과 같다.

```text
obi_network_flow_bytes_total:
  k8s_src_owner_name="frontend"
  k8s_src_owner_type="deployment"
  k8s_dst_owner_name="backend"
  k8s_dst_owner_type="deployment"
```

이 예시는 `obi.network.flow.bytes`를 송신지와 수신지의 Kubernetes 소유자 이름 및 타입으로 집계한다. 기본 direction, namespace, cluster 레이블은 생략된다.

## CIDR 기반 메트릭

OBI가 메트릭을 CIDR 범위별로도 나누도록 구성할 수 있다. 클라우드 프로바이더 IP 범위 같은 특정 네트워크 범위의 트래픽이나 내부/외부 트래픽을 추적할 때 유용하다.

`network`의 `cidrs` YAML 하위 섹션(또는 `OTEL_EBPF_NETWORK_CIDRS` 환경 변수)은 CIDR 범위 목록과 대응하는 이름을 받는다. 예:

```yaml
network:
  cidrs:
    - cidr: 10.0.0.0/8
      name: 'cluster-internal'
    - cidr: 192.168.0.0/16
      name: 'private'
    - cidr: 172.16.0.0/12
      name: 'container-internal'
```

그러면 대응하는 Prometheus 메트릭은 다음과 같다.

```text
obi_network_flow_bytes_total:
  src_cidr="cluster-internal"
  dst_cidr="private"
```
