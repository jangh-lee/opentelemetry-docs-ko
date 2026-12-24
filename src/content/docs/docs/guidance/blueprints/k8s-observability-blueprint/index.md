---
title: Kubernetes 클러스터 옵저버빌리티
---

## 요약

이 블루프린트는 Kubernetes 클러스터의 옵저버빌리티 인프라를 제공하는 플랫폼 엔지니어링 팀과 SRE 팀을 위한 참조를 정리한다. 두 가지 영역을 다룬다. 워크로드의 리소스 사용량과 운영 상태, 그리고 Kubernetes 핵심 컴포넌트(DNS, 네트워킹, 인그레스)의 상태다.

조직은 이 블루프린트의 패턴을 구현해 다음을 기대할 수 있다.

- 애플리케이션 쪽 변경 없이 워크로드의 리소스 사용량, OOM 이벤트, 프로브 실패, 파드 수명 주기 상태를 바로 파악한다.
- Kubernetes 핵심 컴포넌트(CoreDNS, CNI 플러그인, 인그레스 컨트롤러, KEDA 등)를 안정적으로 모니터링하는 경로를 확보한다.
- OTel 시맨틱 컨벤션을 사용한 일관된 메타데이터 보강으로, 메트릭, 로그, 트레이스를 연관 지어 조사할 수 있다.
- 텔레메트리 수집 인프라를 자체 모니터링해, 조용한 데이터 공백이 인시던트 대응에 영향을 주기 전에 감지한다.

## 배경

Kubernetes 클러스터에는 관측 가능한 대상이 두 부류 있다.

1. **워크로드**는 애플리케이션 컨테이너와 이를 관리하는 Kubernetes 기본 요소(Statefulset, Deployment, Daemonset, ReplicaSet 등)다. 워크로드는 OTel SDK로 시그널을 생성하지만, 리소스 사용률과 운영 상태(CPU 스로틀링, OOM kill, 파드 페이즈, 프로브 결과)는 Kubernetes 전용 API를 통해서만 볼 수 있다. 또한 이 컴포넌트 중 일부는 파드와 컨테이너처럼 노드 수준에서 관리되고, 일부는 ReplicaSet 상태, HPA 등처럼 클러스터/컨트롤 플레인 수준에서 관리된다.
2. **핵심 인프라 컴포넌트**에는 CoreDNS, CNI 플러그인, 인그레스 컨트롤러, 볼륨 서브시스템, KEDA 및 이와 비슷한 플랫폼 서비스가 있다. 이들은 (대체로) 플랫폼이 소유하고, Prometheus 메트릭을 네이티브로 노출하며, 전용 스크레이프 구성이 필요하다.

이 블루프린트는 _무엇을_ 수집하고 *어떻게 레이블을 붙일지*에 초점을 둔다. 컬렉터(Collector) 파이프라인 토폴로지는 Kubernetes 전용 컴포넌트를 관측하는 데 필요한 경우에만 언급한다. 자체 텔레메트리용 컬렉터 토폴로지 권장 사항은 [관리형 텔레메트리 플랫폼 블루프린트](/docs/guidance/blueprints/managed-telemetry-platforms-for-k8s-workloads/)에 따로 정리되어 있다.

## 공통 과제

### 1. 워크로드 텔레메트리가 불완전하다

CPU 스로틀링, OOM kill, 파드 페이즈 전환, 프로브 실패는 애플리케이션 코드가 생성하지 않는다. Kubernetes API 서버를 통해서만 접근할 수 있으므로 플랫폼 팀이 명시적으로 수집해야 한다.

그 결과는 다음과 같다.

- **보이지 않는 리소스 압박**: cgroup 수준의 CPU 스로틀링은 지연 시간 증가로만 드러나며 인프라 원인이 표시되지 않는다.
- **OOM kill이 애플리케이션 크래시로 보인다**: 연관된 OOM 시그널이 없으면 운영자는 메모리 설정 오류와 애플리케이션 버그를 구분할 수 없다.
- **스로틀링과 OOM을 구분할 수 없다**: 둘 다 파드를 재시작시킨다. 컨테이너 재시작 시그널과 마지막 종료 사유 시그널(API 서버의 `k8s.container.restarts`)을 kubelet CPU/메모리 메트릭과 연관 짓지 않으면 조치할 근거가 없다.

