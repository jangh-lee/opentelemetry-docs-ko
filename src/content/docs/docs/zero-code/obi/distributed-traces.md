---
title: OBI를 사용한 분산 트레이스
description: OBI의 분산 트레이스 지원을 알아본다.
sidebar:
  label: 분산 트레이스
---

<a id="introduction"></a>

## 소개

OBI는 일부 제한 사항과 커널 버전 제약이 있지만 애플리케이션의 분산 트레이스를 지원한다.

분산 트레이싱은 [W3C `traceparent`](https://www.w3.org/TR/trace-context/) 헤더 값을 전파하는 방식으로 구현된다. OBI는 수신 컨텍스트를 자동으로 읽는다. 송신 네트워크 수준 컨텍스트 전파는 기본적으로 비활성화되어 있으며 아래 설명대로 활성화해야 한다.

해당 전파 모드를 활성화하면 OBI는 수신 트레이스 컨텍스트를 읽고, 프로그램 실행을 추적하며, 송신 HTTP 또는 gRPC 요청에 `traceparent`를 추가한다. 애플리케이션이 이미 `traceparent`를 추가했다면 OBI는 자체 생성 컨텍스트 대신 그 값을 사용한다. 수신 컨텍스트를 찾을 수 없으면 W3C 명세에 따라 컨텍스트를 생성한다.

작업이 스레드, 고루틴, 태스크, 이벤트 루프 사이를 옮겨 다닐 때 OBI가 부모 요청을 선택하는 방식은 [트레이스 컨텍스트 연결](/docs/zero-code/obi/context-propagation/)을 참고한다.

## 호환성

OBI는 다음 구성에서 분산 트레이싱과 컨텍스트 전파를 지원한다.

| 영역 | 지원 버전 또는 환경 | 비고 |
| :---------------------------------------- | :---------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 네트워크 수준 HTTP/1 전파 | [OBI 호환성 요구 사항](/docs/zero-code/obi/#compatibility)을 충족하는 Linux 환경 | 프로그래밍 언어에 관계없이 동작한다. HTTPS에서는 전파가 OBI로 계측한 다른 서비스로 제한되며 프록시나 L7 로드 밸런서가 전파를 끊을 수 있다. |
| 네트워크 수준 HTTP/2 및 gRPC 전파 | gRPC `1.0+`를 포함한 평문 HTTP/2 | 언어에 관계없이 스트림별 HPACK `traceparent` 헤더를 사용한다. 일반적인 암호화 HTTP/2에는 네트워크 계층에서 컨텍스트를 주입할 수 없다. |
| Go 라이브러리 수준 컨텍스트 전파 | Go `1.18+` | 중첩 고루틴 최대 6단계까지 고루틴 컨텍스트 전파를 지원한다. 이 분산 트레이싱 기능은 일반적인 Go 라이브러리 수준 계측보다 최소 버전이 높다. |
| Node.js async hooks | Node.js `12.17+`, `13.0`–`13.9` 제외 | `SIGUSR1`을 사용자 정의로 처리하면 컨텍스트 전파에 방해가 될 수 있다. |
| Ruby Puma | Puma `5.0+`로 서빙하는 Ruby 애플리케이션 | 컨텍스트 전파를 지원하려면 Puma 서버가 필요하다. |
| Java 스레드 풀 | JDK `8+` | 추가로 문서화된 런타임 제약은 없다. |
| Python asyncio | GIL이 활성화된 64비트 CPython `3.9`–`3.14` | 아래 설명한 제한 사항과 함께 표준 asyncio 이벤트 루프와 `uvloop`를 지원한다. |

여기에 나열한 버전은 OBI가 분산 트레이싱 기능에서 명시적으로 지원하는 버전이다. 다른 버전도 동작할 수 있지만, 별도 언급이 없으면 문서화된 지원 범위에 포함되지 않는다. 특히 여기의 Go `1.18+` 요구 사항은 분산 트레이싱과 컨텍스트 전파에 적용된다. 그 밖의 OBI Go 라이브러리 수준 계측은 최소 버전이 더 낮다.

## 구현

트레이스 컨텍스트 전파는 두 가지 방식으로 구현된다.

1. 네트워크 수준에서 송신 헤더 정보를 쓰는 방식
2. Go는 라이브러리 수준에서 헤더 정보를 쓰는 방식

OBI는 서비스를 작성한 프로그래밍 언어에 따라 컨텍스트 전파 방식 중 하나 또는 둘 다를 사용한다. 여러 방식을 사용하는 이유는 eBPF로 메모리를 쓰는 기능이 커널 구성과 OBI에 부여한 Linux 시스템 capability에 좌우되기 때문이다. 이 주제에 관한 자세한 내용은 KubeCon NA 2024 발표 [So You Want to Write Memory with eBPF?](https://www.youtube.com/watch?v=TUiVX-44S9s)를 참고한다.

**네트워크 수준**의 컨텍스트 전파는 기본적으로 **비활성화**되어 있으며, 환경 변수 `OTEL_EBPF_BPF_CONTEXT_PROPAGATION=all`을 설정하거나 OBI 구성 파일을 수정해 활성화할 수 있다.

```yaml
ebpf:
  context_propagation: 'all'
```

### 네트워크 수준 컨텍스트 전파

네트워크 수준 컨텍스트 전파는 송신 HTTP 헤더와 TCP/IP 패킷 수준에 트레이스 컨텍스트 정보를 쓰는 방식으로 구현된다. HTTP 컨텍스트 전파는 다른 OpenTelemetry 기반 트레이싱 라이브러리와 완전히 호환된다. 즉 OBI로 계측한 서비스는 OpenTelemetry SDK로 계측한 서비스와 주고받을 때 트레이스 정보를 올바르게 전파한다. 네트워크 패킷 조정에는 [Linux Traffic Control(TC)](https://en.wikipedia.org/wiki/Tc_(Linux))을 사용하므로, Linux Traffic Control을 사용하는 다른 eBPF 프로그램이 OBI와 올바르게 체이닝되어야 한다. Cilium CNI 관련 고려 사항은 [Cilium 호환성](/docs/zero-code/obi/cilium-compatibility/) 가이드를 참고한다.

TLS로 암호화한 트래픽(HTTPS)에서는 OBI가 송신 HTTP 헤더에 트레이스 정보를 주입할 수 없어 대신 TCP/IP 패킷 수준에 주입한다. 이 제한 때문에 OBI는 OBI로 계측한 다른 서비스에만 트레이스 정보를 보낼 수 있다. L7 프록시와 로드 밸런서는 원래 패킷을 버리고 다운스트림으로 다시 보내므로 TCP/IP 컨텍스트 전파를 끊는다. OpenTelemetry SDK로 계측한 서비스에서 들어오는 트레이스 컨텍스트 정보의 파싱은 계속 동작한다.

gRPC를 포함한 평문 HTTP/2에서 OBI는 프로그래밍 언어에 관계없이 스트림별 `traceparent` HPACK 헤더를 주입하고 읽는다. TCP 옵션은 연결 범위이므로 다중화된 여러 스트림을 표현할 수 없다. 일반적인 암호화 HTTP/2에는 네트워크 계층에서 컨텍스트를 주입할 수 없다. Go 라이브러리 수준 계측은 암호화 전에 주입할 수 있다.

더 세밀한 제어가 필요하면 `context_propagation`에 `headers`, `tcp`, `headers,tcp`도 지정할 수 있다. 이전의 `http` 별칭은 제거되었다. 사용 중단(deprecated)된 `ip` 값은 효과가 없다.

이 방식의 컨텍스트 전파는 어떤 프로그래밍 언어에서도 동작하며, OBI를 `privileged` 모드로 실행하거나 `CAP_SYS_ADMIN`을 부여할 필요가 없다. 자세한 내용은 [분산 트레이스와 컨텍스트 전파](/docs/zero-code/obi/configure/metrics-traces-attributes/) 구성 섹션을 참고한다.

#### Kubernetes 구성

네트워크 수준 분산 트레이싱을 지원하도록 Kubernetes에 OBI를 배포할 때는 `DaemonSet` 방식을 권장한다.

다음 `Kubernetes` 구성을 사용해야 한다.

- OBI는 호스트 네트워크에 접근할 수 있는 `DaemonSet`으로 배포해야 한다
  (`hostNetwork: true`).
- 호스트의 `/sys/fs/cgroup` 경로를 로컬 `/sys/fs/cgroup` 경로로 볼륨 마운트해야
  한다.
- OBI 컨테이너에 `CAP_NET_ADMIN` capability를 부여해야 한다.

다음 YAML 조각은 OBI 배포 구성의 예시이다.

```yaml
spec:
  serviceAccount: obi
  hostPID: true # <-- Important. Required in DaemonSet mode so OBI can discover all monitored processes
  hostNetwork: true # <-- Important. Required in DaemonSet mode so OBI can see all network packets
  dnsPolicy: ClusterFirstWithHostNet
  containers:
    - name: obi
      resources:
        limits:
          memory: 120Mi
      terminationMessagePolicy: FallbackToLogsOnError
      image: 'docker.io/otel/ebpf-instrument:v1.0.0'
      imagePullPolicy: 'Always'
      env:
        - name: OTEL_EXPORTER_OTLP_ENDPOINT
          value: 'http://otelcol:4318'
        - name: OTEL_EBPF_KUBE_METADATA_ENABLE
          value: 'autodetect'
        - name: OTEL_EBPF_CONFIG_PATH
          value: '/config/obi-config.yml'
      securityContext:
        runAsUser: 0
        readOnlyRootFilesystem: true
        capabilities:
          add:
            - BPF # <-- Important. Required for most eBPF probes to function correctly.
            - SYS_PTRACE # <-- Important. Allows OBI to access the container namespaces and inspect executables.
            - NET_RAW # <-- Important. Allows OBI to use socket filters for http requests.
            - CHECKPOINT_RESTORE # <-- Important. Allows OBI to open ELF files.
            - DAC_READ_SEARCH # <-- Important. Allows OBI to open ELF files.
            - PERFMON # <-- Important. Allows OBI to load BPF programs.
            - NET_ADMIN # <-- Important. Allows OBI to inject HTTP and TCP context propagation information.
      volumeMounts:
        - name: cgroup
          mountPath: /sys/fs/cgroup # <-- Important. Allows OBI to monitor all newly sockets to track outgoing requests.
        - mountPath: /config
          name: obi-config
  tolerations:
    - effect: NoSchedule
      operator: Exists
    - effect: NoExecute
      operator: Exists
  volumes:
    - name: obi-config
      configMap:
        name: obi-config
    - name: cgroup
      hostPath:
        path: /sys/fs/cgroup
```

`/sys/fs/cgroup`이 OBI `DaemonSet`의 로컬 볼륨 경로로 마운트되지 않으면 일부 요청의 컨텍스트가 전파되지 않을 수 있다. 이 볼륨 경로는 새로 생성되는 소켓을 감시하는 데 사용한다.

#### 커널 버전 제한 사항

네트워크 수준 컨텍스트 전파의 수신 헤더 파싱은 BPF 루프를 추가해 사용해야 하므로 일반적으로 커널 5.17 이상이 필요하다.

RHEL 9.2 같은 일부 패치된 커널에는 이 기능이 백포트되어 있을 수 있다. 커널에 이 기능이 있지만 5.17보다 낮은 경우 OTEL_EBPF_OVERRIDE_BPF_LOOP_ENABLED를 설정하면 커널 검사를 건너뛴다.

<a id="go-context-propagation-by-instrumenting-at-library-level"></a>

### 라이브러리 수준 계측을 통한 Go 컨텍스트 전파

이 방식의 컨텍스트 전파는 Go 애플리케이션만 지원하며, eBPF의 사용자 메모리 쓰기 지원(`bpf_probe_write_user`)을 사용한다. 이 방식의 장점은 HTTP와 HTTPS에서 모두 동작한다는 점이다. HTTP/2와 gRPC에서 OBI는 새 연결과 재사용하는 연결에 컨텍스트를 주입할 수 있다. `bpf_probe_write_user`를 사용하려면 OBI에 `CAP_SYS_ADMIN`을 부여하거나 privileged 컨테이너로 실행해야 한다.

<a id="instrument-applications-that-use-the-go-trace-api"></a>

#### Go Trace API를 사용하는 애플리케이션 계측

OBI v0.11.0부터 OBI는 SDK를 등록하지 않고 OpenTelemetry Go Trace API를 사용하는 애플리케이션을 계측할 수 있다. 이 통합이 활성화되면 OBI는 Trace API 호출을 감지해, 생성된 수동 스팬을 eBPF 스팬과 함께 내보낸다. 이미 OpenTelemetry SDK를 등록한 애플리케이션은 계속 자체 SDK 텔레메트리를 관리하고 내보낸다. `otel.SetTracerProvider(auto.TracerProvider())` 호출을 비롯해 어떤 전역 `TracerProvider`든 등록하면 이 자동 활성화가 일어나지 않는다.

v0.15.2부터 OBI는 `go.opentelemetry.io/otel/trace`에 내장된 Auto SDK를 통해서도 스팬을 캡처한다. 이 경로는 v1.35.0부터 v1.46.0까지의 정확한 `.0` 릴리스에 해당하는, 교체(replace)하지 않은 정식 `otel` 및 `otel/trace` 모듈을 허용한다. 별도의 `go.opentelemetry.io/auto/sdk` 모듈은 선택 사항이다. 빈 컨텍스트와, 기록하지 않는 로컬 또는 원격 스팬 컨텍스트에서의 프로바이더 조회를 지원한다. 임의의 원격 부모 추출과 컨텍스트 전달은 여전히 제한된다.

OBI는 다음 조건을 모두 충족할 때만 이 통합을 활성화한다.

- 애플리케이션이 모듈 교체 없이, 지원하는 OpenTelemetry 모듈 버전과 체크섬
  조합을 사용한다.
- 실행 파일과 호스트가 지원하는 64비트 아키텍처를 사용한다.
- OBI가 필요한 심볼과 필드 레이아웃을 해석할 수 있다.
- OBI에 `bpf_probe_write_user`를 사용할 권한이 있다.

검사 중 하나라도 실패하면 Auto SDK는 비활성 상태로 남고 전역 Trace API로 생성한 스팬은 기록되지 않는다. OBI의 eBPF 계측은 계속 독립적으로 동작한다. OBI가 Trace API 호출을 감지할 수 있으면 스팬 이름, 부모 관계, 상태, 일부 기본 타입 속성이 담긴 부분 합성 스팬을 내보낼 수 있다. 이 스팬에는 계측 범위(instrumentation scope), 이벤트, 요청한 스팬 종류가 포함되지 않는다.

Auto SDK로 내보내는 각 스팬은 인코딩한 페이로드가 16 KiB 이내여야 한다. OBI는 그보다 큰 스팬을 메트릭이나 로그 메시지로 보고하지 않고 버린다. 통합을 활성화할 때도 알리지 않는다.

알려진 제한 사항과 후속 작업에는 [헤드 샘플링](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2793), [컨텍스트 전달](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2794), [외부 및 원격 부모와 `TraceState`](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2959), [더 큰 페이로드와 유실 관측](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2958), [로그 보강](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2932)이 있다.

지원하는 모듈 버전, 체크섬, 아키텍처 조합은 [활성화 적격성 표](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/SUPPORT_MATRIX.md#go-global-trace-api-and-auto-sdk-activation)를 참고한다. 업스트림 [Go Trace API 예시](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/tree/v1.0.0/examples/go-trace-api)와 [Auto SDK](/docs/zero-code/go/autosdk/) 문서도 살펴볼 수 있다.

#### 커널 무결성 모드 제한 사항

송신 HTTP/gRPC 요청 헤더에 `traceparent` 값을 쓰려면 OBI가 [**bpf_probe_write_user**](https://www.man7.org/linux/man-pages/man7/bpf-helpers.7.html) eBPF 헬퍼로 프로세스 메모리에 써야 한다. 커널 5.14부터(수정 사항은 5.10 계열에도 백포트되었다) Linux 커널이 `integrity` **lockdown** 모드로 실행 중이면 이 헬퍼는 보호되어 BPF 프로그램에서 사용할 수 없다. 커널 무결성 모드는 보통 커널에서 [**Secure Boot**](https://wiki.debian.org/SecureBoot)가 활성화되어 있으면 기본으로 켜지지만, 수동으로 활성화할 수도 있다.

OBI는 `bpf_probe_write_user` 헬퍼를 사용할 수 있는지 자동으로 확인하고, 커널 구성이 허용할 때만 컨텍스트 전파를 활성화한다. 다음 명령으로 Linux 커널의 **lockdown** 모드를 확인한다.

```shell
cat /sys/kernel/security/lockdown
```

해당 파일이 있고 모드가 `[none]`이 아니면 사용자 메모리에 쓰는 Go 라이브러리 수준 컨텍스트 전파를 사용할 수 없다. 네트워크 수준 전파는 다른 요구 사항을 충족하면 계속 동작할 수 있다.

#### 컨테이너 환경(Kubernetes 포함)에서의 Go 분산 트레이싱

커널 **lockdown** 모드 제한 때문에 도커와 Kubernetes 구성 파일은 **OBI 도커 컨테이너**에 호스트 시스템의 `/sys/kernel/security/` 볼륨을 마운트해야 한다. 그래야 OBI가 Linux 커널의 **lockdown** 모드를 올바르게 판별할 수 있다. 다음은 OBI가 **lockdown** 모드를 판별하는 데 필요한 정보를 확보하도록 하는 Docker compose 구성 예시이다.

```yaml
services:
  ...
  obi:
    image: 'docker.io/otel/ebpf-instrument:v1.0.0'
    environment:
      OTEL_EBPF_CONFIG_PATH: "/configs/obi-config.yml"
    volumes:
      - /sys/kernel/security:/sys/kernel/security
      - /sys/fs/cgroup:/sys/fs/cgroup
```

`/sys/kernel/security/` 볼륨을 마운트하지 않으면 OBI는 Linux 커널이 무결성 모드로 실행 중이 아니라고 가정한다.

### Go 채널 스팬 링크

OBI는 Go 채널을 통한 지원 대상 작업 전달에 대해 수신 측 스팬 링크를 실험적으로 생성한다. 송신 측과 수신 측 모두에 OBI가 생성한 활성 스팬이 있으면 수신 스팬이 송신 스팬에 링크된다. OBI는 트레이스 ID, 부모-자식 관계, 송신 스팬을 변경하지 않는다.

OBI가 대상 바이너리의 채널 런타임 오프셋을 해석할 수 있으면 Go 전용 트레이싱과 함께 이 동작이 자동으로 활성화된다. `runtime.chansend1`, `runtime.chanrecv1`, `runtime.chanrecv2`를 통한 직접적인 버퍼 없는 전달과 버퍼 있는 전달을 지원한다. `select`를 통한 채널 작업은 지원하지 않는다. 이 프로브를 비활성화하려면 Go 전용 트레이서를 비활성화한다. 채널 링크만 따로 끄는 옵션은 없다.

OBI는 `OTEL_SPAN_LINK_COUNT_LIMIT`을 준수하며, 잘못되었거나 중복되었거나 자신을 참조하는 링크는 버린다.

### Node.js 수동 스팬 캡처

OBI v0.12.1부터 OBI는 OpenTelemetry SDK를 등록하지 않은 Node.js 애플리케이션이 `@opentelemetry/api`로 생성한 스팬을 캡처할 수 있다. OBI는 이 수동 스팬을 트레이스 파이프라인으로 내보내고, 자동으로 캡처한 서버 스팬과 연관 짓는다. 애플리케이션이 SDK를 등록하면 OBI는 스팬 생성과 내보내기를 그 SDK에 맡긴다.

이 기능은 기본적으로 비활성화되어 있다. 기존 Config v1 배포는 `nodejs.manual_spans: true`나 `OTEL_EBPF_NODEJS_MANUAL_SPANS=true`로 활성화할 수 있다. Config v2는 대응하는 필드를 노출하지 않는다. 이 기능만을 위해 Config v1을 유지하지 말고 배포를 계속 Config v2로 마이그레이션한다.

OBI가 Node.js 인스펙터에 접근할 수 있어야 하며, 프로세스가 자체 `SIGUSR1` 핸들러를 등록하지 않아야 한다. CommonJS 로더가 접근할 수 없는 번들된 `@opentelemetry/api` 사본은 캡처되지 않는다. 자동 클라이언트 스팬은 현재 활성 수동 스팬의 자식이 아니라, 같은 서버 스팬 아래에서 수동 스팬과 형제 관계가 된다.

### uvloop를 사용하는 Python asyncio

OBI는 표준 이벤트 루프나 [`uvloop`](https://github.com/MagicStack/uvloop)를 사용하는 Python asyncio 워크로드의 컨텍스트 전파를 지원한다. GIL이 활성화된 64비트 CPython 3.9부터 3.14까지 지원한다. 프리 스레드 빌드는 지원하지 않는다.

네트워크 수준 컨텍스트 전파는 표준 이벤트 루프나 `uvloop`에서 실행되는 Python 애플리케이션에 적용되며, OBI가 비동기 작업을 자동으로 계측하고 트레이스 컨텍스트를 전파할 수 있게 한다. [소개](#introduction)에서 설명한 대로 컨텍스트 전파를 활성화하는 것 외에 추가 구성은 필요 없다.

`uvloop`에서는 `asyncio.start_server()`가 연관 지어지지 않는다. 수락 경로가 프로브를 건 태스크 컨텍스트 없이 C에서 실행되기 때문이다.
