---
title: OBI 서비스 탐색 구성
description: OBI 서비스 탐색 컴포넌트가 계측할 프로세스를 검색하는 방식을 구성한다.
sidebar:
  label: 서비스 탐색
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2에서는 `capture.policy`와 `capture.rules`를 사용한다. [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

`OTEL_EBPF_AUTO_TARGET_EXE`, `OTEL_EBPF_OPEN_PORT`, `OTEL_EBPF_AUTO_TARGET_LANGUAGE`, `OTEL_EBPF_TARGET_PID` 환경 변수를 사용하면 서비스 하나나 관련 서비스 그룹을 계측하도록 OBI를 쉽게 구성할 수 있다.

어떤 상황에서는 OBI가 많은 서비스를 계측한다. 예를 들어 노드의 모든 서비스를 계측하는 [Kubernetes DaemonSet](/docs/zero-code/obi/setup/kubernetes/)으로 실행하는 경우이다. `discovery` YAML 섹션에서는 OBI가 계측할 수 있는 서비스의 선택 조건을 더 세밀하게 지정할 수 있다.

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------ |
| `instrument` | 서비스마다 다른 선택 조건을 지정하고, 보고되는 이름이나 네임스페이스를 재정의한다. 자세한 내용은 [탐색 서비스](#discovery-services) 섹션을 참고한다. | list of objects | (unset) |
| `exclude_instrument` | 계측에서 제외할 서비스의 선택 조건을 지정한다. 옵저버빌리티 환경에 흔히 있는 서비스의 계측을 피할 때 유용하다. 자세한 내용은 [서비스를 계측에서 제외](#exclude-services-from-instrumentation) 섹션을 참고한다. | list of objects | (unset) |
| `default_exclude_instrument` | OBI 자체, OpenTelemetry 컬렉터(Collector), 일부 Kubernetes 시스템 네임스페이스에서 실행되는 서비스의 계측을 비활성화한다. 비워 두면 OBI가 자신, 컬렉터, 해당 네임스페이스의 서비스를 계측할 수 있다. 자세한 내용은 [기본 계측 제외 서비스](#default-exclude-services-from-instrumentation) 섹션을 참고한다. | list of objects | Path: `{*/obi,obi,*otelcol,*otelcol-contrib,*otelcol-contrib[!/]*}` 및 일부 Kubernetes 시스템 네임스페이스 |
| `disabled_route_harvesters` | 선택한 언어의 프레임워크 라우트 수집을 비활성화한다. 허용 값: `dotnet`, `go`, `java`, `nodejs`, `php`, `python`, `ruby`. | list of strings | (empty) |
| `skip_go_specific_tracers`<br>`OTEL_EBPF_SKIP_GO_SPECIFIC_TRACERS` | **eBPF** 트레이서가 계측할 실행 파일을 검사할 때 Go 특성 감지를 비활성화한다. 트레이서는 범용 계측으로 대체하며, 이는 일반적으로 효율이 낮다. 자세한 내용은 [Go 전용 트레이서 건너뛰기](#skip-go-specific-tracers) 섹션을 참고한다. | boolean | false |
| `exclude_otel_instrumented_services`<br>`OTEL_EBPF_EXCLUDE_OTEL_INSTRUMENTED_SERVICES` | 이미 OpenTelemetry로 계측된 서비스의 OBI 계측을 비활성화한다. 자세한 내용은 [계측된 서비스 제외](#exclude-otel-instrumented-services) 섹션을 참고한다. | boolean | true |
| `exclude_otel_instrumented_services_span_metrics`<br>`OTEL_EBPF_EXCLUDE_OTEL_INSTRUMENTED_SERVICES_SPAN_METRICS` | 이미 OpenTelemetry로 계측된 서비스에 대해 OBI의 스팬 메트릭/서비스 그래프 메트릭 생성을 비활성화한다. 자세한 내용은 [계측된 서비스 제외](#exclude-otel-instrumented-services) 섹션을 참고한다. | boolean | false |
| `process_context_poll_interval`<br>`OTEL_EBPF_PROCESS_CONTEXT_POLL_INTERVAL` | OBI가 계측한 프로세스에서 실험적 `OTEL_CTX` 프로세스 컨텍스트 매핑으로 게시된 리소스 속성과 메타데이터의 갱신을 확인하는 주기를 설정한다. `0`으로 설정하면 OBI가 프로세스를 처음 발견할 때만 확인한다. | duration | `1s` |

<a id="discovery-services"></a>

## 탐색 서비스

서비스 유형별로 서비스 이름, 네임스페이스, 그 밖의 구성을 재정의할 수 있다.

| YAML | 설명 | 타입 | 기본값 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------- |
| `open_ports` | 열고 있는(listen) 포트로 계측할 프로세스를 선택한다. [열린 포트](#open-ports)를 참고한다. | string | (unset) |
| `exe_path` | 실행 파일 이름 경로로 계측할 프로세스를 선택한다. [실행 파일 경로](#executable-path)를 참고한다. | string (glob) | (unset) |
| `languages` | 감지한 프로그래밍 언어로 프로세스를 선택한다. [언어](#languages)를 참고한다. | string (glob) | (unset) |
| `cmd_args` | 커맨드라인 인자로 프로세스를 선택한다. [커맨드라인 인자](#command-line-arguments)를 참고한다. | string (glob) | (unset) |
| `target_pids` | PID로 프로세스를 선택한다. [대상 PID](#target-pids)를 참고한다. | list of integers | (unset) |
| `containers_only` | OCI 컨테이너에서 실행 중인 프로세스를 계측 대상으로 선택한다. [컨테이너만](#containers-only)을 참고한다. | boolean | false |
| `container_name` | OCI 컨테이너 이름으로 서비스를 필터링한다. [컨테이너 이름](#container-name)을 참고한다. | string (glob) | (unset) |
| `k8s_namespace` | Kubernetes 네임스페이스로 서비스를 필터링한다. [K8s 네임스페이스](#k8s-namespace)를 참고한다. | string (glob) | (unset) |
| `k8s_pod_name` | Kubernetes 파드로 서비스를 필터링한다. [K8s 파드 이름](#k8s-pod-name)을 참고한다. | string (glob) | (unset) |
| `k8s_deployment_name` | Kubernetes Deployment로 서비스를 필터링한다. [K8s 디플로이먼트 이름](#k8s-deployment-name)을 참고한다. | string (glob) | (unset) |
| `k8s_replicaset_name` | Kubernetes ReplicaSet으로 서비스를 필터링한다. [K8s 레플리카셋 이름](#k8s-replicaset-name)을 참고한다. | string (glob) | (unset) |
| `k8s_statefulset_name` | Kubernetes StatefulSet으로 서비스를 필터링한다. [K8s 스테이트풀셋 이름](#k8s-statefulset-name)을 참고한다. | string (glob) | (unset) |
| `k8s_daemonset_name` | Kubernetes DaemonSet으로 서비스를 필터링한다. [K8s 데몬셋 이름](#k8s-daemonset-name)을 참고한다. | string (glob) | (unset) |
| `k8s_owner_name` | Kubernetes 파드 소유자(Deployment, ReplicaSet, DaemonSet, StatefulSet)로 서비스를 필터링한다. [K8s 소유자 이름](#k8s-owner-name)을 참고한다. | string (glob) | (unset) |
| `k8s_pod_labels` | Kubernetes 파드 레이블로 서비스를 필터링한다. [K8s 파드 레이블](#k8s-pod-labels)을 참고한다. | map[string]string (glob) | (unset) |
| `k8s_pod_annotations` | Kubernetes 파드 어노테이션으로 서비스를 필터링한다. [K8s 파드 어노테이션](#k8s-pod-annotations)을 참고한다. | map[string]string (glob) | (unset) |

<a id="open-ports"></a>

### 열린 포트

열고 있는(listen) 포트로 계측할 프로세스를 선택한다. 이 속성은 `80` 같은 포트와 `8000-8999` 같은 포트 범위를 쉼표로 구분한 목록으로 받는다. 실행 파일이 목록의 포트 중 하나에만 일치해도 OBI는 일치로 간주한다.

예를 들어 다음 속성을 지정하면

```yaml
discovery:
  instrument:
    - open_ports: 80,443,8000-8999
```

OBI는 80, 443 포트나 8000부터 8999까지(양 끝 포함)의 포트를 여는 실행 파일을 선택한다.

헬퍼나 포트 포워더가 워크로드와 같은 포트에서 수신 대기하면 OBI가 이를 선택해 그 텔레메트리를 워크로드의 서비스에 할당할 수 있다. 포트를 공유하는 프로세스는 실행 파일 경로, 컨테이너, Kubernetes 셀렉터로 구분한다. [클라이언트 메트릭이나 스팬이 잘못된 서비스에 귀속되는 경우](/docs/zero-code/obi/troubleshooting/#client-metrics-or-spans-attributed-to-the-wrong-service)를 참고한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

실행 파일이 여러 포트를 열면 그중 하나만 지정해도 OBI가 모든 애플리케이션 포트의 HTTP/S 및 gRPC 요청을 전부 계측한다. 현재는 특정 포트로 노출된 메서드만 계측하도록 제한할 수 없다.

<a id="executable-path"></a>

### 실행 파일 경로

실행 파일 이름 경로로 계측할 프로세스를 선택한다. 이 속성은 glob을 받으며, 파일 시스템에서 실행 파일이 있는 디렉터리까지 포함한 전체 실행 커맨드라인과 일치시킨다.

OBI는 실행 파일 경로가 이 속성에 일치하는 모든 프로세스를 계측하려고 시도한다. 예를 들어 `exe_path: *`로 설정하면 OBI는 호스트의 모든 실행 파일을 계측하려고 시도한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="languages"></a>

### 언어

감지한 프로그래밍 언어로 프로세스를 선택한다. 이 속성은 `go`, `java`, `python`, `nodejs` 같은 정규화한 언어 이름에 대한 glob 매처를 받는다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - languages: go
```

`exe_path`나 `open_ports` 같은 다른 셀렉터와 함께 사용할 수 있으며, 구성한 모든 셀렉터가 일치해야 한다.

<a id="command-line-arguments"></a>

### 커맨드라인 인자

커맨드라인 인자로 프로세스를 선택한다. 이 속성은 프로세스의 전체 커맨드라인 인자와 일치시키는 glob을 받는다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - cmd_args: '*--profile=prod*'
```

이 셀렉터는 같은 `instrument` 항목의 다른 셀렉터와 함께 사용할 수 있다.

<a id="target-pids"></a>

### 대상 PID

PID로 프로세스를 선택한다. 계측할 프로세스 ID를 이미 알 때 이 셀렉터를 사용한다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - target_pids: [1234, 5678]
```

루트 수준의 `target_pids`나 `OTEL_EBPF_TARGET_PID=1234,5678`로 PID 대상을 전역으로 지정할 수도 있다.

<a id="containers-only"></a>

### 컨테이너만

OCI 컨테이너에서 실행 중인 프로세스를 계측 대상으로 선택한다. 이 확인을 위해 OBI는 프로세스의 네트워크 네임스페이스를 검사해 자신의 네트워크 네임스페이스와 비교한다. 네트워크 네임스페이스를 검사할 권한이 충분하지 않으면 OBI는 이 옵션을 무시한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="container-name"></a>

### 컨테이너 이름

이 셀렉터 속성은 이름이 제공한 glob 패턴에 일치하는 OCI 컨테이너(Docker 등)에서 실행 중인 애플리케이션으로 계측을 제한한다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - container_name: '*testserver*'
    - container_name: 'my-app-*'
```

다음 예시는 이름에 `testserver`가 포함되거나 `my-app-`으로 시작하는 컨테이너에서 실행 중인 모든 프로세스를 탐색한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-namespace"></a>

### K8s 네임스페이스

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes 네임스페이스에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-pod-name"></a>

### K8s 파드 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes 파드에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-deployment-name"></a>

### K8s 디플로이먼트 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes Deployment에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-replicaset-name"></a>

### K8s 레플리카셋 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes ReplicaSet에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-statefulset-name"></a>

### K8s 스테이트풀셋 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes StatefulSet에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-daemonset-name"></a>

### K8s 데몬셋 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 Kubernetes DaemonSet에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-owner-name"></a>

### K8s 소유자 이름

이 셀렉터 속성은 이름이 제공한 glob에 일치하는 `Deployment`, `ReplicaSet`, `DaemonSet`, `StatefulSet`이 소유한 파드에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

<a id="k8s-pod-labels"></a>

### K8s 파드 레이블

이 셀렉터 속성은 레이블이 제공한 값(glob)에 일치하는 파드에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - k8s_namespace: frontend
      k8s_pod_labels:
        instrument: obi
```

위 예시는 `frontend` 네임스페이스에서 `instrument` 레이블 값이 glob `obi`에 일치하는 모든 파드를 탐색한다.

<a id="k8s-pod-annotations"></a>

### K8s 파드 어노테이션

이 셀렉터 속성은 어노테이션이 제공한 값(glob)에 일치하는 파드에서 실행 중인 애플리케이션으로 계측을 제한한다.

같은 `instrument` 항목에 다른 셀렉터를 지정하면 프로세스는 모든 셀렉터 속성에 일치해야 한다.

예를 들면 다음과 같다.

```yaml
discovery:
  instrument:
    - k8s_namespace: backend
      k8s_pod_annotations:
        obi.instrument: 'true'
```

위 예시는 `backend` 네임스페이스에서 `obi.instrument` 어노테이션 값이 glob `true`에 일치하는 모든 파드를 탐색한다.

<a id="exclude-services-from-instrumentation"></a>

## 서비스를 계측에서 제외

`exclude_instrument` 섹션에서는 계측에서 제외할 서비스의 선택 조건을 지정할 수 있다. 정의 형식은 이 문서의 [탐색 서비스](#discovery-services) 섹션에서 설명한 것과 같다.

이 옵션을 사용하면 옵저버빌리티 환경에 흔히 있는 서비스의 계측을 피할 수 있다. 예를 들어 Prometheus를 계측에서 제외할 때 사용한다.

### 예시: 특정 네임스페이스 제외

```yaml
discovery:
  instrument:
    - k8s_namespace: '*' # Instrument all namespaces
  exclude_instrument:
    - k8s_namespace: development # Except development namespace
    - k8s_namespace: staging # And staging namespace
```

### 예시: 레이블로 서비스 제외

```yaml
discovery:
  rules:
    - match:
        k8s_namespace: production
      exclude:
        k8s_pod_labels:
          skip-instrumentation: 'true'
```

이 예시에서 `skip-instrumentation`은 사용자가 정의한 Kubernetes 파드 레이블이다. 조직의 레이블 규칙에 따라 어떤 사용자 정의 레이블 키와 값이든 일치나 제외에 사용할 수 있다.

### 예시: 특정 실행 파일 제외

```yaml
discovery:
  rules:
    - match:
        open_ports: 80,443,8080
      exclude:
        exe_path: '*prometheus*'
        exe_path: '*grafana*'
```

<a id="default-exclude-services-from-instrumentation"></a>

## 기본 계측 제외 서비스

`default_exclude_instrument` 섹션은 OBI 자체(자체 계측), OpenTelemetry 컬렉터, 그 밖의 옵저버빌리티 컴포넌트의 계측을 비활성화한다. 메트릭 생성의 전체 비용을 줄이려고 여러 Kubernetes 시스템 네임스페이스의 계측도 비활성화한다. 다음 섹션에 제외되는 컴포넌트가 모두 정리되어 있다.

- `exe_path`로 제외되는 서비스: `*/obi`, `obi`, `*otelcol`,
  `*otelcol-contrib`, `*otelcol-contrib[!/]*`.
- `k8s_namespace`로 제외되는 서비스: `kube-system`, `kube-node-lease`,
  `local-path-storage`, `cert-manager`, `monitoring`, `gke-connect`,
  `gke-gmp-system`, `gke-managed-cim`, `gke-managed-filestorecsi`,
  `gke-managed-metrics-server`, `gke-managed-system`, `gke-system`,
  `gke-managed-volumepopulator`, `gatekeeper-system`.

OBI가 자신이나 다른 제외 컴포넌트를 계측하게 하려면 이 옵션을 변경한다.

참고: 이런 자체 계측을 활성화하려면 해당 컴포넌트를 `instrument` 섹션에도 포함해야 하며, 또는 그 컴포넌트가 더 넓은 포함 조건에 속해야 한다.

### 예시: 기본 제외 네임스페이스의 계측 활성화

`monitoring`처럼 기본적으로 제외되는 네임스페이스를 계측하려면 기본 제외 목록에서 제거하고 `instrument` 섹션에도 추가해야 한다.

다음 예시는 `monitoring` 네임스페이스의 계측을 활성화한다.

```yaml
discovery:
  # monitoring 네임스페이스를 계측에 포함한다
  instrument:
    - k8s_namespace: monitoring

  # 기본 제외를 재정의해 monitoring 네임스페이스를 제거한다
  # 다른 기본 제외는 유지하고 monitoring만 뺀 목록
  default_exclude_instrument:
    - exe_path: '{*/obi,obi,*otelcol,*otelcol-contrib,*otelcol-contrib[!/]*}'
    - k8s_namespace: kube-system
    - k8s_namespace: kube-node-lease
    - k8s_namespace: local-path-storage
    - k8s_namespace: cert-manager
    # 이 목록에서 monitoring 네임스페이스를 제거했다
    - k8s_namespace: gke-connect
    - k8s_namespace: gke-gmp-system
    - k8s_namespace: gke-managed-cim
    - k8s_namespace: gke-managed-filestorecsi
    - k8s_namespace: gke-managed-metrics-server
    - k8s_namespace: gke-managed-system
    - k8s_namespace: gke-system
    - k8s_namespace: gke-managed-volumepopulator
    - k8s_namespace: gatekeeper-system
```

### 예시: 모든 기본 제외 비활성화

모든 기본 제외를 비활성화해 OBI가 일치하는 모든 서비스(자신과 다른 옵저버빌리티 컴포넌트 포함)를 계측할 수 있게 하려면 `default_exclude_instrument`를 빈 목록으로 설정한다.

```yaml
discovery:
  instrument:
    - k8s_namespace: '*' # or specific namespaces/selectors

  # 빈 목록은 모든 기본 제외를 비활성화한다
  default_exclude_instrument: []
```

:::caution
모든 기본 제외를 비활성화하면 OBI가 자신이나 다른 텔레메트리 컬렉터를 계측할 때 리소스 사용량이 늘고 피드백 루프가 생길 수 있다. 프로덕션 환경에서는 이 구성을 주의해서 사용한다.
:::

<a id="skip-go-specific-tracers"></a>

## Go 전용 트레이서 건너뛰기

`skip_go_specific_tracers` 옵션은 **eBPF** 트레이서가 계측할 실행 파일을 검사할 때 Go 특성 감지를 비활성화한다. 트레이서는 범용 계측으로 대체하며, 이는 일반적으로 효율이 낮다.

<a id="exclude-otel-instrumented-services"></a>

## OTel로 계측된 서비스 제외

`exclude_otel_instrumented_services` 옵션은 이미 OpenTelemetry로 계측된 서비스의 OBI 계측을 비활성화한다. OBI는 흔히 Kubernetes 클러스터의 모든 서비스를 모니터링하도록 배포되므로, 계측 선택(또는 제외) 조건을 신중하게 만들지 않으면 이미 계측된 서비스를 모니터링하면서 텔레메트리 데이터가 중복될 수 있다. 불필요한 구성 부담을 피하려고 OBI는 메트릭과 트레이스를 게시하는 OpenTelemetry SDK 호출을 감시하다가, 자체 텔레메트리 데이터를 게시하는 서비스의 계측을 자동으로 끈다. 애플리케이션이 생성하는 텔레메트리 데이터가 OBI가 생성하는 메트릭 및 트레이스와 충돌하지 않으면 이 옵션을 끈다.

## 프로세스 컨텍스트 보강

OBI v0.12.1부터 OBI는 실험적인 OpenTelemetry `OTEL_CTX` 프로세스 컨텍스트 매핑을 게시하는 프로세스에서 문자열 리소스 속성과 메타데이터를 읽는다. OBI는 프로세스를 처음 발견할 때 확인한 뒤 1초에 한 번씩 갱신을 확인한다. 명시적으로 구성한 서비스 이름과 네임스페이스가 계속 우선한다.

Config v1에서는 `discovery.process_context_poll_interval`이나 `OTEL_EBPF_PROCESS_CONTEXT_POLL_INTERVAL`로 폴링 간격을 변경한다. 간격을 `0`으로 설정하면 최초 확인만 유지하고 이후 폴링을 비활성화한다. Config v2는 기본 간격을 사용하며 이 설정을 노출하지 않는다.

## 서비스 이름과 네임스페이스 재정의

계측 데이터를 OpenTelemetry나 Prometheus로 내보내면, OBI는 다른 계측 솔루션과의 상호 운용성을 높이려고 [OpenTelemetry Operator의 서비스 이름 규칙](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/auto-instrumentation/resource-attributes.md#how-resource-attributes-are-calculated-from-the-pods-metadata)을 따른다.

OBI는 다음 기준을 순서대로 사용해 서비스 이름과 네임스페이스를 자동으로 설정한다.

1. 계측한 프로세스나 컨테이너의 `OTEL_RESOURCE_ATTRIBUTES` 및
   `OTEL_SERVICE_NAME` 환경 변수로 설정한 리소스 속성.
2. Kubernetes에서는 다음 파드 어노테이션으로 설정한 리소스 속성:
   - `resource.opentelemetry.io/service.name`
   - `resource.opentelemetry.io/service.namespace`
3. Kubernetes에서는 다음 파드 레이블로 설정한 리소스 속성:
   - `app.kubernetes.io/name`은 서비스 이름을 설정한다
   - `app.kubernetes.io/part-of`는 서비스 네임스페이스를 설정한다
4. Kubernetes에서는 파드 소유자의 메타데이터에서 계산한 리소스 속성.
   (사용 가능 여부에 따라) 다음 순서를 따른다.
   - `k8s.deployment.name`
   - `k8s.replicaset.name`
   - `k8s.statefulset.name`
   - `k8s.daemonset.name`
   - `k8s.cronjob.name`
   - `k8s.job.name`
   - `k8s.pod.name`
   - `k8s.container.name`
5. Java 애플리케이션은 Spring Boot 애플리케이션 이름, JAR 매니페스트 제목,
   JAR 기본 이름 중 처음으로 사용 가능한 값.
6. 계측한 프로세스의 실행 파일 이름.

위 3번 항목의 Kubernetes 레이블은 구성으로 재정의할 수 있다.

YAML에서는 다음과 같다.

```yaml
attributes:
  kubernetes:
    resource_labels:
      service.name:
        # 처음으로 존재하는 파드 레이블에서 서비스 이름을 가져온다
        - override-svc-name
        - app.kubernetes.io/name
      service.namespace:
        # 처음으로 존재하는 파드 레이블에서 서비스 네임스페이스를 가져온다
        - override-svc-ns
        - app.kubernetes.io/part-of
```

이 설정들은 어노테이션 이름과 레이블 이름을 쉼표로 구분한 목록으로 받는다.

### 향상된 서비스 이름 조회(v0.5.0+)

v0.5.0부터 OBI에는 특히 동적이고 분산된 환경에서 서비스를 더 정확하게 식별하는 향상된 서비스 이름 해석 기능이 있다.

**개선 사항**:

1. **DNS 기반 해석**: OBI는 DNS 쿼리로 서비스 이름을 해석할 수 있어,
   애플리케이션이 실제로 사용하는 서비스 탐색 메커니즘과 더 잘 맞는다
2. **메타데이터 보강**: 컨테이너 런타임과 오케스트레이션 플랫폼을 비롯한 여러
   메타데이터 소스에서 향상된 조회를 수행한다

3. **연결 추적**: 클라이언트와 서버의 식별 정보를 모두 해석해 서비스 간 통신을
   더 잘 추적한다

**동작 방식**:

OBI는 서비스 간 네트워크 통신을 감지하면 구성에서 사용할 수 있는 소스를 다음 우선순위로 사용해 서비스 이름을 해석하려고 시도한다.

1. **Kubernetes 메타데이터 조회**: Kubernetes API에서 파드와 소유자 메타데이터를
   확인한다(기본 활성화)
2. **eBPF의 역방향 DNS**: 커널 수준에서 캡처한 DNS 응답을 사용한다(선택 사항,
   `OTEL_EBPF_NAME_RESOLVER_SOURCES=rdns` 필요)
3. **표준 DNS 역방향 조회**: IP 주소에 대해 역방향 DNS 쿼리를 수행한다(선택 사항,
   `OTEL_EBPF_NAME_RESOLVER_SOURCES=dns` 필요)

로컬 서비스 이름은 다음 우선순위 계층을 따른다.

1. `OTEL_SERVICE_NAME` 환경 변수(최우선)
2. `OTEL_RESOURCE_ATTRIBUTES` 환경 변수(service.name 키)
3. 서비스 이름 어노테이션(resource.opentelemetry.io/service.name)
4. 서비스 이름 레이블(예: app.kubernetes.io/name)
5. Kubernetes 파드 소유자 이름(예: Deployment 이름)(최하위)

이 개선 사항은 특히 다음 환경에서 유용하다.

- **서비스 메시 환경**: 서비스 라우팅에 DNS를 사용하는 환경
- **Kubernetes 클러스터**: 서비스 리소스와의 상관관계 개선
- **마이크로서비스 아키텍처**: 정확한 서비스 이름으로 더 나은 서비스 그래프
  시각화

**구성**:

Kubernetes 메타데이터 기반 서비스 조회는 기본적으로 활성화되어 있다. DNS 기반 해석 방식을 활성화하려면 이름 해석기 소스를 구성한다.

```bash
# Kubernetes 메타데이터와 표준 DNS 역방향 조회를 모두 활성화한다
export OTEL_EBPF_NAME_RESOLVER_SOURCES=k8s,dns

# 또는 eBPF로 캡처한 DNS 조회를 활성화한다(DNS 이벤트 캡처 필요)
export OTEL_EBPF_NAME_RESOLVER_SOURCES=k8s,rdns

# Kubernetes와 두 DNS 해석기 소스를 모두 활성화한다
export OTEL_EBPF_NAME_RESOLVER_SOURCES=k8s,dns,rdns

# 선택 사항: 캐시 크기 조정(기본값: 1024)
export OTEL_EBPF_NAME_RESOLVER_CACHE_LEN=2048

# 선택 사항: 캐시 TTL 조정(기본값: 5분)
export OTEL_EBPF_NAME_RESOLVER_CACHE_TTL=10m
```

Kubernetes 환경에서는 다음을 확인한다.

- 네트워크 정책이 DNS 쿼리를 허용한다(DNS 기반 해석을 사용하는 경우)
- CoreDNS 또는 동등한 DNS 서비스가 실행 중이다
- RDNS를 사용하면 eBPF 프로그램이 DNS 이벤트를 캡처할 수 있다

**이점**:

- **더 정확한 서비스 그래프**: 서비스 간 통신에 IP 대신 실제 서비스 이름이
  표시된다
- **더 나은 트레이스 상관관계**: 트레이스에 서비스 카탈로그와 일치하는 서비스
  이름이 표시된다
- **쉬운 문제 해결**: IP를 직접 조회하지 않고도 통신 중인 서비스를 식별할 수 있다

**예시**:

향상된 조회가 없으면 다음과 같이 보일 수 있다.

```console
service.name: "10.0.1.42"
peer.service: "10.0.2.15"
```

향상된 조회를 활성화하면 다음과 같다.

```console
service.name: "frontend"
peer.service: "backend-api"
```

### AWS Route53 엔드포인트 이름

v0.15.2부터 선택적으로 켜는 `route53` 해석기는 감지한 EC2 호스트에서 선택한 호스팅 영역의 이름에 엔드포인트 IP 주소를 매핑한다. Config v1에서는 다음과 같다.

```yaml
name_resolver:
  sources: [k8s, ecs, route53]
cloud_metadata:
  route53:
    hosted_zone_ids: [Z0123456789EXAMPLE]
    refresh_interval: 5m
```

환경 변수 `OTEL_EBPF_NAME_RESOLVER_SOURCES`, `OTEL_EBPF_NAME_RESOLVER_ROUTE53_HOSTED_ZONE_IDS`, `OTEL_EBPF_NAME_RESOLVER_ROUTE53_REFRESH_INTERVAL`은 이 필드들을 재정의한다. 이 소스를 활성화하면 호스팅 영역 ID가 필수이다. AWS SDK의 표준 자격 증명 구성을 사용하고 해당 영역에 `route53:ListResourceRecordSets` 권한을 부여한다.

Config v2에서는 소스 목록을 `extensions.obi.enrich.service_name.sources`에, Route53 설정을 `extensions.obi.enrich.enrichers.cloud.route53`에 둔다. 마이그레이션 명령은 Config v1 파일의 Route53 설정을 유지한다.

Kubernetes 이름과 ECS 이름은 Route53보다 우선하고, Route53은 캡처한 DNS 및 역방향 DNS보다 우선한다. 리터럴 A 레코드와 AAAA 레코드만 매핑에 사용하며, 별칭, CNAME, 와일드카드 레코드는 제외한다. 갱신에 실패하면 마지막으로 성공한 매핑을 유지한다. 각 OBI 인스턴스는 구성한 영역을 독립적으로 폴링하므로, 인스턴스 수와 영역 수에 맞춰 갱신 간격을 정한다. 폴링 동작과 이름 선택은 [Route53 레퍼런스](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/devdocs/route53-name-resolution.md)를 참고한다.