### 2. 시그널과 계층 간 메타데이터가 일관되지 않다

스크레이퍼마다 서로 다른 레이블 스키마(`pod_name`, `pod`, `kubernetes_namespace`, `namespace`)를 붙인다. OTel 시맨틱 컨벤션 속성(`k8s.pod.name`, `k8s.namespace.name`)은 자동으로 적용되지 않는다.

그 결과는 다음과 같다.

- **애플리케이션 텔레메트리와 분리된 인프라 텔레메트리**: 문제의 원인이 앱/컨테이너인지 인프라/리소스인지 파악할 때 운영자의 인지 부하가 커진다.
- **스크레이퍼가 바뀌면 경보 규칙이 조용히 깨진다**: `pod_name`을 기준으로 작성한 경보는 새 스크레이퍼가 `pod`를 사용하면 더 이상 일치하지 않는다.
- **조직 컨텍스트가 없다**: 파드 어노테이션의 팀 소유, 환경, 티어 레이블이 텔레메트리에 거의 담기지 않아 경보 라우팅과 비용 배분을 수작업으로 해야 한다.

### 3. 핵심 클러스터 컴포넌트를 기본 상태에서는 관측할 수 없다

CoreDNS, CNI 플러그인, 인그레스 컨트롤러, KEDA, cert-manager **등 많은 컴포넌트**가 표준 디스커버리 메커니즘 없이 각자 메트릭을 노출한다.

그 결과의 예시는 다음과 같다.

- **DNS 지연 급증이 애플리케이션 문제처럼 보인다**: CoreDNS가 느려지면 업스트림 타임아웃으로 나타나며, DNS 계층 메트릭이 없으면 느린 다운스트림 서비스와 구분할 수 없다.
- **CNI 패킷 드롭의 원인이 드러나지 않는다**: 네트워크 정책 계층에서 드롭된 패킷은 네트워크 계층 원인 표시 없이 간헐적인 파드 연결 실패로 나타난다.
- **KEDA 장애로 워크로드가 조용히 과소 프로비저닝된다**: 소스 메트릭에 접근할 수 없는 스케일러는 사용자에게 보이는 오류 없이 오토스케일링을 멈춘다.

### 4. 텔레메트리 수집 인프라에 자체 모니터링이 없다

