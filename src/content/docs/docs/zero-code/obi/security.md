---
title: OBI 보안, 권한, capability
description: OBI에 필요한 권한과 capability
sidebar:
  label: 보안
---

OBI가 애플리케이션을 계측하려면 `/proc` 파일 시스템 읽기, eBPF 프로그램 로드, 네트워크 인터페이스 필터 관리 같은 다양한 Linux 인터페이스에 접근해야 한다. 이런 작업 중 상당수에는 상승된 권한이 필요하다. 가장 간단한 방법은 OBI를 root로 실행하는 것이지만, 전체 root 접근이 바람직하지 않은 환경에는 맞지 않을 수 있다. 이를 해결하기 위해 OBI는 현재 구성에 필요한 특정 Linux 커널 capability만 사용하도록 설계되었다.

## Linux 커널 capability

Linux 커널 capability는 특권 작업에 대한 접근을 세밀하게 제어하는 체계이다. 프로세스에 전체 슈퍼유저나 root 접근을 주지 않고 특정 권한만 부여할 수 있어, 최소 권한 원칙을 지켜 보안을 높인다. capability는 보통 root에 속하는 권한을 커널의 더 작은 특권 작업으로 나눈다.

capability는 프로세스와 실행 파일에 부여한다. 관리자는 `setcap` 같은 도구로 바이너리에 특정 capability를 부여해, root로 실행하지 않고도 필요한 작업만 수행하게 할 수 있다. 예:

```shell
sudo setcap cap_net_admin,cap_net_raw+ep myprogram
```

이 예시는 `myprogram`에 `CAP_NET_ADMIN`과 `CAP_NET_RAW` capability를 부여해, 전체 슈퍼유저 권한 없이 네트워크 설정을 관리할 수 있게 한다.

capability를 신중하게 골라 부여하면 프로세스가 필요한 일을 하면서도 권한 상승 위험을 낮출 수 있다.

