---
title: OBI 네트워크 메트릭 구성 옵션
description: OBI 네트워크 메트릭에 사용할 수 있는 구성 옵션을 알아본다
sidebar:
  label: 구성
---

네트워크 메트릭은 [OBI 구성 YAML 파일](/docs/zero-code/obi/configure/options/)의 `network` 속성이나 `OTEL_EBPF_NETWORK_` 접두사가 붙은 환경 변수 집합으로 구성한다.

YAML 예시:

```yaml
metrics:
  features: [network]
network:
  cidrs:
    - 10.10.0.0/24
    - 10.0.0.0/8
    - 10.30.0.0/16
attributes:
  kubernetes:
    enable: 'true'
  select:
    obi_network_flow_bytes:
      include:
        - k8s.src.owner.name
        - k8s.src.namespace
        - k8s.dst.owner.name
        - k8s.dst.namespace
        - src.cidr
        - dst.cidr
otel_metrics_export:
  endpoint: http://localhost:4318
```

OBI 구성에는 `network` YAML 섹션 외에 네트워크 메트릭을 내보낼 엔드포인트가 필요하다(앞의 예시에서는 `otel_metrics_export`이지만 [Prometheus 엔드포인트](/docs/zero-code/obi/configure/options/)도 받는다).

## 네트워크 메트릭 구성 속성

