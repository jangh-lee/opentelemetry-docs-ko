---
title: 문제 해결
description: OBI의 흔한 문제와 오류 해결
---

이 페이지에서는 OBI의 흔한 오류와 문제를 진단하고 해결하는 방법을 알아본다.

## 문제 해결 도구

OBI는 문제를 진단하고 해결하는 데 도움이 되는 다양한 도구와 구성 옵션을 제공한다.

### 상세 로깅

`log_level` 구성이나 `OTEL_EBPF_LOG_LEVEL` 환경 변수를 `debug`로 설정하면 OBI의 로그 상세 레벨(verbosity)을 높일 수 있다. 더 상세한 로그가 제공되어 문제 진단에 도움이 될 수 있다.

BPF 프로그램의 로깅을 활성화하려면 `ebpf.bpf_debug` 구성이나 `OTEL_EBPF_BPF_DEBUG` 환경 변수를 `true`로 설정한다. 로그가 대량으로 생성될 수 있으므로 **디버깅에만 사용한다**.

### 구성 로깅

기본적으로 OBI는 세 가지 소스의 구성을 병합한다. 우선순위가 낮은 것부터 나열하면 다음과 같다.

- 내장 기본 구성
- `--config` 플래그나 `OTEL_EBPF_CONFIG_PATH`로 제공하는 구성 파일
- 보통 `OTEL_EBPF_`로 시작하는 환경 변수

최종 병합 구성을 확인하면 도움이 될 때가 많다. `log_config` 구성 값(또는 `OTEL_EBPF_LOG_CONFIG` 환경 변수)을 사용하면 OBI가 시작할 때 최종 구성을 로그에 남기게 할 수 있다.

`log_config`는 다음 값을 지원한다.

- `yaml`: 최종 구성을 YAML 형식으로 로그에 남긴다. 구성 파일 구조와 일치하므로
  사람이 읽기에 가장 좋다
- `json`: 최종 구성을 JSON 형식으로 로그에 남긴다. 구조화된 한 줄이므로 로그
  전송 도구에 가장 적합하다

### 내부 메트릭