자세한 내용은 [capabilities 매뉴얼 페이지](https://man7.org/linux/man-pages/man7/capabilities.7.html)를 참고한다.

## OBI 동작 모드

OBI는 *애플리케이션 옵저버빌리티*와 *네트워크 옵저버빌리티*라는 두 가지 모드로 동작할 수 있다. 두 모드는 상호 배타적이지 않으며 필요에 따라 함께 사용할 수 있다. 모드 활성화에 관한 자세한 내용은 [구성 문서](/docs/zero-code/obi/configure/options/)를 참고한다.

OBI는 구성을 읽고 필요한 capability를 확인하며, 누락된 것이 있으면 경고를 표시한다. 예:

```shell
time=2025-01-27T17:21:20.197-06:00 level=WARN msg="Required system capabilities not present, OBI may malfunction" error="the following capabilities are required: CAP_DAC_READ_SEARCH, CAP_BPF, CAP_CHECKPOINT_RESTORE"
```

그런 다음 OBI는 실행을 계속하려고 시도하지만, capability가 누락되어 있으면 나중에 오류가 발생할 수 있다.

`OTEL_EBPF_ENFORCE_SYS_CAPS=1`을 설정하면 필요한 capability를 사용할 수 없을 때 OBI가 즉시 실패한다.

## OBI에 필요한 capability 목록

OBI가 기능을 수행하려면 다음 capability가 필요하다.

| Capability | OBI에서의 용도 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CAP_BPF` | 일반 BPF 기능과 소켓 필터(`BPF_PROG_TYPE_SOCK_FILTER`) 프로그램을 활성화한다. *네트워크 옵저버빌리티 모드*에서 네트워크 플로우를 캡처하는 데 사용한다. |
| `CAP_NET_RAW` | `AF_PACKET` raw 소켓을 생성하는 데 사용한다. 이는 *네트워크 옵저버빌리티 모드*에서 네트워크 플로우를 캡처하는 소켓 필터 프로그램을 연결하는 메커니즘이다. |
| `CAP_NET_ADMIN` | `BPF_PROG_TYPE_SCHED_CLS` TC 프로그램을 로드하는 데 필요하다. 이 프로그램은 _네트워크 및 애플리케이션 옵저버빌리티_ 모두에서 네트워크 플로우 캡처와 트레이스 컨텍스트 전파에 사용한다. |
| `CAP_PERFMON` | 트레이스 컨텍스트 전파, 일반적인 _애플리케이션 옵저버빌리티_, 네트워크 플로우 모니터링에 사용한다. TC 프로그램의 직접 패킷 접근, 커널에 eBPF 프로브 로드, 이 프로그램들이 사용하는 포인터 연산을 허용한다. |
| `CAP_DAC_READ_SEARCH` | 커널 버전을 판별하기 위한 `/proc/self/mem` 접근. OBI가 활성화할 지원 기능 집합을 결정하는 데 사용한다. |
| `CAP_CHECKPOINT_RESTORE` | `/proc` 파일 시스템의 심볼릭 링크 접근. OBI가 다양한 프로세스 및 시스템 정보를 얻는 데 사용한다. |
| `CAP_SYS_PTRACE` | `/proc/pid/exe`와 실행 모듈 접근. OBI가 실행 파일 심볼을 스캔하고 프로그램의 여러 부분을 계측하는 데 사용한다. |
| `CAP_SYS_RESOURCE` | 사용 가능한 locked memory 양을 늘린다. **커널 < 5.11**에서만 해당 |
| `CAP_SYS_ADMIN` | 라이브러리 수준 Go 트레이스 컨텍스트 전파를 비롯해 `bpf_probe_write_user()`를 사용하는 기능과 BPF 메트릭 익스포터의 BTF 데이터 접근. 대부분의 프로브 연결에는 더는 필요하지 않다. |

<a id="required-host-mount-for-context-propagation"></a>

## 컨텍스트 전파에 필요한 호스트 마운트

OBI v0.12.0부터 커널 버전 6.6.128+, 6.12.75+, 6.18.14+, 6.19+에서는 호스트의 `/sys/kernel/tracing` 디렉터리를 OBI 컨테이너의 같은 경로에 마운트해야 한다. OBI는 이를 사용해 FIONREAD 보정 검사를 실행한다. 이 마운트가 없으면 OBI는 검사를 수행할 수 없고, 잘못된 트레이스 데이터가 생성되지 않도록 컨텍스트 전파를 자동으로 비활성화한다.

Kubernetes에서 이 마운트를 제공하려면 파드 스펙에 다음을 추가한다.

```yaml
spec:
  containers:
    - name: obi
      volumeMounts:
        - name: tracefs
          mountPath: /sys/kernel/tracing
  volumes:
    - name: tracefs
      hostPath:
        path: /sys/kernel/tracing
        type: Directory
```

<a id="performance-monitoring-tasks"></a>

### 성능 모니터링 작업

`CAP_PERFMON` 접근은 `kernel.perf_event_paranoid` 커널 설정이 관리하는 `perf_events` 접근 제어를 받는다. 이 설정은 `sysctl`이나 `/proc/sys/kernel/perf_event_paranoid` 파일 수정으로 조정할 수 있다. `kernel.perf_event_paranoid`의 기본값은 일반적으로 `2`이며, [커널 문서](https://www.kernel.org/doc/Documentation/sysctl/kernel.txt)의 `perf_event_paranoid` 섹션과 [perf-security 문서](https://www.kernel.org/doc/Documentation/admin-guide/perf-security.rst)에 더 상세히 설명되어 있다.

일부 Linux 배포판은 `kernel.perf_event_paranoid`에 더 높은 수준을 정의한다. 예를 들어 Debian 기반 배포판은 `kernel.perf_event_paranoid=3`도 [사용하며](https://lwn.net/Articles/696216/), 이 경우 `CAP_SYS_ADMIN` 없이는 `perf_event_open()`이 차단될 수 있다. v0.14.0부터 OBI는 PMU 접근이 차단되면 tracefs로 대체하므로, 대부분의 uprobe와 kprobe는 `CAP_SYS_ADMIN` 없이도 연결할 수 있다. `bpf_probe_write_user()`로 애플리케이션 메모리에 쓰는 기능에는 여전히 `CAP_SYS_ADMIN`이 필요하다. tracefs를 사용할 수 없으면 호스트 보안 정책을 조정하거나 사용하는 기능에 필요한 capability를 부여한다.

### AKS/EKS에 배포

AKS와 EKS 커널은 `kernel.perf_event_paranoid > 1`로 설정되어 있을 수 있다. v0.14.0부터 OBI는 대부분의 프로브 연결에서 tracefs로 대체할 수 있다. PMU 접근이나 `bpf_probe_write_user()`가 필요한 기능은 [성능 모니터링 작업](#performance-monitoring-tasks)을 참고한다.

`CAP_PERFMON`만 사용하려면 노드에 `kernel.perf_event_paranoid = 1`을 설정하도록 구성할 수 있다. 몇 가지 방법의 예시를 제공하지만, 결과는 환경에 따라 다를 수 있다.

#### AKS

##### AKS 구성 파일 생성

```json
{
  "sysctls": {
    "kernel.sys_paranoid": "1"
  }
}
```

##### AKS 클러스터 생성 또는 업데이트

```sh
az aks create --name myAKSCluster --resource-group myResourceGroup --linux-os-config ./linuxosconfig.json
```

자세한 내용은 "[Azure Kubernetes Service(AKS) 노드 풀의 노드 구성 사용자 정의](https://learn.microsoft.com/en-us/azure/aks/custom-node-configuration?tabs=linux-node-pools)"를 참고한다.

#### EKS(EKS Anywhere 구성 사용)

##### EKS Anywhere 구성 파일 생성

```yaml
apiVersion: anywhere.eks.amazonaws.com/v1alpha1
kind: VSphereMachineConfig
metadata:
  name: machine-config
spec:
  hostOSConfiguration:
    kernel:
      sysctlSettings:
        kernel.sys_paranoid: '1'
```

##### EKS Anywhere 클러스터 배포 또는 업데이트

```sh
eksctl create cluster --config-file hostosconfig.yaml
```

#### EKS(노드 그룹 설정 수정)

##### 노드 그룹 업데이트

```yaml
apiVersion: eks.eks.amazonaws.com/v1beta1
kind: ClusterConfig
...
nodeGroups:
  - ...
    os: Bottlerocket
    eksconfig:
      ...
      sysctls:
        kernel.sys_paranoid: "1"
```

AWS Management Console, AWS CLI 또는 `eksctl`을 사용해 업데이트한 구성을 EKS 클러스터에 적용한다.

자세한 내용은 [EKS 호스트 OS 구성 문서](https://anywhere.eks.amazonaws.com/docs/getting-started/optional/hostosconfig/)를 참고한다.

## 예시 시나리오

다음 예시 시나리오는 root가 아닌 사용자로 OBI를 실행하는 방법을 보여 준다.

### 소켓 필터를 통한 네트워크 메트릭

필요한 capability:

- `CAP_BPF`
- `CAP_NET_RAW`

필요한 capability를 설정하고 OBI를 시작한다.

```shell
sudo setcap cap_bpf,cap_net_raw+ep ./bin/obi
OTEL_EBPF_METRICS_FEATURES=network OTEL_EBPF_NETWORK_PRINT_FLOWS=1 bin/obi
```

### 트래픽 제어를 통한 네트워크 메트릭

필요한 capability:

- `CAP_BPF`
- `CAP_NET_ADMIN`
- `CAP_PERFMON`

필요한 capability를 설정하고 OBI를 시작한다.

```shell
sudo setcap cap_bpf,cap_net_admin,cap_perfmon+ep ./bin/obi
OTEL_EBPF_METRICS_FEATURES=network OTEL_EBPF_NETWORK_PRINT_FLOWS=1 OTEL_EBPF_NETWORK_SOURCE=tc bin/obi
```

### 애플리케이션 옵저버빌리티

필요한 capability:

- `CAP_BPF`
- `CAP_DAC_READ_SEARCH`
- `CAP_CHECKPOINT_RESTORE`
- `CAP_PERFMON`
- `CAP_NET_RAW`
- `CAP_SYS_PTRACE`

필요한 capability를 설정하고 OBI를 시작한다.

```shell
sudo setcap cap_bpf,cap_checkpoint_restore,cap_dac_read_search,cap_perfmon,cap_net_raw,cap_sys_ptrace+ep ./bin/obi
OTEL_EBPF_OPEN_PORT=8080 OTEL_EBPF_TRACE_PRINTER=text bin/obi
```

### 트레이스 컨텍스트 전파를 포함한 애플리케이션 옵저버빌리티

필요한 capability:

- `CAP_BPF`
- `CAP_DAC_READ_SEARCH`
- `CAP_CHECKPOINT_RESTORE`
- `CAP_PERFMON`
- `CAP_NET_RAW`
- `CAP_SYS_PTRACE`
- `CAP_NET_ADMIN`
- 커널 5.10 이상에서 Go 라이브러리 수준 트레이스 컨텍스트 전파에는
  `CAP_SYS_ADMIN`

필요한 capability를 설정하고 OBI를 시작한다.

```shell
sudo setcap cap_bpf,cap_checkpoint_restore,cap_dac_read_search,cap_perfmon,cap_net_raw,cap_sys_ptrace,cap_net_admin,cap_sys_admin+ep ./bin/obi
OTEL_EBPF_BPF_CONTEXT_PROPAGATION=all OTEL_EBPF_OPEN_PORT=8080 OTEL_EBPF_TRACE_PRINTER=text bin/obi
```

## 내부 eBPF 트레이서 capability 요구 사항 레퍼런스

OBI는 기반 기능을 구현하는 eBPF 프로그램 집합인 *트레이서*를 사용한다. 트레이서는 여러 종류의 eBPF 프로그램을 로드해 사용할 수 있으며, 프로그램마다 필요한 capability가 다르다.

아래 목록은 각 내부 트레이서와 필요한 capability를 연결한 것으로, 개발자, 기여자, OBI 내부에 관심 있는 사람을 위한 참고 자료이다.

**(네트워크 옵저버빌리티) 소켓 플로우 수집기:**

- `CAP_BPF`: `BPF_PROG_TYPE_SOCK_FILTER`용
- `CAP_NET_RAW`: `AF_PACKET` 소켓을 생성하고 네트워크 인터페이스에 소켓 필터를
  연결

**(네트워크 옵저버빌리티) 플로우 수집기(tc):**

- `CAP_BPF`
- `CAP_NET_ADMIN`: 네트워크 트래픽 검사에 사용하는 `PROG_TYPE_SCHED_CLS` eBPF TC
  프로그램 로드
- `CAP_PERFMON`: `struct __sk_buff::data`를 통한 패킷 메모리 직접 접근과 eBPF
  프로그램의 포인터 연산 허용

**(애플리케이션 옵저버빌리티) 감시자(Watcher):**

- `CAP_BPF`
- `CAP_CHECKPOINT_RESTORE`
- `CAP_DAC_READ_SEARCH`: 커널 버전을 판별하기 위한 `/proc/self/mem` 접근
- `CAP_PERFMON`: 포인터 연산이 필요한 `BPF_PROG_TYPE_KPROBE` eBPF 프로그램 로드

**(애플리케이션 옵저버빌리티) Go 이외 언어 지원:**

- `CAP_BPF`
- `CAP_DAC_READ_SEARCH`
- `CAP_CHECKPOINT_RESTORE`
- `CAP_PERFMON`
- `CAP_NET_RAW`: 네트워크 인터페이스에 `obi_socket__http_filter`를 연결하는 데
  사용하는 `AF_PACKET` 소켓 생성
- `CAP_SYS_PTRACE`: `/proc/pid/exe`와 `/proc`의 다른 노드 접근

**(애플리케이션 및 네트워크 옵저버빌리티) TC 모드 네트워크 모니터링과 컨텍스트 전파:**

- `CAP_BPF`
- `CAP_DAC_READ_SEARCH`
- `CAP_PERFMON`
- `CAP_NET_ADMIN`: 트레이스 컨텍스트 전파와 네트워크 모니터링에서 사용하는
  `BPF_PROG_TYPE_SCHED_CLS`, `BPF_PROG_TYPE_SOCK_OPS`,
  `BPF_PROG_TYPE_SK_MSG`의 로드 허용

**(애플리케이션 옵저버빌리티) GO 트레이서:**

- `CAP_BPF`
- `CAP_DAC_READ_SEARCH`
- `CAP_CHECKPOINT_RESTORE`
- `CAP_PERFMON`
- `CAP_NET_RAW`: 네트워크 인터페이스에 `obi_socket__http_filter`를 연결하는 데
  사용하는 `AF_PACKET` 소켓 생성
- `CAP_SYS_PTRACE`: `/proc/pid/exe`와 `/proc`의 다른 노드 접근
- `CAP_SYS_ADMIN`: 프로브 기반(`bpf_probe_write_user()`) 라이브러리 수준 컨텍스트
  전파