컬렉터와 SDK 파이프라인의 조용한 공백(스크레이퍼 크래시, 내보내기 실패, 백프레셔에 따른 데이터 드롭)은 [Kubernetes 워크로드를 위한 관리형 텔레메트리 플랫폼](/docs/guidance/blueprints/managed-telemetry-platforms-for-k8s-workloads/) 블루프린트의 [과제 5](/docs/guidance/blueprints/managed-telemetry-platforms-for-k8s-workloads/#challenge-5)에서 다룬다.

## 일반 지침

### 1. OTel 네이티브 리시버로 워크로드와 인프라 시그널을 수집한다

**해결하는 과제:** 1, 2

이 블루프린트는 다음 OTel 네이티브 리시버 사용을 권장한다.

| OpenTelemetry 컬렉터 컴포넌트 | Helm 차트 프리셋 | 대응하는 Prometheus/Kubernetes 컴포넌트 | 다루는 범위 |
| --------------------------------- | ------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `k8s_cluster` **리시버** | `clusterMetrics` | `kube-state-metrics` | 파드, 노드, 네임스페이스, 워크로드, 쿼터, 컨디션 같은 Kubernetes API의 Kubernetes 오브젝트/상태 메트릭. |
| `kubeletstats` **리시버** | `kubeletMetrics` | **cAdvisor / kubelet 메트릭** | kubelet에서 노드, 파드, 컨테이너의 CPU/메모리(및 볼륨) 리소스 메트릭을 얻는 우선 소스. |
| `hostmetrics` **리시버** | `hostMetrics` | `node-exporter`(일부) | 프로세스, 파일시스템, 디스크 I/O, 네트워크, 부하, 페이징 메트릭처럼 `kubeletstats`가 다루지 않는 호스트 OS 메트릭. |
| `filelog` **리시버** | `logsCollection` | Fluent Bit / 노드 로그 에이전트 | 런타임이 `/var/log/pods/*/*/*.log` 아래에 기록하는 컨테이너 stdout/stderr. DaemonSet을 사용해 노드당 한 번 수집한다. |
| `k8s_objects` **리시버** | `kubernetesObjects` | N/A | API 서버의 Kubernetes 오브젝트 리소스 상태(pull 및/또는 watch)를 로그로 수집. |
| `k8s_events` **리시버** | `kubernetesEvents` | N/A | 발생하는 클러스터 이벤트(Eviction, OOM 등) |

결과:

- 애플리케이션 코드 변경 없이 워크로드 수준 리소스(스로틀링, OOM, 파드 페이즈, 프로브 실패)를 빠짐없이 파악한다.

### 2. OpenTelemetry 시맨틱 컨벤션으로 일관된 메타데이터 보강을 적용한다

**해결하는 과제:** 2

백엔드에 도달하는 텔레메트리에는 다시 매핑하지 않고도 시그널을 조인할 수 있도록 일관된 OTel Kubernetes 리소스 속성이 담겨야 한다. 이 메타데이터를 얻는 방법은 소스에 따라 다르다.

- **OTel 네이티브 Kubernetes 리시버**(`k8s_cluster`, `kubeletstats`, `k8s_objects`, `k8s_events`)는 핵심 식별 속성(`k8s.pod.name`, `k8s.namespace.name`, `k8s.node.name`, 워크로드 UID 등)을 이미 생성한다. 이를 다시 도출하기보다 리시버의 내장 속성을 우선 사용한다.
- **애플리케이션 OTLP 텔레메트리와 Prometheus 스크레이프 텔레메트리**에는 대개 이런 컨텍스트가 없다. 데이터를 파드에 연결하고 표준 `k8s.`* 속성을 추가하는 `k8sattributesprocessor`로 보강한다.
- **조직 레이블/어노테이션**(팀, 환경, 티어)은 인프라 리시버가 생성하지 않는다. 앱 또는 파드 범위 시그널에 필요하면 `k8sattributesprocessor`의 `extract.labels` / `extract.annotations`로 추출한다.

결과:

- 메트릭, 로그, 트레이스가 쿼리마다 다시 매핑하지 않고도 일관된 속성으로 조인된다.
- OpenTelemetry 시맨틱 컨벤션을 준수해 옵저버빌리티 도구를 도입하기 쉬워진다.

### 3. OpenTelemetry operator를 컬렉터 컨트롤 플레인으로 사용하고, Prometheus 타깃은 노드 로컬에서 스크레이프한다

**해결하는 과제:** 3

OpenTelemetry Operator가 클러스터의 모든 OTel 컬렉터를 관리해야 한다. `OpenTelemetryCollector` CRD는 컬렉터 구성을 Kubernetes 오브젝트로 선언해 GitOps 워크플로, 버전 관리 롤아웃, 그리고 이 블루프린트에서 사용하는 배포 모드를 가능하게 한다. 배포 모드는 노드별 수집을 위한 **DaemonSet**과, 리더 선출을 사용할 수 없을 때 클러스터 범위 작업을 위한 선택적 **Deployment**다.

Prometheus 네이티브 클러스터 컴포넌트(CoreDNS, CNI 플러그인, 인그레스 컨트롤러, KEDA, cert-manager 및 비슷한 `/metrics` 엔드포인트)를 스크레이프할 때는 Target Allocator가 **필요하지 않다**. 각 DaemonSet 컬렉터 파드는 `spec.nodeName`으로 필터링한 Kubernetes 파드 서비스 디스커버리를 사용해 **자기 노드**의 타깃만 발견하고 스크레이프해야 한다(kube-stack은 DaemonSet 컬렉터에 `${OTEL_K8S_NODE_NAME}`을 주입한다). 파드는 전통적인 Prometheus 어노테이션(`prometheus.io/scrape=true`, 선택적으로 `prometheus.io/port`, `prometheus.io/path`, `prometheus.io/scheme`)으로 옵트인한다.

파드 하나는 정확히 한 노드에 있으므로 각 타깃은 정확히 하나의 컬렉터 레플리카가 스크레이프한다. 따라서 클러스터 전체 타깃 목록도, Target Allocator도 없고, 겹치는 ServiceMonitor/PodMonitor 작업으로 인한 이중 스크레이프도 없다. 같은 엔드포인트에 대해 이 daemonset 패턴을 Target Allocator(또는 다른 클러스터 전체 스크레이프)와 함께 사용하지 않는다.

Operator는 제로 코드 자동 계측 주입을 위한 `Instrumentation` CRD도 제공한다. 이는 여기서 다루는 범위를 벗어나지만, 그 덕분에 Operator는 전체 클러스터 옵저버빌리티 스택의 올바른 기반 의존성이 된다.

결과:

- 각 Prometheus 타깃은 타깃이 실행되는 노드의 컬렉터가 정확히 한 번 스크레이프한다.
- 컬렉터 수명 주기가 자동 복구와 함께 자동으로 관리된다.

## 구현

다음 다이어그램은 차트 기본값을 사용했을 때의 아키텍처를 보여 준다. 노드마다 DaemonSet 컬렉터가 하나씩 있고, 모든 노드에 노드 로컬 리시버가 있으며, 클러스터 범위 리시버는 선출된 리더에서만 실행된다.

다이어그램에는 이 블루프린트의 범위 밖인 선택적 컬렉터 게이트웨이도 그려져 있다. 애플리케이션 수준 텔레메트리를 위한 컬렉터 게이트웨이 패턴에 관한 자세한 내용은 [Kubernetes 워크로드를 위한 관리형 텔레메트리 플랫폼](/docs/guidance/blueprints/managed-telemetry-platforms-for-k8s-workloads/) 블루프린트를 참고한다.

```mermaid
---
title: "Figure 1: OpenTelemetry Kube Stack architecture (DaemonSet defaults with an optional Gateway)."
config:
  flowchart:
    curve: basis
---
flowchart LR
    subgraph Cluster["Kubernetes Cluster"]
        subgraph Node2["Node 2"]
            SDK2["📦 App Pods<br>(OTel SDK)"]:::node
            Prom2["📊 App Pods<br>(Prometheus)"]:::node
            Kubelet2["☸️ Kubelet"]:::node
            Host2["🖥️ Node Host"]:::node
            Col2["🔀 Collector<br>(DaemonSet, leader)"]:::node
        end

        subgraph Node1["Node 1"]
            SDK1["📦 App Pods<br>(OTel SDK)"]:::node
            Prom1["📊 App Pods<br>(Prometheus)"]:::node
            Kubelet1["☸️ Kubelet"]:::node
            Host1["🖥️ Node Host"]:::node
            Col1["🔀 Collector<br>(DaemonSet)"]:::node
        end

        Gateway["🔀 Collector Gateway<br>(Optional)"]:::optional

        subgraph ControlPlane["Control Plane"]
            APIServer["☸️ kube-apiserver"]:::node
        end
    end

    Backend[("🗄️ Observability Backend")]:::node

    SDK1 L_SDK1@-- OTLP --> Gateway
    Prom1 L_Prom1@<-- prometheus --> Col1
    Kubelet1 L_Kubelet1@<-- "kubelet_stats<br>prometheus (cAdvisor)" --> Col1
    Host1 L_Host1@<-- "file_log<br>host_metrics" --> Col1

    SDK2 L_SDK2@-- OTLP --> Gateway
    Prom2 L_Prom2@<-- prometheus --> Col2
    Kubelet2 L_Kubelet2@<-- "kubelet_stats<br>prometheus (cAdvisor)" --> Col2
    Host2 L_Host2@<-- "file_log<br>host_metrics" --> Col2

    Col2 L_Col2_API@-- "k8s_cluster<br>k8s_objects" --> APIServer

    Col1 L_Col1_Gateway@-- OTLP --> Gateway
    Col2 L_Col2_Gateway@-- OTLP --> Gateway
    Gateway L_Gateway_Backend@-- OTLP --> Backend
    %% Invisible link: keep the Backend in the last column
    ControlPlane ~~~ Backend

    classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
    classDef optional fill:#ffffff, stroke:#818cf8, stroke-width:2px, stroke-dasharray:5 5, color:#6b7280
    style Cluster fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style ControlPlane fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style Node1 fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style Node2 fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    linkStyle 0,4,8,9,10,11 stroke:#a3e635, fill:none, stroke-width:3px
    %% Pull-based receivers: keep only the source-side arrowhead and reverse the dash animation,
    %% so both point from the Collector to what it scrapes
    linkStyle 1,2,3,5,6,7 stroke:#a3e635, fill:none, stroke-width:3px, marker-end:none, animation-direction:reverse

    L_SDK1@{ animation: fast }
    L_Prom1@{ animation: fast }
    L_Kubelet1@{ animation: fast }
    L_Host1@{ animation: fast }
    L_SDK2@{ animation: fast }
    L_Prom2@{ animation: fast }
    L_Kubelet2@{ animation: fast }
    L_Host2@{ animation: fast }
    L_Col2_API@{ animation: fast }
    L_Col1_Gateway@{ animation: fast }
    L_Col2_Gateway@{ animation: fast }
    L_Gateway_Backend@{ animation: fast }
```

### 1. opentelemetry-kube-stack 배포하기

**지원하는 지침:** 1, 2, 3

이 블루프린트의 기반으로 `opentelemetry-kube-stack` [Helm 차트](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-kube-stack)를 배포한다. 이 차트는 [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)와, `OpenTelemetryCollector` CR로 관리되는 컬렉터 모음을 함께 설치하므로 `opentelemetry-operator` 차트와 `opentelemetry-collector` 차트를 따로 릴리스할 필요가 없다.

차트는 기본적으로 이 블루프린트가 사용하는 프리셋(`hostMetrics`, `kubeletMetrics`, `kubernetesAttributes`, `kubernetesEvents`, `clusterMetrics`, `logsCollection` 등)을 갖춘 **DaemonSet** 컬렉터를 배포한다. 클러스터 전체 메트릭은 해당 DaemonSet에서 리더 선출을 사용해 하나의 레플리카만 생성한다. 리더 선출을 사용할 수 없으면 클러스터 범위 수집을 분리하는 차트의 [리더 선출 없는 대안](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-kube-stack/examples/no-leader-election-extension)을 사용한다. 같은 DaemonSet이 로컬 노드의 Prometheus 네이티브 컴포넌트를 스크레이프한다(구현 단계 6).

리시버, 프로세서, RBAC 구성을 직접 작성하지 말고, `collectors.*` 아래의 차트 **프리셋**으로 수집을 구성한다. 각 프리셋은 해당 리시버나 프로세서를 파이프라인에 연결하고, 필요한 RBAC, 볼륨, 마운트를 생성한다. 나머지 단계는 이 차트의 `values.yaml` 조각이다.

### 2. `clusterMetrics` 프리셋으로 클러스터 상태 메트릭 수집하기

**지원하는 지침:** 1, 2

`k8s_cluster` [리시버](/docs/platforms/kubernetes/collector/components/#kubernetes-cluster-receiver)는 Kubernetes API를 watch해 오브젝트 상태(파드 페이즈, 재시작 횟수, 레플리카 상태, 노드 컨디션)를 제공하며, `kube-state-metrics`를 대체하는 OTel 네이티브 방식이다. 리소스 소비량은 제공하지 않으며, 이는 kubelet에서 얻는다(구현 단계 3).

이 리시버는 클러스터 전체 텔레메트리를 수집하므로 하나의 컬렉터 레플리카만 이를 생성해야 한다. `opentelemetry-kube-stack`에서는 DaemonSet 컬렉터에서 `clusterMetrics` [프리셋](/docs/platforms/kubernetes/helm/collector/#cluster-metrics-preset)(`collectors.daemon.presets.clusterMetrics`)을 활성화한다. 리더 선출이 하나의 레플리카만 데이터를 생성하도록 보장한다. 리더 선출을 사용할 수 없으면 대신 차트의 분리된 클러스터 컬렉터를 사용한다. 이 프리셋은 `k8s_cluster` 리시버와 필요한 RBAC를 자동으로 추가한다.

이렇게 하면 `k8s.pod.phase`, `k8s.container.restarts`, `k8s.deployment.available`/`k8s.deployment.desired`, `k8s.node.condition_ready`, `k8s.pod.status_reason`, `k8s.container.status.reason` 같은 OTel 네이티브 대응 메트릭이 생성된다. 상태 사유 메트릭은 선택 사항이지만, 파드가 실패하는 이유를 파악하는 데 특히 중요하다. 활성화 방법은 `k8s_cluster` [리시버 선택 메트릭 문서](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/k8sclusterreceiver/documentation.md#optional-metrics)를 참고한다.

### 3. 리소스 사용량에는 `kubeletstats`를 우선 사용하고, `hostmetrics`는 빈틈에만 사용하기

**지원하는 지침:** 1, 2

`kubeletstats` [리시버](/docs/platforms/kubernetes/collector/components/#kubeletstats-receiver)와 `hostmetrics` [리시버](/docs/platforms/kubernetes/collector/components/#host-metrics-receiver)는 모두 노드 CPU와 메모리를 보고할 수 있다. 노드, 파드, 컨테이너 리소스 사용량에는 `kubeletstats`를 우선 사용한다. kubelet/cAdvisor와 일치하는 소스이며 `hostmetrics`의 같은 CPU/메모리 시계열이 중복되는 것을 피할 수 있기 때문이다. kube-stack **DaemonSet** 컬렉터에서 `metric_groups: [node, pod, container]`로 활성화한다(`collectors.daemon.presets.kubeletMetrics`).

`hostmetrics` [프리셋](/docs/platforms/kubernetes/helm/collector/#host-metrics-preset)은 `kubeletstats` [프리셋](/docs/platforms/kubernetes/helm/collector/#kubelet-metrics-preset)이 제공할 수 없는 시그널에만 사용한다. 대개 프로세스 메트릭과 호스트 수준의 파일시스템, 디스크 I/O, 네트워크, 부하, 페이징이다. 두 프리셋을 모두 활성화할 때는 `hostmetrics`에서 겹치는 `cpu`와 `memory` 스크레이퍼를 비활성화해 해당 값이 `kubeletstats`에서만 오게 한다.

중요: 컨트롤 플레인 노드와 테인트가 설정된 노드(GPU, spot)까지 빠짐없이 다루려면, 모든 노드를 스크레이프하도록 DaemonSet에 톨러레이션을 추가한다. 컬렉터 파드가 없는 노드는 모두 수집 공백이다.

### 4. `k8s_objects` 리시버로 Kubernetes 이벤트와 오브젝트 상태 수집하기

**지원하는 지침:** 1, 2

`k8s_objects` 리시버는 Kubernetes API 데이터를 로그로 수집한다. 상호 보완적인 두 가지 시그널에 사용한다.

- `kubernetesEvents` [프리셋](/docs/platforms/kubernetes/helm/collector/#kubernetes-events-preset)의 **이벤트**: 스케줄링 실패, 프로브 실패, OOM kill, 볼륨 연결 오류처럼 메트릭만으로는 놓치기 쉬운 운영 시그널을 포함해, 클러스터 이벤트를 발생하는 대로 watch한다.
- `kubernetesObjects` [프리셋](/docs/platforms/kubernetes/collector/components/#kubernetes-objects-receiver)의 **오브젝트 리소스 상태**: 파드, 디플로이먼트, 노드 및 관련 리소스 같은 Kubernetes 오브젝트를 주기적으로 pull(선택적으로 watch도)해 오브젝트 상태 이력을 로그로 보존한다.

중요: 두 시그널 모두 Deployment(단일 레플리카)로 실행해야 한다. 필요하면 리더 선출을 사용해 여러 레플리카로 복원력을 확보한다.

### 5. `k8sattributesprocessor`로 필수 및 선택 조직 레이블을 텔레메트리에 보강하기

**지원하는 지침:** 2

`kubernetesAttributes` [프리셋](/docs/platforms/kubernetes/helm/collector/#kubernetes-attributes-preset)은 관련 Kubernetes 메타데이터로 텔레메트리를 보강한다. 그중 `k8s.pod.name`, `k8s.namespace.name`, `k8s.node.name` 같은 일부는 제대로 된 옵저버빌리티에 필수다.

`team`, `squad`, `owner`처럼 관심 있는 조직 키에는 `extract.labels` / `extract.annotations`를 명시적으로 구성한다. 클라우드 메타데이터에서 `k8s.cluster.name`을 알아낼 수 없으면, `resourceprocessor`를 사용해 정적 리소스 속성으로 주입하거나 kube-stack values에 `clusterName`을 설정한다.

중요: [K8s 시맨틱 컨벤션](/docs/specs/semconv/resource/k8s/)에 이미 해당 항목이 있으면 절대 사용자 정의 레이블을 사용하지 않는다.

### 6. DaemonSet 모드로 각 노드의 Prometheus 네이티브 컴포넌트 스크레이프하기

**지원하는 지침:** 3

[Prometheus 리시버](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/receiver/prometheusreceiver/README.md#getting-started)에 수동으로 지정한 클러스터 전체 스크레이프 타깃은 이중 스크레이프가 발생하기 쉽고, 그러면 메트릭 값이 부풀려져 신뢰할 수 없게 된다. Target Allocator는 컬렉터 레플리카 사이에 타깃을 샤딩해 이 문제를 해결하지만, 모든 컬렉터가 이미 DaemonSet으로 실행되고 디스커버리가 컬렉터가 실행 중인 노드로 제한되면 필요하지 않다.

권장 구현은 [opentelemetry-kube-stack](https://github.com/open-telemetry/opentelemetry-helm-charts/tree/main/charts/opentelemetry-kube-stack) DaemonSet 패턴이다. Prometheus 리시버가 로컬 노드로 제한한(`spec.nodeName=${OTEL_K8S_NODE_NAME}`) Kubernetes 파드 서비스 디스커버리를 사용한다. 각 컬렉터 파드는 해당 노드에서 어노테이션이 붙은 파드만 스크레이프한다. 파드는 한 노드에 있으므로 한 번만 스크레이프된다.

kube-stack은 기본적으로 `collectors.daemon.scrape_configs_file: daemon_scrape_configs.yaml`을 로드하며, 여기에는 `prometheus.io/scrape=true`가 붙은 파드를 위한 작업이 이미 포함되어 있다. 스크레이프 파일 없이 같은 동작을 얻으려면 `scrape_configs_file: ""`로 설정하고 `collectors.daemon.presets.prometheus.podAnnotations`를 활성화한다. 이 프리셋은 `scrape_configs_file`과 함께 사용할 수 없으며 `mode: daemonset`이 필요하다.

핵심 클러스터 컴포넌트(CoreDNS, CNI 플러그인, 인그레스 컨트롤러, KEDA, cert-manager 등)가 `/metrics` 엔드포인트를 노출하고 `prometheus.io/scrape=true`를 갖도록 한다. 같은 엔드포인트를 Target Allocator, ServiceMonitor, PodMonitor로도 스크레이프해서는 **안 된다**. 디스커버리가 겹치면 이중 스크레이프가 다시 발생한다.

## 참조 구현

> 이 블루프린트를 구현한 프로덕션 수준의 OpenTelemetry 아키텍처가 있고 이 페이지에 소개되기를 원한다면, [End-User SIG 리포지터리](https://github.com/open-telemetry/sig-end-user/issues)에 이슈를 열어 주기 바란다!