[OBI 내부 메트릭](/docs/zero-code/obi/metrics/#internal-metrics)을 구성해 성능과 내부 상태를 모니터링할 수 있다.

내부 메트릭을 켜려면 `internal_metrics.exporter`를 다음 값 중 하나로 구성한다.

- `disabled`(기본값): 내부 메트릭을 비활성화한다
- `prometheus`: HTTP 서버를 통해 Prometheus 형식으로 내부 메트릭을 내보낸다
- `otel`: OTLP 익스포터로 내부 메트릭을 내보낸다

### 디버그 트레이스 익스포터

OBI가 생성한 원시 트레이스 스팬을 디버깅하려면 `otel_traces_exporter.protocol` 구성 값이나 `OTEL_EXPORTER_OTLP_TRACES_PROTOCOL` 환경 변수를 `debug`로 설정한다. 그러면 원시 트레이스 스팬을 사람이 읽을 수 있는 형식으로 콘솔에 기록하며, 이는 `verbosity: detailed`인 OTel 컬렉터 debug 익스포터와 같다. 콘솔에 출력되는 스팬 예시는 다음과 같다.

```text
Traces	{"resource spans": 1, "spans": 1}
ResourceSpans #0
Resource SchemaURL:
Resource attributes:
     -> service.name: Str(flagd)
     -> telemetry.sdk.language: Str(go)
     -> telemetry.sdk.name: Str(opentelemetry)
     -> telemetry.distro.name: Str(opentelemetry-ebpf-instrumentation)
     -> telemetry.sdk.version: Str(main)
     -> host.name: Str(flagd-5cccb4c4f5-sfkcm)
     -> os.type: Str(linux)
     -> service.namespace: Str(opentelemetry-demo)
     -> k8s.owner.name: Str(flagd)
     -> k8s.kind: Str(Deployment)
     -> k8s.replicaset.name: Str(flagd-5cccb4c4f5)
     -> k8s.pod.name: Str(flagd-5cccb4c4f5-sfkcm)
     -> k8s.container.name: Str(flagd)
     -> k8s.deployment.name: Str(flagd)
     -> service.version: Str(2.0.2)
     -> k8s.namespace.name: Str(default)
     -> otel.library.name: Str(go.opentelemetry.io/obi)
ScopeSpans #0
ScopeSpans SchemaURL:
InstrumentationScope
Span #0
    Trace ID       : 63a2723a58e0033170e58b1ff27ef03d
    Parent ID      :
    ID             : fab47609b60cc4e0
    Name           : /opentelemetry.proto.collector.metrics.v1.MetricsService/Export
    Kind           : Client
    Start time     : 2025-11-28 16:10:35.4241749 +0000 UTC
    End time       : 2025-11-28 16:10:35.42555658 +0000 UTC
    Status code    : Unset
    Status message :
Attributes:
     -> rpc.method: Str(/opentelemetry.proto.collector.metrics.v1.MetricsService/Export)
     -> rpc.system.name: Str(grpc)
     -> rpc.response.status_code: Str(OK)
     -> server.address: Str(otel-collector.default)
     -> peer.service: Str(otel-collector.default)
     -> server.port: Int(4317)
```

OBI v0.6.0부터 `telemetry.sdk.name`은 가능한 경우 기반 SDK를 반영하며, OBI는 `telemetry.distro.name`으로 자신을 식별한다.

### 성능 프로파일러(pprof)

OBI는 성능 프로파일링을 위한 `pprof` 포트를 노출할 수 있다. 활성화하려면 `profile_port` 구성 값이나 `OTEL_EBPF_PROFILE_PORT` 환경 변수를 원하는 포트로 설정한다.

프로파일을 수집하고 분석하는 명령은 [OBI 프로파일링 가이드](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/82cd923dfbee956f95487b46e8371de12510cf11/devdocs/profiling.md)를 참고한다.

이는 고급 유스케이스이며 일반적으로는 필요 없다.

## 흔한 OBI 문제

이 섹션에서는 흔한 OBI 문제를 해결하는 방법을 다룬다.

<a id="missing-application-metrics-after-a-pod-restart"></a>

### 파드 재시작 후 애플리케이션 메트릭 누락

Kubernetes 파드가 시작되거나 재시작된 뒤 애플리케이션 메트릭이 계속 누락되는 경우가 있다. 이런 경우 OBI를 재시작해 본다. 원인은 확인되지 않았다. 배포를 테스트할 때는 워크로드 재시작 후에도 메트릭이 나타나는지 확인한다.

<a id="reported-span-timestamp-anomalies"></a>

### 보고된 스팬 타임스탬프 이상

[이슈 #2568](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2568)은 OpenShift 4.16의 OBI v0.9.0/v0.10.0에서, 같은 노드 트레이스와 노드 간 트레이스 모두에서 자식 스팬의 시작 타임스탬프가 부모보다 이르다고 보고한다. 보고자는 이후 증상이 [OBI를 생성한 뒤 대략 처음 18시간에 국한된 것으로 보인다](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2568#issuecomment-4885235257)고 말했다.

[v1.0.0 릴리스 노트](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v1.0.0)는 이를 해결되지 않은 제한 사항으로 남겨 두었다. 이 이슈는 애플리케이션 언어나 프로토콜을 특정하지 않았고, 재현 절차를 제공하지 않았으며, v1.0.0에서의 재현도 확인하지 않았다.

### OBI 실행 중 ClickHouse 인스턴스 비정상 종료

OBI와 같은 노드에서 [Clickhouse](https://github.com/ClickHouse/ClickHouse)를 실행하면, 다음과 같은 로그와 함께 ClickHouse가 비정상 종료하는 것을 볼 수 있다.

```text
Application: Code: 246. DB::Exception: Calculated checksum of the executable (...) does not correspond to the reference checksum ...
```

이 문제는 OBI가 ClickHouse 바이너리에 eBPF uprobe를 연결하기 때문일 가능성이 크다. [관련 GitHub](https://github.com/ClickHouse/ClickHouse/issues/83637) 이슈에서 이 동작을 설명한다.

> uprobe를 연결할 때 커널은 대상 프로세스 메모리를 수정해 연결 주소에 트랩
> 명령어를 삽입한다. 이 때문에 ClickHouse 바이너리의 체크섬 검증이 시작 중에
> 실패한다.

**해결 방법:**

[skip_binary_checksum_checks](https://clickhouse.com/docs/operations/server-configuration-parameters/settings#skip_binary_checksum_checks) 플래그를 지정해 ClickHouse를 시작한다

### Go 애플리케이션이나 TLS 요청의 텔레메트리 데이터 누락

Go 애플리케이션이나 TLS 요청(HTTPS 통신 등)에서 오는 텔레메트리가 누락되면 uprobe를 연결할 권한이 부족해서일 수 있다. 일부 커널은 `CAP_SYS_ADMIN` 없이는 `perf_event_open()`을 차단한다. v0.14.0에서 OBI는 Go 애플리케이션과 TLS 요청에 사용하는 프로브를 포함해 대부분의 uprobe와 kprobe에서 tracefs로 대체한다. 이 프로브가 실패하면 tracefs를 사용할 수 있는지, OBI에 [필요한 capability](/docs/zero-code/obi/security/)가 있는지 확인한다. Go 라이브러리 수준 컨텍스트 전파를 비롯해 `bpf_probe_write_user()`를 사용하는 기능에는 여전히 `CAP_SYS_ADMIN`이 필요하다.

이 문제를 해결하려면 `OTEL_EBPF_LOG_LEVEL=debug`로 OBI 상세 로깅을 활성화한다. uprobe 연결이 "setting uprobe (offset)..."와 함께 실패하면 디버그 로그에서 perf event 오류와 tracefs 오류를 모두 확인한다.

**해결 방법:**

tracefs를 사용할 수 없거나 기능에 `bpf_probe_write_user()`가 필요하면 다음 중 하나를 선택한다.

- OBI를 privileged로 실행한다.
- 배포 보안 구성의 capability 목록에 `CAP_SYS_ADMIN`을 추가한다.

<a id="client-metrics-or-spans-attributed-to-the-wrong-service"></a>

### 클라이언트 메트릭이나 스팬이 잘못된 서비스에 귀속됨

OBI가 호스트 PID 네임스페이스에 접근할 수 있는 상태(예: Docker Compose의 `pid: host`나 Kubernetes의 `hostPID: true`)에서 [열린 포트](/docs/zero-code/obi/configure/service-discovery/#open-ports)로 서비스를 선택하면, 예상하지 못한 송신(클라이언트) 메트릭이나 스팬이 서비스에 귀속될 수 있다. 흔한 증상은 `GET /v1.43/containers/json` 같은 Docker Engine API 호출이 의미 없는 `server.port`와 `telemetry.sdk.language=go`를 가진 클라이언트 요청으로 보고되는 것이다. 대상 서비스가 Go로 작성되지 않았어도 그렇다.

```text
http_client_request_body_size_bytes_sum{
  http_request_method="GET",
  http_route="/v1.43/containers/json",
  server_address="docker", server_port="4",
  service_name="python-service", telemetry_sdk_language="go", ...
}
```

**원인:**

컨테이너 포트를 게시하면(예: Docker의 `-p 7773:7773`이나 Compose의 `ports:` 항목), 호스트 측 포워더 프로세스가 호스트 네트워크 네임스페이스에서 해당 포트를 수신 대기한다. 컨테이너 런타임에 따라 이 프로세스는 `docker-proxy`(userland proxy를 활성화한 Docker)이거나 그에 상응하는 에이전트이다.

OBI는 호스트 프로세스를 볼 수 있고 포워더는 선택한 것과 같은 포트를 수신 대기하므로, OBI는 포워더를 `open_ports` 조건에 일치시켜 서비스의 식별 정보로 계측한다. 포워더(호스트 네트워크 네임스페이스)와 실제 서비스(컨테이너 네트워크 네임스페이스)가 모두 실제로 그 포트를 수신 대기하므로 포트만으로는 구분할 수 없다. 포워더는 대개 Go 바이너리이므로 스팬에 `telemetry.sdk.language=go`가 붙는다. Docker 소켓을 통한 Docker Engine API 호출처럼 포워더 자체가 만드는 트래픽이 서비스에 귀속된다.

**해결 방법:**

실행 파일 경로로 포워더를 계측에서 제외한다.

```yaml
discovery:
  exclude_instrument:
    - exe_path: '{*/docker-proxy,*/scon-agent}'
```

또는 열린 포트보다 구체적인 조건으로 서비스를 선택해, 우연히 포트를 공유하는 호스트 측 포워더가 일치하지 않게 한다. 예를 들어 [실행 파일 경로](/docs/zero-code/obi/configure/service-discovery/#executable-path), [Kubernetes 메타데이터](/docs/zero-code/obi/configure/service-discovery/#k8s-namespace), [컨테이너 이름](/docs/zero-code/obi/configure/service-discovery/#container-name) 셀렉터를 사용한다.

## v0.7.0 마이그레이션: 네트워크 포트 추측 변경

OBI v0.7.0에는 호환성을 깨는 변경이 있다. **네트워크 포트 추측이 이제 기본적으로 비활성화된다**. 이 변경은 네트워크 플로우에서 알 수 없는 시작 측에 대해 가정하지 않으므로 네트워크 메트릭의 정확도를 높인다.

### 변경 내용

v0.6.0 이하에서 OBI는 시작 측을 판별할 수 없는 네트워크 플로우에서 어느 엔드포인트가 클라이언트이고 어느 쪽이 서버인지 추측하려고 했다. 이 추측은 순서 기반 휴리스틱(보통 낮은 포트 번호를 서버로, 높은 포트 번호를 클라이언트로 가정)을 바탕으로 했다.

v0.7.0에서는 이 추측이 기본적으로 비활성화되며, 그 결과는 다음과 같다.

- OBI가 시작 측을 판별할 수 없는 플로우에서는 `client.port`와 `server.port`
  속성이 비어 있을 수 있다
- 네트워크 메트릭은 더 정확해지지만 알 수 없는 플로우의 정보는 사라질 수 있다

### 마이그레이션 방법

이전 동작에 의존하며 시작 측을 알 수 없는 경우에도 `client.port`와 `server.port`를 추론하려면, 순서 기반 휴리스틱의 포트 추측을 다시 활성화한다.

**YAML 구성:**

```yaml
network:
  guess_ports: ordinal
```

**환경 변수:**

```sh
OTEL_EBPF_NETWORK_GUESS_PORTS=ordinal
```

자세한 내용은 [네트워크 구성 문서](/docs/zero-code/obi/network/config/)를 참고한다.

### 권장 사항

필요한 특정 유스케이스가 없으면 포트 추측을 비활성화한 상태로 두기를 권장한다. 기본 동작은 잘못 분류될 가능성이 낮은, 더 깔끔하고 정확한 네트워크 메트릭을 제공한다.
