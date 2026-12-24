---
title: OBI 네트워크 메트릭 빠른 시작
description: OpenTelemetry eBPF 계측으로 네트워크 메트릭을 생성하는 빠른 시작 가이드
sidebar:
  label: 빠른 시작
---

OBI는 어떤 환경(물리 호스트, 가상 호스트, 컨테이너)에서든 네트워크 메트릭을 생성할 수 있다. OBI가 각 메트릭에 송신지와 수신지 Kubernetes 엔티티의 메타데이터를 덧붙일 수 있으므로 Kubernetes 환경을 사용하는 것이 좋다.

이 빠른 시작 가이드는 kubectl 커맨드라인 도구로 Kubernetes에 직접 배포하는 방법을 다룬다. 이 튜토리얼은 처음부터 Kubernetes에 OBI를 배포하는 방법을 설명한다. Helm을 사용하려면 [Helm으로 Kubernetes에 OBI 배포](/docs/zero-code/obi/setup/kubernetes-helm/) 문서를 참고한다.

## 네트워크 메트릭과 함께 OBI 배포

네트워크 메트릭을 활성화하려면 OBI 구성에서 다음 옵션을 설정한다.

환경 변수:

```bash
export OTEL_EBPF_METRICS_FEATURES=network
```

Kubernetes 메타데이터는 선택 사항이지만, 네트워크 메트릭에 워크로드 레이블을 붙일 수 있게 한다. 활성화하려면 다음을 설정한다.

환경 변수:

```bash
export OTEL_EBPF_KUBE_METADATA_ENABLE=true
```

더 많은 구성 옵션은 [OBI 구성 옵션](/docs/zero-code/obi/configure/options/)을 참고한다.

OBI 구성에 관해 더 알아보려면 [OBI 구성 문서](/docs/zero-code/obi/configure/options/)를 참고한다.

## 간단한 설정

### OBI 배포

다음 YAML 구성은 네트워크 메트릭을 위한 간단한 OBI 배포를 제공한다.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: obi
---
apiVersion: v1
kind: ServiceAccount
metadata:
  namespace: obi
  name: obi
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: obi-network
rules:
  - apiGroups: ['apps']
    resources: ['replicasets']
    verbs: ['list', 'watch']
  - apiGroups: ['']
    resources: ['pods', 'services', 'nodes']
    verbs: ['list', 'watch']
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: obi-network
subjects:
  - kind: ServiceAccount
    name: obi
    namespace: obi
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: obi-network
---
apiVersion: v1
kind: ConfigMap
metadata:
  namespace: obi
  name: obi-config
data:
  obi-config.yml: |
    metrics:
      features: [network]
    network:
      print_flows: true
    attributes:
      kubernetes:
        enable: 'true'
    prometheus_export:
      port: 9090
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  namespace: obi
  name: obi
spec:
  selector:
    matchLabels:
      instrumentation: obi
  template:
    metadata:
      labels:
        instrumentation: obi
    spec:
      serviceAccountName: obi
      hostNetwork: true
      dnsPolicy: ClusterFirstWithHostNet
      containers:
        - name: obi
          image: otel/ebpf-instrument:v1.0.0
          securityContext:
            privileged: true
          volumeMounts:
            - mountPath: /config
              name: obi-config
          env:
            - name: OTEL_EBPF_CONFIG_PATH
              value: '/config/obi-config.yml'
      volumes:
        - name: obi-config
          configMap:
            name: obi-config
```

매니페스트를 `obi-network.yml`로 저장한 뒤 적용한다.

```sh
kubectl apply -f obi-network.yml
```

이 구성은 다음을 수행한다.

- 노드마다 OBI 파드 하나를 실행한다.
- 워크로드 레이블을 위해 Kubernetes 메타데이터 읽기 권한을 부여한다.
- `hostNetwork: true`를 사용해 호스트 네트워크 인터페이스를 관찰한다.
- 포트 9090에서 Prometheus 메트릭을 노출하고, 아래 확인 단계를 위해 플로우를
  출력한다. 로그 출력이 필요 없으면 확인한 뒤 `network.print_flows`를
  비활성화한다.

### 네트워크 메트릭 생성 확인

모든 것이 예상대로 동작하면 OBI 인스턴스가 네트워크 플로우를 캡처하고 처리한다. 확인하려면 OBI DaemonSet의 로그에서 출력되는 디버그 정보를 살펴본다.

```bash
kubectl logs daemonset/obi -n obi | head
```

출력은 다음과 비슷하다.

```text
network_flow: obi.ip=172.18.0.2 iface= direction=255 src.address=10.244.0.4 dst.address=10.96.0.1
```

### OpenTelemetry 엔드포인트로 메트릭 내보내기

네트워크 메트릭이 수집되는 것을 확인했으면, OpenTelemetry 형식의 메트릭을 컬렉터(Collector) 엔드포인트로 내보내도록 OBI를 구성한다.

OpenTelemetry 익스포터를 구성하려면 [데이터 내보내기 문서](/docs/zero-code/obi/configure/export-data/#opentelemetry-metrics-exporter-component)를 확인한다.

### 허용되는 속성

기본적으로 OBI는 `obi.network.flow.bytes` 메트릭에 다음 [속성](/docs/zero-code/obi/network/quickstart/)을 포함한다.

- `direction`
- `k8s.src.owner.name`
- `k8s.src.owner.type`
- `k8s.src.namespace`
- `k8s.dst.owner.name`
- `k8s.dst.owner.type`
- `k8s.dst.namespace`
- `k8s.cluster.name`

Kubernetes 속성에는 Kubernetes 메타데이터가 필요하다. OBI는 카디널리티 폭발을 피하려고 사용 가능한 속성 중 일부만 포함한다.

예를 들어 기본 `direction`, namespace, cluster 레이블을 제외하고 소유자 이름과 타입만 보고하려면 다음과 같이 한다.

```yaml
attributes:
  select:
    obi_network_flow_bytes:
      include:
        - k8s.src.owner.name
        - k8s.src.owner.type
        - k8s.dst.owner.name
        - k8s.dst.owner.type
```

대응하는 Prometheus 메트릭은 다음과 같다.

```text
obi_network_flow_bytes_total:
  k8s_src_owner_name="frontend"
  k8s_src_owner_type="deployment"
  k8s_dst_owner_name="backend"
  k8s_dst_owner_type="deployment"
```

이 예시는 `obi.network.flow.bytes`를 송신지와 수신지의 Kubernetes 소유자 이름 및 타입으로 집계한다.

## CIDR 구성

OBI가 메트릭을 CIDR 범위별로도 나누도록 구성할 수 있다. 클라우드 프로바이더 IP 범위 같은 특정 네트워크 범위의 트래픽이나 내부/외부 트래픽을 추적할 때 유용하다.

`network`의 `cidrs` YAML 하위 섹션(또는 `OTEL_EBPF_NETWORK_CIDRS` 환경 변수)은 CIDR 범위 목록과 대응하는 이름을 받는다.

예를 들어 미리 정의한 네트워크별로 메트릭을 추적하려면 다음과 같이 한다.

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
