---
title: OpenTelemetry 컬렉터 리시버로서의 OBI
description: 중앙 집중식 텔레메트리 처리를 위해 OpenTelemetry 컬렉터의 리시버 컴포넌트로 OBI를 사용하는 방법을 알아본다.
sidebar:
  label: 컬렉터 리시버
---

:::note
OBI v0.11.0 이상은 OBI 컬렉터(Collector) 리시버에서 Config v1과 Config v2를 지원한다. 이 페이지의 예시는 Config v1을 사용한다. Config v2로 리시버를 구성하려면 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/#collector-receiver-configuration)를 참고하거나 [리시버 마이그레이션 안내](/docs/zero-code/obi/configure/migrate-to-config-v2/#migrate-a-collector-receiver)를 따른다.
:::

v0.5.0부터 OBI는 [OpenTelemetry 컬렉터](/docs/collector/) 안에서 리시버 컴포넌트로 실행할 수 있다. 이렇게 통합하면 OBI의 제로 코드 eBPF 계측을 활용하면서 컬렉터의 강력한 처리 파이프라인도 사용할 수 있다.

## 개요

OBI를 컬렉터 리시버로 실행하면 두 도구의 강점을 결합할 수 있다.

**OBI의 강점**:

- eBPF를 사용하는 제로 코드 계측
- 자동 서비스 탐색
- 낮은 오버헤드의 옵저버빌리티

**OpenTelemetry 컬렉터의 강점**:

- 통합 텔레메트리 파이프라인
- 풍부한 프로세서(샘플링, 필터링, 변환)
- 여러 익스포터(백엔드, 형식)
- 중앙 집중식 구성

## 컬렉터 리시버 모드를 사용하는 경우

### 적합한 유스케이스

- **중앙 집중식 처리**: 모든 텔레메트리를 통합 파이프라인으로 흐르게 하려는 경우
- **복잡한 처리**: 컬렉터가 제공하는 고급 샘플링, 필터링, 보강이 필요한 경우
- **여러 백엔드**: 여러 옵저버빌리티 플랫폼으로 데이터를 보내는 경우
- **컴플라이언스 요구 사항**: 데이터의 민감 정보 삭제(redaction)나 PII 제거를
  위한 텔레메트리 처리가 필요한 경우
- **배포 단순화**: OBI와 컬렉터 프로세스를 따로 두지 않고 단일 바이너리를
  사용하려는 경우

### 독립 실행형 OBI를 사용해야 하는 경우

- **단순한 배포**: 단일 백엔드로 직접 내보내는 것으로 충분한 경우
- **엣지 환경**: 리소스가 제한되어 전체 컬렉터를 실행하기에 너무 무거운 경우
- **테스트/개발**: 컬렉터 구성 없이 빠르게 설정하려는 경우

## 아키텍처 비교

### 독립 실행형 OBI

```mermaid
graph TD
    App[Application]
    OBI[OBI<br/>eBPF instrumentation]
    Backend[Backend]

    App --> OBI
    OBI -->|OTLP| Backend
```

### 컬렉터 리시버로서의 OBI

```mermaid
graph TD
    App[Application]

    subgraph Collector[OpenTelemetry Collector]
        OBI[OBI Receiver<br/>eBPF instrumentation]
        Processors[Processors<br/>sampling, filtering, enrichment]
        Exporters[Exporters<br/>multiple backends]
    end

    Backend1[Backend 1]
    Backend2[Backend 2]
    Backend3[Backend 3]

    App --> OBI
    OBI --> Processors
    Processors --> Exporters
    Exporters --> Backend1
    Exporters --> Backend2
    Exporters --> Backend3
```

<a id="configuration"></a>

## 구성

### OBI 리시버를 포함한 사용자 정의 컬렉터 빌드