네트워크 메트릭을 활성화하려면 최상위 [메트릭 섹션](/docs/zero-code/obi/configure/export-data/#metrics-export-features)에 다음 `features` 중 하나를 추가한다.

- `network`는 `obi.network.flow.bytes` 메트릭을 활성화한다. 클러스터의 두
  엔드포인트 사이의 바이트 수이다
- `network_inter_zone`은 `obi.network.inter.zone.bytes` 메트릭을 활성화한다.
  클라우드 클러스터의 서로 다른 가용 영역 사이의 바이트 수이다

:::caution
`obi.network.inter.zone.bytes` 명세는 현재 실험적이며 Kubernetes 클러스터에서만 사용할 수 있다. 명세는 확정되지 않았으며, OBI의 향후 버전에서 호환성을 깨는 변경이 생길 수 있다.
:::

| YAML | 환경 변수 | 타입 | 기본값 |
| -------- | -------------------------- | ------ | --------------- |
| `source` | `OTEL_EBPF_NETWORK_SOURCE` | string | `socket_filter` |

OBI가 보고하는 네트워크 이벤트의 원천으로 사용할 Linux 커널 기능을 지정한다.

사용할 수 있는 옵션은 `tc`와 `socket_filter`이다.

이벤트 소스로 `tc`를 사용하면 OBI는 Linux Traffic Control의 ingress 및 egress 필터를 direct action 모드로 사용해 네트워크 이벤트를 캡처한다. 이 이벤트 소스 모드는 다른 eBPF 프로그램이 direct action 모드로 같은 Linux Traffic Control 인터페이스에 연결하지 않는다고 가정한다. 예를 들어 Cilium Kubernetes CNI도 같은 방식을 사용하므로, Kubernetes 클러스터에 Cilium CNI를 설치했다면 OBI가 `socket_filter` 모드로 네트워크 이벤트를 캡처하도록 구성한다.

이벤트 소스로 `socket_filter`를 사용하면 OBI는 eBPF Linux 소켓 필터를 설치해 네트워크 이벤트를 캡처한다. 이 모드는 Linux Traffic Control의 egress 및 ingress 필터를 사용하는 Cilium CNI나 다른 eBPF 프로그램과 충돌하지 않는다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ------- | ------------------------- | -------------------- | ------- |
| `cidrs` | `OTEL_EBPF_NETWORK_CIDRS` | list of CIDR strings | (empty) |

`src.address`와 `dst.address`에 각각 일치하는 항목을 `src.cidr`와 `dst.cidr` 속성으로 설정하는 데 쓰는 CIDR 목록이다.

이 속성은 송신지와 수신지 IP 주소에 따라 결정된다. IP 주소가 여기의 어떤 주소와도 일치하지 않으면 속성을 설정하지 않는다. IP 주소가 여러 CIDR 정의에 일치하면 플로우에 가장 좁은 CIDR을 덧붙인다. 따라서 `0.0.0.0/0` 항목을 추가해 다른 CIDR에 일치하지 않는 모든 트래픽을 묶어도 안전하다.

YAML에서 각 항목은 일반 CIDR 문자열이거나 `cidr` 필드와 `name` 필드가 있는 객체일 수 있다. `OTEL_EBPF_NETWORK_CIDRS` 환경 변수는 쉼표로 구분한 CIDR 문자열 목록만 받는다. 예:

```yaml
network:
  cidrs:
    - cidr: 10.0.0.0/8
      name: cluster-internal
    - 192.168.0.0/16
```

```sh
OTEL_EBPF_NETWORK_CIDRS=10.0.0.0/8,192.168.0.0/16
```

| YAML | 환경 변수 | 타입 | 기본값 |
| ---------- | ---------------------------- | ------ | --------- |
| `agent_ip` | `OTEL_EBPF_NETWORK_AGENT_IP` | string | (not set) |

각 메트릭에 보고되는 `obi.ip` 속성을 재정의할 수 있다. 설정하지 않으면 OBI는 지정한 네트워크 인터페이스(다음 속성 참고)에서 자신의 IP 주소를 자동으로 감지한다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ---------------- | ---------------------------------- | ------ | ---------- |
| `agent_ip_iface` | `OTEL_EBPF_NETWORK_AGENT_IP_IFACE` | string | `external` |

`obi.ip` 속성 값을 설정할 때 OBI가 자신의 IP 주소를 가져올 인터페이스를 지정한다. 허용 값은 `external`(기본값), `local`, `name:<interface name>`(예: `name:eth0`)이다.

`agent_ip` 구성 속성을 설정하면 이 속성은 효과가 없다.

| YAML | 환경 변수 | 타입 | 기본값 |
| --------------- | --------------------------------- | ------ | ------- |
| `agent_ip_type` | `OTEL_EBPF_NETWORK_AGENT_IP_TYPE` | string | `any`   |

OBI가 각 플로우의 `obi.ip` 필드에 보고할 IP 주소 종류(IPv4, IPv6, 둘 다)를 지정한다. 허용 값은 `any`(기본값), `ipv4`, `ipv6`이다. `agent_ip` 구성 속성을 설정하면 이 속성은 효과가 없다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ------------ | ------------------------------ | -------- | ------- |
| `interfaces` | `OTEL_EBPF_NETWORK_INTERFACES` | []string | (empty) |

플로우를 수집할 인터페이스 이름이다. 비어 있으면 OBI는 `excluded_interfaces`(아래 참고)에 나열한 것을 제외한 시스템의 모든 인터페이스를 가져온다. 항목을 슬래시로 감싸면(예: `/br-/`) 정규 표현식으로 일치시키고, 그렇지 않으면 대소문자를 구분하는 문자열로 일치시킨다.

이 속성을 환경 변수로 설정할 때는 각 항목을 쉼표로 구분해야 한다. 예:

```sh
OTEL_EBPF_NETWORK_INTERFACES=eth0,eth1,/^veth/
```

| YAML | 환경 변수 | 타입 | 기본값 |
| -------------------- | -------------------------------------- | -------- | ------- |
| `exclude_interfaces` | `OTEL_EBPF_NETWORK_EXCLUDE_INTERFACES` | []string | `lo`    |

네트워크 플로우 트레이싱에서 제외할 인터페이스 이름이다. 기본값: `lo`(루프백). 항목을 슬래시로 감싸면(예: `/br-/`) 정규 표현식으로 일치시키고, 그렇지 않으면 대소문자를 구분하는 문자열로 일치시킨다.

이 속성을 환경 변수로 설정할 때는 각 항목을 쉼표로 구분해야 한다. 예:

```sh
OTEL_EBPF_NETWORK_EXCLUDE_INTERFACES=lo,/^veth/
```

| YAML | 환경 변수 | 타입 | 기본값 |
| ----------- | ----------------------------- | -------- | ------- |
| `protocols` | `OTEL_EBPF_NETWORK_PROTOCOLS` | []string | (empty) |

설정하면 OBI는 보고된 인터넷 프로토콜이 이 목록에 없는 네트워크 플로우를 모두 버린다.

허용 값은 Linux의 [표준 정의 IP 프로토콜](https://elixir.bootlin.com/linux/v6.8.7/source/include/uapi/linux/in.h#L28) 열거형에 정의되어 있으며, 다음과 같다. `TCP`, `UDP`, `IP`, `ICMP`, `IGMP`, `IPIP`, `EGP`, `PUP`, `IDP`, `TP`, `DCCP`, `IPV6`, `RSVP`, `GRE`, `ESP`, `AH`, `MTP`, `BEETPH`, `ENCAP`, `PIM`, `COMP`, `L2TP`, `SCTP`, `UDPLITE`, `MPLS`, `ETHERNET`, `RAW`

| YAML | 환경 변수 | 타입 | 기본값 |
| ------------------- | ------------------------------------- | -------- | ------- |
| `exclude_protocols` | `OTEL_EBPF_NETWORK_EXCLUDE_PROTOCOLS` | []string | (empty) |

설정하면 OBI는 보고된 인터넷 프로토콜이 이 목록에 있는 네트워크 플로우를 모두 버린다.

`protocols`/`OTEL_EBPF_NETWORK_PROTOCOLS` 목록이 이미 설정되어 있으면 이 속성은 무시된다.

허용 값은 Linux의 [표준 정의 IP 프로토콜](https://elixir.bootlin.com/linux/v6.8.7/source/include/uapi/linux/in.h#L28) 열거형에 정의되어 있으며, 다음과 같다. `TCP`, `UDP`, `IP`, `ICMP`, `IGMP`, `IPIP`, `EGP`, `PUP`, `IDP`, `TP`, `DCCP`, `IPV6`, `RSVP`, `GRE`, `ESP`, `AH`, `MTP`, `BEETPH`, `ENCAP`, `PIM`, `COMP`, `L2TP`, `SCTP`, `UDPLITE`, `MPLS`, `ETHERNET`, `RAW`

| YAML | 환경 변수 | 타입 | 기본값 |
| ----------------- | ----------------------------------- | ------- | ------- |
| `cache_max_flows` | `OTEL_EBPF_NETWORK_CACHE_MAX_FLOWS` | integer | `5000`  |

나중에 내보내려고 플러시하기 전까지 집계 캐시에 쌓을 수 있는 플로우 수를 지정한다. 기본값은 5000이다. OBI 로그에 "received message larger than max" 오류가 보이면 값을 줄인다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ---------------------- | ---------------------------------------- | -------- | ------- |
| `cache_active_timeout` | `OTEL_EBPF_NETWORK_CACHE_ACTIVE_TIMEOUT` | duration | `5s`    |

나중에 내보내려고 플러시하기 전까지 플로우를 집계 캐시에 유지하는 최대 시간을 지정한다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ----------- | ----------------------------- | ------ | ------- |
| `direction` | `OTEL_EBPF_NETWORK_DIRECTION` | string | `both`  |

플로우가 캡처된 인터페이스에서의 방향에 따라 트레이싱할 플로우를 선택한다. 허용 값은 `ingress`, `egress`, `both`(기본값)이다.

:::note
여기서 *ingress*나 *egress*는 노드나 클러스터 외부에서 들어오거나 나가는 트래픽이 아니라 네트워크 인터페이스를 기준으로 한다. 즉 같은 네트워크 패킷이 가상 네트워크 장치에서는 "ingress"로, 그 뒤의 물리 네트워크 인터페이스에서는 "egress"로 보일 수 있다.
:::

| YAML | 환경 변수 | 타입 | 기본값 |
| ---------- | ---------------------------- | ------- | -------------- |
| `sampling` | `OTEL_EBPF_NETWORK_SAMPLING` | integer | `0` (disabled) |

패킷을 샘플링해 대상 컬렉터로 보낼 비율이다. 예를 들어 100으로 설정하면 평균적으로 패킷 100개 중 1개를 대상 컬렉터로 보낸다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ------------- | ------------------------------- | ------- | ------- |
| `print_flows` | `OTEL_EBPF_NETWORK_PRINT_FLOWS` | boolean | `false` |

`true`로 설정하면 OBI는 각 네트워크 플로우를 표준 출력에 출력한다. 출력이 매우 많을 수 있다.

| YAML | 환경 변수 | 타입 | 기본값 |
| ------------- | ------------------------------- | ------ | --------- |
| `guess_ports` | `OTEL_EBPF_NETWORK_GUESS_PORTS` | string | `disable` |

:::note[중요]
v0.7.0부터 네트워크 포트 추측은 **기본적으로 비활성화**된다. 이는 v0.6.0 이하 버전과 호환되지 않는 변경이다. OBI가 시작 측을 판별할 수 없는 플로우에서 추론한 클라이언트/서버 포트에 의존한다면, 순서 기반 추측을 명시적으로 다시 켜지 않는 한 `client.port`와 `server.port`가 비어 있을 수 있다.
:::

플로우 메타데이터로 시작 측을 판별할 수 없을 때 OBI가 순서 기반 휴리스틱으로 클라이언트 포트와 서버 포트를 추측할지 지정한다. 포트만으로도 서비스를 식별하는 데 도움이 될 수 있는, 알 수 없는 서비스로의 연결을 추적할 때 유용하다.

허용 값은 `disable`(기본값), `ordinal`이다.

순서 기반 휴리스틱의 포트 추측을 다시 활성화하려면 다음을 사용한다.

```yaml
network:
  guess_ports: ordinal
```

또는 환경 변수로 설정한다.

```sh
OTEL_EBPF_NETWORK_GUESS_PORTS=ordinal
```