OBI를 컬렉터 리시버로 사용하려면 OBI 리시버 컴포넌트를 포함한 사용자 정의 컬렉터 바이너리를 빌드해야 한다. 이때 지정한 컴포넌트로 사용자 정의 컬렉터 바이너리를 생성하는 도구인 [OpenTelemetry Collector Builder(OCB)](/docs/collector/extend/ocb/)를 사용한다. OCB가 설치되어 있지 않다면 [설치 안내](/docs/collector/extend/ocb/#install-the-opentelemetry-collector-builder)를 참고한다.

**요구 사항:**

- [Go](https://go.dev) 1.26 이상
- [OCB](/docs/collector/extend/ocb/)가 설치되어 PATH에서 사용 가능해야 한다
- v1.0.0의
  [OpenTelemetry eBPF Instrumentation](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation)
  리포지터리 로컬 체크아웃
- [Docker](https://docs.docker.com/get-started/get-docker/)(eBPF 파일 생성용) 또는
  C 컴파일러, clang, eBPF 헤더

**빌드 단계:**

1. 로컬 OBI 소스 디렉터리에서 eBPF 파일을 생성한다.

   ```shell
   cd /path/to/obi
   make docker-generate
   # 또는 빌드 도구가 로컬에 설치되어 있다면:
   # make generate
   ```

   `ocb`로 빌드하기 전에 이 단계를 완료해야 한다. 이 단계는 OBI 리시버에 필요한 eBPF 타입 바인딩을 생성한다.

2. `builder-config.yaml`을 생성한다.

   ```yaml
   dist:
     name: otelcol-obi
     description: OpenTelemetry Collector with OBI receiver
     output_path: ./dist

   exporters:
     - gomod: go.opentelemetry.io/collector/exporter/debugexporter v0.163.0
     - gomod: go.opentelemetry.io/collector/exporter/otlpexporter v0.163.0

   processors:
     - gomod: go.opentelemetry.io/collector/processor/batchprocessor v0.163.0

   receivers:
     - gomod: go.opentelemetry.io/obi/collector v0.15.2
       import: go.opentelemetry.io/obi/collector

   providers:
     - gomod: go.opentelemetry.io/collector/confmap/provider/envprovider v1.69.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/fileprovider v1.69.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/httpprovider v1.69.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/httpsprovider v1.69.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/yamlprovider v1.69.0

   replaces:
     - go.opentelemetry.io/obi => /path/to/obi
     - go.opentelemetry.io/obi/collector => /path/to/obi/collector
   ```

   `/path/to/obi`를 OBI 소스 디렉터리의 실제 경로로 바꾼다. `replaces:` 섹션은 생성된 BPF 코드를 포함해 v1.0.0 체크아웃에서 두 모듈을 모두 빌드한다. 루트 모듈만 교체하면 리시버는 교체되지 않는다.

   **버전 선택**: 컴포넌트마다 버전을 지정해야 한다. 위 예시는 v1.0.0 업스트림 Builder 예시와 같다. 컬렉터 컴포넌트는 `v0.163.0`을, 구성 프로바이더는 `v1.69.0`을 사용한다. 다른 버전을 선택할 때는 OBI 체크아웃의 `collector/go.mod`와 `examples/otel-collector/builder-config.yaml`을 확인한다.

3. 사용자 정의 컬렉터를 빌드한다.

   ```shell
   ocb --config builder-config.yaml
   ```

   컴파일한 바이너리는 `./dist/otelcol-obi`에 생성된다.

리시버의 버전은 코어와 별도로 관리한다. 게시된 모듈을 사용하는 Go 프로젝트라면 두 버전을 모두 선택한다.

```shell
go get go.opentelemetry.io/obi/collector@v0.15.2 go.opentelemetry.io/obi@v1.0.0
```

### OBI 리시버를 사용하는 컬렉터 구성

OBI 리시버를 포함한 OpenTelemetry 컬렉터 구성을 생성한다.

```yaml
# collector-config.yaml
receivers:
  # eBPF 계측용 OBI 리시버
  obi:
    # 계측할 HTTP 트래픽을 9999 포트에서 수신
    open_port: '9999'

    # 네트워크 및 애플리케이션 기능의 메트릭 수집 활성화
    meter_provider:
      features: [network, application]

    # 선택 사항: 서비스 탐색 구성
    # discovery:
    #   poll_interval: 30s

processors:
  # 효율을 위해 텔레메트리를 배치 처리
  batch:
    timeout: 1s
    send_batch_size: 1024

exporters:
  # 디버깅용으로 트레이스를 로컬에 내보냄
  debug:
    verbosity: detailed

  # 범용 OTLP 백엔드로 내보냄
  otlp:
    endpoint: https://backend.example.com:4317
    headers:
      api-key: ${env:OTLP_API_KEY}

service:
  pipelines:
    # OBI 계측을 사용하는 트레이스 파이프라인
    traces:
      receivers: [obi]
      processors: [batch]
      exporters: [debug, otlp]

    # Metrics pipeline
    metrics:
      receivers: [obi]
      processors: [batch]
      exporters: [debug, otlp]
```

### 컬렉터 실행

```shell
sudo ./otelcol-obi --config collector-config.yaml
```

OBI가 eBPF로 프로세스를 계측하려면 상승된 권한이 필요하다. 다음 작업을 위해 컬렉터는 `sudo`로 실행하거나 적절한 Linux 권한(capability)(CAP_SYS_ADMIN, CAP_DAC_READ_SEARCH, CAP_NET_RAW, CAP_SYS_PTRACE, CAP_PERFMON, CAP_BPF)을 가져야 한다.

- 실행 중인 프로세스에 eBPF 프로브 연결
- 프로세스 메모리와 시스템 정보 접근
- eBPF 프로그램용 메모리 잠금 설정
- 네트워크 및 애플리케이션 텔레메트리 수집

이 권한이 없으면 OBI는 프로세스를 계측할 수 없고 시작에 실패한다.

## 기능 비교: 리시버 모드와 독립 실행형

| 기능 | 독립 실행형 OBI | 리시버로서의 OBI |
| ------------------------ | -------------- | --------------------- |
| eBPF instrumentation     | ✅ Yes         | ✅ Yes                |
| Service discovery        | ✅ Yes         | ✅ Yes                |
| Traces collection        | ✅ Yes         | ✅ Yes                |
| Metrics collection       | ✅ Yes         | ✅ Yes                |
| JSON 로그 보강 | ✅ 예 | ✅ 예 |
| Direct OTLP export       | ✅ Yes         | ❌ No (via Collector) |
| Collector processors     | ❌ No          | ✅ Yes                |
| Multiple exporters       | ⚠️ Limited     | ✅ Full support       |
| 트레이스 테일 샘플링 | ❌ 아니요 | ✅ 예 |
| Data transformation      | ⚠️ Basic       | ✅ Advanced           |
| Resource overhead        | Lower          | Moderate              |
| Configuration complexity | Simple         | More complex          |
| 단일 바이너리 배포 | ✅ 예 | ✅ 예 |

## 고급 구성

<a id="multi-namespace-kubernetes-daemonset-deployment"></a>

### 다중 네임스페이스 쿠버네티스 데몬셋 배포

OBI 리시버를 포함한 컬렉터를 각 노드에 배포하려면, 먼저 사용자 정의 컬렉터 바이너리를 컨테이너 이미지로 패키징해야 한다.

1. `Dockerfile`을 생성한다.

   ```dockerfile
   FROM alpine:latest

   # 필수 도구 설치
   RUN apk --no-cache add ca-certificates

   # OCB로 빌드한 사용자 정의 컬렉터 바이너리 복사
   COPY dist/otelcol-obi /otelcol-obi

   # 실행 권한 부여
   RUN chmod +x /otelcol-obi

   ENTRYPOINT ["/otelcol-obi"]
   ```

2. 이미지를 빌드하고 푸시한다.

   ```shell
   docker build -t my-registry/otelcol-obi:custom .
   docker push my-registry/otelcol-obi:custom
   ```

3. 데몬셋을 배포한다.

   ```yaml
   # otel-collector-daemonset.yaml
   apiVersion: apps/v1
   kind: DaemonSet
   metadata:
     name: otel-collector-obi
     namespace: monitoring
   spec:
     selector:
       matchLabels:
         app: otel-collector-obi
     template:
       metadata:
         labels:
           app: otel-collector-obi
       spec:
         hostNetwork: true
         hostPID: true
         containers:
           - name: otel-collector
             image: my-registry/otelcol-obi:custom
             args:
               - --config=/conf/collector-config.yaml
             securityContext:
               privileged: true
               capabilities:
                 add:
                   - SYS_ADMIN
                   - SYS_PTRACE
                   - NET_RAW
                   - DAC_READ_SEARCH
                   - PERFMON
                   - BPF
                   - CHECKPOINT_RESTORE
             volumeMounts:
               - name: config
                 mountPath: /conf
               - name: sys
                 mountPath: /sys
                 readOnly: true
               - name: proc
                 mountPath: /host/proc
                 readOnly: true
             resources:
               limits:
                 memory: 1Gi
                 cpu: '1'
               requests:
                 memory: 512Mi
                 cpu: 500m
         volumes:
           - name: config
             configMap:
               name: otel-collector-config
           - name: sys
             hostPath:
               path: /sys
           - name: proc
             hostPath:
               path: /proc
   ```

### 민감 데이터 필터링

이 구성을 사용하려면 `builder-config.yaml`에 `attributes` 프로세서와 `filter` 프로세서를 추가해야 한다.

```yaml
processors:
  - gomod:
      github.com/open-telemetry/opentelemetry-collector-contrib/processor/attributesprocessor
      v0.163.0
  - gomod:
      github.com/open-telemetry/opentelemetry-collector-contrib/processor/filterprocessor
      v0.163.0
```

그런 다음 컬렉터 프로세서를 사용해 내보내기 전에 PII를 삭제(redact)한다.

```yaml
receivers:
  obi:
    discovery:
      poll_interval: 30s

processors:
  batch:
    timeout: 1s
    send_batch_size: 1024

  # 민감한 속성 삭제
  attributes:
    actions:
      - key: http.url
        action: delete
      - key: user.email
        action: delete
      - key: credit_card
        pattern: \d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}
        action: hash

  # 민감한 작업이 담긴 스팬 제거
  filter:
    traces:
      span:
        - attributes["operation"] == "process_payment"
        - attributes["internal"] == true

exporters:
  debug:
    verbosity: detailed

  # OTLP 백엔드로 내보냄
  otlp:
    endpoint: backend.example.com:4317

service:
  pipelines:
    traces:
      receivers: [obi]
      processors: [attributes, filter, batch]
      exporters: [debug, otlp]
```

### 테일 기반 샘플링

컬렉터를 사용해 지능형 샘플링을 구현한다. 이 예시에는 contrib의 `tail_sampling` 프로세서가 필요하다. `builder-config.yaml`에 추가한다.

```yaml
processors:
  - gomod:
      github.com/open-telemetry/opentelemetry-collector-contrib/processor/tailsamplingprocessor
      v0.163.0
```

구성 예시:

```yaml
receivers:
  obi:
    open_port: '9999'

processors:
  batch:
    timeout: 1s
    send_batch_size: 1024

  # 테일 기반 샘플러가 남기는 대상:
  # - 오류가 있는 모든 트레이스
  # - 느린 트레이스(1초 초과)
  # - 성공한 빠른 트레이스의 5%
  tail_sampling:
    policies:
      - name: errors
        type: status_code
        status_code:
          status_codes: [ERROR]
      - name: slow_traces
        type: latency
        latency:
          threshold_ms: 1000
      - name: sample_success
        type: probabilistic
        probabilistic:
          sampling_percentage: 5

exporters:
  debug:
    verbosity: detailed

  otlp:
    endpoint: backend.example.com:4317

service:
  pipelines:
    traces:
      receivers: [obi]
      processors: [tail_sampling, batch]
      exporters: [debug, otlp]
```

## 성능 고려 사항

### 리소스 사용량

컬렉터 리시버로 실행하는 OBI의 리소스 사용량은 다음에 따라 크게 달라진다.

- **텔레메트리 양**: 계측한 서비스 수와 요청률
- **파이프라인 복잡도**: 구성한 프로세서의 수와 종류
- **익스포터 구성**: 배치 크기, 큐 깊이, 백엔드 수
- **서비스 탐색 범위**: 모니터링하는 프로세스 수

독립 실행형 OBI와 마찬가지로 eBPF 계측의 오버헤드는 최소한이다. 컬렉터 파이프라인에는 구성에 따른 추가 리소스가 필요하다.

**권장 사항**:

- [쿠버네티스 배포 예시](#multi-namespace-kubernetes-daemonset-deployment)의
  리소스 한도로 시작하고, 관측한 사용량에 따라 조정한다
- [컬렉터 자체 모니터링](#optimization-tips)을 활성화해 실제 리소스 소비를
  추적한다
- [성능 튜닝 옵션](/docs/zero-code/obi/configure/tune-performance/)으로 OBI의
  eBPF 컴포넌트를 최적화한다
- 프로덕션에서 메모리와 CPU 사용량을 모니터링하고 리소스 요청/한도를 그에 맞게
  조정한다

<a id="optimization-tips"></a>

### 최적화 팁

1. **배치 프로세서 사용**: 내보내기 오버헤드를 줄이기 위해 배치 프로세서를 항상
   포함한다
2. **파이프라인 프로세서 제한**: 프로세서마다 지연 시간과 CPU 사용량이 늘어난다

3. **버퍼링 구성**: 대용량 환경에서는 큐 크기를 조정한다.

   ```yaml
   exporters:
     otlp:
       sending_queue:
         enabled: true
         num_consumers: 10
         queue_size: 5000
   ```

4. **컬렉터 메트릭 모니터링**: 컬렉터 자체 모니터링을 활성화한다.

   ```yaml
   service:
     telemetry:
       metrics:
         address: :8888
   ```

## 제한 사항

- **단일 노드만 지원**: OBI 리시버는 로컬 프로세스(컬렉터와 같은 노드)만
  계측한다
- **특권 액세스 필요**: 컬렉터는 eBPF 권한(capability)으로 실행해야 한다
- **Linux 전용**: eBPF는 Linux 전용이며 Windows와 macOS는 지원하지 않는다
- **컬렉터 재시작**: OBI 구성을 변경하면 컬렉터를 재시작해야 한다

## 문제 해결

### 빌드 문제

#### 오류: "API incompatibility" 또는 unknown revision 오류

빌드 중 API 비호환 오류나 "unknown revision" 오류가 발생하면 다음을 수행한다.

1. OBI 소스 디렉터리가 로컬 replacements에서 사용하는 코어 버전으로
   체크아웃되었는지 확인한다.

   ```shell
   cd /path/to/obi
   git fetch --tags
   git checkout v1.0.0
   ```

2. 빌더 구성에 고정한 컬렉터 컴포넌트 버전이 체크아웃한 OBI의
   `collector/go.mod` 파일에 정의된 버전과 일치하는지 확인한다.

3. OBI의 `collector/go.mod` 파일에서 어떤 컬렉터 컴포넌트 버전에 의존하는지
   확인한다.

   ```shell
   grep "go.opentelemetry.io/collector" collector/go.mod
   ```

   그런 다음 다른 컴포넌트에도 같은 버전을 `builder-config.yaml`에 추가한다.

### 런타임 문제

#### 오류: "Required system capabilities not present" 또는 "operation not permitted"

OBI를 실행하려면 상승된 권한이 필요하다. 방법은 두 가지다.

##### 방법 1: sudo로 실행(가장 간단)

```shell
sudo ./otelcol-obi --config collector-config.yaml
```

##### 방법 2: 바이너리에 권한 부여(더 안전)

`setcap`으로 필요한 권한(capability)만 부여한다.

```shell
sudo setcap cap_sys_admin,cap_sys_ptrace,cap_dac_read_search,cap_net_raw,cap_perfmon,cap_bpf,cap_checkpoint_restore=ep ./otelcol-obi
```

그런 다음 sudo 없이 실행한다.

```shell
./otelcol-obi --config collector-config.yaml
```

권한이 설정되었는지 확인한다.

```shell
getcap ./otelcol-obi
```

**쿠버네티스에서:**

파드의 보안 컨텍스트에 필요한 Linux 권한(capability)이 있는지 확인한다.

```yaml
securityContext:
  capabilities:
    add:
      - SYS_ADMIN
      - SYS_PTRACE
      - BPF
      - NET_RAW
      - CHECKPOINT_RESTORE
      - DAC_READ_SEARCH
      - PERFMON
```

#### 오류: "failed to create OBI receiver: permission denied"

컬렉터에 필요한 권한(capability)이 없다는 뜻이다. `sudo`로 실행 중인지, 또는 위에 나온 쿠버네티스 보안 컨텍스트를 올바르게 설정했는지 확인한다.

#### 계측한 앱에서 텔레메트리가 없는 경우

1. OBI 리시버 구성을 확인한다.

   ```yaml
   receivers:
     obi:
       discovery:
         poll_interval: 30s
       instrument:
         - exe_path: /path/to/app # Verify path is correct
   ```

2. 컬렉터 로그에서 서비스 탐색을 확인한다.

   ```shell
   grep "discovered service" collector.log
   ```

3. [bpftool](https://github.com/libbpf/bpftool)로 eBPF 프로그램이 로드되었는지
   확인한다.

   ```shell
   # 컬렉터 컨테이너에서
   bpftool prog show
   ```

#### 높은 메모리 사용량

**원인**: 텔레메트리 양이 많거나 너무 많은 프로세스를 계측하는 경우

**해결 방법**:

1. 내보내기 오버헤드를 줄이도록 **배치 크기를 적절히 구성한다**.

   ```yaml
   processors:
     batch:
       timeout: 200ms
       send_batch_size: 512
       send_batch_max_size: 1024
   ```

2. **계측 대상을 더 선별한다.** OBI가 계측하는 서비스를 제한한다.

   ```yaml
   receivers:
     obi:
       instrument:
         targets:
           - service_name: 'web-app'
           - service_name: 'api-service'
   ```

   모든 프로세스가 아니라 특정 서비스만 계측하면 텔레메트리 양이 줄어든다.

## 독립 실행형 OBI에서 마이그레이션

### 1단계: 사용자 정의 컬렉터 빌드

[구성](#configuration) 절에 따라 OBI 리시버를 포함한 컬렉터를 빌드한다.

### 2단계: OBI 구성 변환

독립 실행형 OBI 구성을 컬렉터 형식에 대응시킨다.

**독립 실행형 OBI**:

```yaml
# obi-config.yaml
otel_traces_export:
  endpoint: http://backend:4318

open_port: 8080
```

**OBI 리시버를 사용하는 컬렉터**:

```yaml
# collector-config.yaml
receivers:
  obi:
    instrument:
      - open_port: 8080

exporters:
  otlp:
    endpoint: backend:4317

service:
  pipelines:
    traces:
      receivers: [obi]
      processors: [batch]
      exporters: [otlp]
```

### 3단계: 배포 및 확인

1. 독립 실행형 OBI를 중지한다
2. OBI 리시버를 사용하는 컬렉터를 시작한다
3. 백엔드에서 텔레메트리 흐름을 확인한다

## 다음 단계

- 데이터 변환을 위한
  [컬렉터 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor)를
  살펴본다
- [컬렉터 배포 패턴](/docs/collector/deploy/)을 알아본다
- 트레이스의 [샘플링 전략](/docs/zero-code/obi/configure/sample-traces/)을 구성한다
- 서비스를 자동 계측하도록 [서비스 탐색](/docs/zero-code/obi/configure/service-discovery/)을
  설정한다
