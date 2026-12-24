---
title: OBI Config v2 레퍼런스
description: Config v2로 독립 실행형 OBI나 OBI 컬렉터 리시버를 구성하는 방법을 알아본다.
sidebar:
  label: Config v2 레퍼런스
---

Config v2는 OBI v0.11.0 이상에서 사용할 수 있으며 OpenTelemetry 선언적 구성 구조를 사용한다. 리소스, 샘플링, 익스포터 같은 공통 설정은 문서의 루트에 그대로 두고, OBI 전용 설정은 `extensions.obi` 아래에 묶는다.

Config v2와 생성된 스키마는 안정 상태다. OBI는 OpenTelemetry 선언적 구성의 일부를 지원한다. [지원하는 최상위 필드](#supported-top-level-fields)를 참고한다. 샘플링은 모든 워크로드에 적용되며, 개별 워크로드에 샘플러를 설정할 수 없다.

이미 Config v1 파일이 있다면 손으로 다시 작성하지 말고 [Config v1에서 v2로 마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.

## 구성 구조 선택

구성을 어떤 구조로 만들지는 OBI를 실행하는 방식에 따라 다르다.

- **독립 실행형 OBI**: 완전한 OpenTelemetry 선언적 구성 문서를 사용한다. 공통
  OpenTelemetry 설정은 문서 루트에, OBI 설정은 `extensions.obi` 아래에 정의한다.
- **OBI 컬렉터 리시버**: OBI 수집 설정을 `receivers.obi` 바로 아래에 정의한다.
  리소스 보강, 처리, 내보내기는 컬렉터(Collector) 파이프라인으로 구성한다.

## 독립 실행형 OBI 구성

다음 예시는 실행 파일 하나를 계측하고, 디버깅용으로 수집한 스팬을 표준 출력에 출력한다. 이 구성을 프로덕션에서 사용하기 전에 실행 파일 경로를 바꾸고, `debug_trace_output`을 제거하고, `tracer_provider` 아래에 OTLP 익스포터를 구성한다.

```yaml
file_format: '1.0'

extensions:
  obi:
    version: '2.0'
    capture:
      policy:
        default_action: exclude
      rules:
        - action: include
          match:
            process:
              exe_path_glob: ['/path/to/your/application']
    daemon:
      logging:
        debug_trace_output: text
```

OBI를 시작하기 전에 구성 파일을 검증한다.

```sh
obi config validate ./obi-v2.yaml
```

### 구성 구조

```yaml
file_format: '1.0'
log_level: info

resource: {}
tracer_provider: {}
meter_provider: {}

extensions:
  obi:
    version: '2.0'
    capture: {}
    enrich: {}
    correlation: {}
    daemon: {}
```

버전 필드 두 개는 모두 필수지만 서로 다른 스키마를 식별한다.

- `file_format: "1.0"`은 OpenTelemetry 선언적 구성 스키마를 식별한다.
- `extensions.obi.version: "2.0"`은 OBI 구성 스키마를 식별한다. 현재 지원하는
  값은 `"2.0"`뿐이다.

두 필드 어느 쪽에도 OBI 릴리스 버전을 설정하지 않는다.

<a id="supported-top-level-fields"></a>

### 지원하는 최상위 필드

OBI v0.12.1 이상은 다음 OpenTelemetry 선언적 구성 필드를 지원한다.

| 필드 | 지원 내용 |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `file_format` | 필수. 지원하는 값은 `"1.0"`이다. |
| `log_level` | OBI 로깅을 설정한다. trace와 debug 수준은 `DEBUG`로, info는 `INFO`로, warning은 `WARN`으로, error와 fatal은 `ERROR`로 대응한다. |
| `resource` | 이름이 `host.name`, `host.id`, `service.name`, `service.namespace`인 문자열 속성을 지원한다. |
| `tracer_provider.sampler` | always-on, always-off, trace-ID-ratio 샘플러와 이들의 단순한 parent-based 형태를 지원한다. |
| `tracer_provider.processors` | OTLP 익스포터 하나를 가진 batch 프로세서 하나를 지원한다. |
| `meter_provider.readers` | periodic OTLP reader와 Prometheus development pull reader를 각각 최대 하나씩 지원한다. |

예를 들어 문자열 리소스 속성으로 고정된 서비스 식별 정보를 설정한다.

```yaml
resource:
  attributes:
    - name: service.name
      value: checkout
    - name: service.namespace
      value: shop
```

독립 실행형 구성을 검증할 때 OBI는 지원하지 않는 파이프라인 필드를 무시하지 않고 오류로 보고한다. `attribute_limits`, `instrumentation/development`, `logger_provider`는 사용하지 않는다. `disabled: true`, 비어 있지 않은 `distribution`, 비어 있지 않은 `propagator`도 거부한다.

Config v2의 OTLP/gRPC 및 OTLP/HTTP 익스포터 예시는 [익스포터 구성](/docs/zero-code/obi/configure/migrate-to-config-v2/#configure-exporters)을 참고한다. OBI가 텔레메트리를 내보내는 방식에 대한 일반 정보는 [데이터 내보내기 구성](/docs/zero-code/obi/configure/export-data/)을 참고한다.

## 워크로드 선택

`capture.policy`와 `capture.rules`로 OBI가 계측할 워크로드를 지정한다. OBI는 정의한 순서대로 규칙을 평가한다.

```yaml
extensions:
  obi:
    version: '2.0'
    capture:
      policy:
        default_action: exclude
        match_order: first_match_wins
        min_process_age: 5s
      rules:
        - action: exclude
          name: exclude-system-namespaces
          match:
            kubernetes:
              namespace_glob: ['kube-system', 'monitoring']
        - action: include
          name: checkout-service
          match:
            process:
              open_ports: '8080,9090-9091'
              exe_path_glob: ['/srv/checkout-*']
```

`default_action`을 생략하면 OBI는 기본으로 워크로드를 포함한다. 규칙에 일치하는 워크로드만 계측하려면 `default_action`을 `exclude`로 설정하고 include 규칙을 하나 이상 추가한다.

`match_order`를 `first_match_wins`나 `last_match_wins`로 설정한다. 런타임에는 제외가 항상 우선한다. `first_match_wins`에서는 exclude 규칙을 include 규칙 앞에 둔다. `last_match_wins`에서는 exclude 규칙을 include 규칙 뒤에 둔다.

`rules`를 설정하면, 그 목록이 OBI와 컬렉터 바이너리, 일반적인 시스템 네임스페이스, 이미 OTLP를 내보내는 서비스에 대한 OBI의 내장 제외 규칙을 대체한다. `rules: []`에도 똑같이 적용되어 모든 내장 제외 규칙이 제거된다. 여전히 필요한 제외 규칙은 유지해야 한다. 마이그레이션 명령은 이 제외 규칙을 생성된 목록에 써 넣는다. 대체할 생각이 아니라면 그대로 둔다.

### 프로세스 일치 필드

| 필드 | 값 |
| --------------------------------- | ------------------------------------------------------------------ |
| `open_ports` | `"8080,9090-9091"`처럼 쉼표로 구분한 포트와 범위 |
| `target_pids` | 프로세스 ID 배열 |
| `language_glob`, `language_regex` | 프로그래밍 언어 일치 조건 |
| `cmd_args_glob`, `cmd_args_regex` | 커맨드라인 인자 일치 조건 |
| `exe_path_glob`, `exe_path_regex` | 실행 파일 경로 일치 조건 |
| `containers_only` | 컨테이너 워크로드만 일치 |
| `exports_otlp` | 지정한 `port`와 `protocol`로 OTLP를 내보내는 프로세스와 일치 |

glob 필드에는 값의 배열을, 정규 표현식 필드에는 표현식 하나를 지정한다.

### 쿠버네티스 일치 필드

| 필드 | 값 |
| ------------------------------------------ | -------------------------------------------- |
| `namespace_glob`, `namespace_regex` | 쿠버네티스 네임스페이스 일치 조건 |
| `metadata_glob`, `metadata_regex` | 쿠버네티스 메타데이터 필드와 일치 조건의 맵 |
| `pod_labels`, `pod_labels_regex` | 파드 레이블과 일치 조건의 맵 |
| `pod_annotations`, `pod_annotations_regex` | 파드 어노테이션과 일치 조건의 맵 |

지원하는 메타데이터 키에는 파드, 디플로이먼트(Deployment), 레플리카셋(ReplicaSet), 데몬셋(DaemonSet), 스테이트풀셋(StatefulSet), 잡(Job), 크론잡(CronJob), 소유자, 컨테이너 이름이 있다.

### 일치한 워크로드 세부 조정

include 규칙의 `refine` 블록을 사용해, 일치하는 워크로드의 시그널 내보내기와 HTTP 라우트 설정을 재정의한다.

```yaml
extensions:
  obi:
    version: '2.0'
    capture:
      rules:
        - action: include
          name: staging
          match:
            kubernetes:
              namespace_glob: ['staging-*']
          refine:
            exports:
              traces: false
              metrics: true
        - action: include
          name: orders
          match:
            kubernetes:
              namespace_glob: ['orders']
          refine:
            http:
              routes:
                incoming:
                  patterns: ['/orders/{id}']
                  ignored_patterns: ['/health']
                  unmatched: path
```

`refine`은 `exports`와 `http.routes`를 지원한다. 비어 있지 않은 `http.filters` 필드와 워크로드별 샘플링은 지원하지 않는다. 모든 워크로드의 샘플링은 `tracer_provider.sampler`로 구성한다.

여러 규칙이 한 워크로드에 일치할 때, 어떤 규칙에서 생략한 세부 조정은 앞선 규칙에서 상속되지 않는다. 규칙이 겹칠 수 있다면 각 세부 조정을 명시하고 결과 동작을 테스트한다.

## 수집 구성

`extensions.obi.capture`를 사용해 OBI가 워크로드를 선택하고 텔레메트리를 수집하는 방식을 구성한다. 다음 설정은 독립 실행형 OBI와 OBI 컬렉터 리시버에서 모두 사용할 수 있다.

| 섹션 | 용도 |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `policy`, `rules` | 워크로드를 선택하고 워크로드별 세부 조정을 적용한다. |
| `instrumentation` | 애플리케이션 프로토콜을 활성화하고 조정한다. |
| `runtimes` | Go, Node.js, Java 런타임 계측을 제어한다. |
| `metrics` | `features`로 메트릭 패밀리를 선택한다. |
| `network` | 네트워크 흐름과 TCP 통계 수집을 구성한다. |
| `limits` | 카디널리티와 메모리 가드레일을 설정한다. |
| `engine` | 배치 처리, PID 필터링, 컨텍스트 전파, 트래픽 제어 등 eBPF 동작을 조정한다. |
| `safety` | 필요한 시스템 권한(capability)을 강제한다. |
| `channels` | 내부 버퍼링과 백프레셔를 조정한다. |
| `telemetry` | OBI 리포터 캐시와 메트릭 보존을 조정한다. |

### 프로토콜 계측

`instrumentation` 아래에서 HTTP, gRPC, SQL, Redis, Kafka, MongoDB, Couchbase, DNS, GPU, Aerospike 계측을 구성할 수 있다. 프로토콜마다 트레이스와 메트릭을 따로 활성화한다.

```yaml
extensions:
  obi:
    version: '2.0'
    capture:
      instrumentation:
        http:
          enabled:
            traces: true
            metrics: true
        dns:
          enabled:
            traces: false
            metrics: true
```

HTTP 라우트는 인바운드 요청과 아웃바운드 요청에 대해 따로 구성한다. `incoming` 섹션과 `outgoing` 섹션 모두 `patterns`, `ignored_patterns`, `ignore_mode`, `unmatched`, `wildcard_char`, `max_path_segment_cardinality`를 받는다. 이 설정의 동작은 [라우트 구성](/docs/zero-code/obi/configure/routes-decorator/)을 참고한다.

Config v2는 프로토콜과 시그널마다 애플리케이션 필터를 따로 적용한다. 예를 들어 같은 필터를 HTTP 메트릭이나 SQL 텔레메트리에 적용하지 않고 HTTP 트레이스만 필터링할 수 있다. 이 필터는 `capture.instrumentation.<protocol>.filters.traces`와 `.metrics` 아래에 정의한다.

네트워크 흐름 필터와 TCP 통계 필터는 시그널별로 나뉘지 않는다. 이 두 그룹은 각각 트레이스와 메트릭에 같은 필터 맵을 사용한다. 두 맵이 다르면 검증에서 오류를 보고한다.

HTTP 페이로드 추출을 활성화하려면 `payload_extraction.enabled`에 추출기를 추가한다. 지원하는 값은 `graphql`, `elasticsearch`, `aws`, `sqlpp`, `openai`, `anthropic`, `gemini`, `qwen`, `bedrock`, `mcp`, `embedding`, `rerank`, `retrieval`, `ollama`, `openai_compatible`, `jsonrpc`, `enrichment`다. 활성화한 추출기는 해당하는 중첩 블록으로 구성한다. 중첩 블록만으로는 추출기가 활성화되지 않는다.

### 런타임 계측

`capture.runtimes`를 사용해 Go 프로브, Node.js `SIGUSR1` 주입, Java 에이전트 연결을 활성화하거나 비활성화한다. Java 디버그 설정과 연결 타임아웃도 구성할 수 있다. OBI는 비어 있지 않은 런타임 `filter` 필드를 지원하지 않는다. 대신 capture 규칙으로 워크로드를 선택한다.

### 메트릭 기능 선택

v0.15.2부터는 `capture.metrics.features`를 설정해 Config v1과 같은 이름으로 메트릭 패밀리를 선택한다.

```yaml
extensions:
  obi:
    version: '2.0'
    capture:
      metrics:
        features:
          - application_red
          - application_runtime
          - application_service_graph
          - application_span_otel
```

이 메트릭을 내보내려면 `meter_provider`를 구성한다. 컬렉터 리시버 본문에서는 이 목록을 `metrics.features`에 넣고 컬렉터 메트릭 파이프라인으로 내보낸다. 모든 이름과 호환성 제약은 [메트릭 내보내기 기능](/docs/zero-code/obi/configure/export-data/#metrics-export-features)을 참고한다.

목록을 명시하면 프로토콜, HTTP 본문 크기, 네트워크 설정에서 추론한 선택을 대체한다. 빈 목록은 모든 메트릭 기능을 비활성화하고, 생략하면 추론이 유지된다. 프로토콜의 `enabled.metrics` 스위치는 `enabled.traces`와 별개로, 어떤 프로토콜이 애플리케이션 메트릭, 스팬 메트릭, 서비스 그래프에 기여할지를 여전히 제어한다. `network.capture.enabled: true`를 설정하면 이 기능 목록과 관계없이 흐름 수집이 강제될 수 있다.

### 네트워크 옵저버빌리티

`capture.network.capture`로 네트워크 흐름 텔레메트리를, `capture.network.stats`로 TCP 통계를 구성한다. TCP 통계의 `features` 목록은 `tcp_rtt`, `tcp_failed_connections`, `tcp_retransmits`, `tcp_io`를 지원한다.

`tcp_io`는 다른 기능보다 이벤트를 훨씬 많이 생성할 수 있으므로, 송신별, 수신별 통계가 필요할 때만 활성화한다. 배포와 메트릭에 대한 자세한 내용은 [네트워크 옵저버빌리티](/docs/zero-code/obi/network/)를 참고한다.

## 독립 실행형 전용 기능 구성

OBI를 독립 실행형 프로세스로 실행할 때는 `extensions.obi` 아래에서 다음 섹션도 사용할 수 있다.

- `enrich`로 쿠버네티스 메타데이터, 서비스 이름 지정, 속성 보강을 구성한다.
  쿠버네티스 모드는 `autodetect`, `enabled`, `disabled` 중 하나로 설정한다.
- `correlation`으로 애플리케이션 로그의 트레이스 컨텍스트 주석 달기를 구성한다.
  [트레이스와 로그 연관 짓기](/docs/zero-code/obi/trace-log-correlation/)를
  참고한다.
- `daemon`으로 로그 출력, 프로파일링, 정상 종료(graceful shutdown), 내부 메트릭,
  독립 실행형 프로메테우스 메트릭 형태 조정을 구성한다. 로그 상세
  레벨(verbosity)은 최상위 `log_level` 필드로 설정한다.

<a id="collector-receiver-configuration"></a>

## 컬렉터 리시버 구성

컬렉터 리시버 구성에서는 독립 실행형 구성의 `extensions.obi.capture` 아래에 있는 필드를 `receivers.obi` 바로 아래, `version` 옆에 둔다. `capture` 계층은 넣지 않는다. 예를 들어 다음 YAML은 OBI 리시버 컴포넌트 본문이다.

```yaml
version: '2.0'
policy:
  default_action: exclude
rules:
  - action: include
    match:
      process:
        open_ports: '8080'
instrumentation:
  http:
    enabled:
      traces: true
      metrics: true
```

리시버 컴포넌트 본문을 별도 파일로 저장하고 검증한다.

```sh
obi config validate --mode=receiver ./obi-receiver-v2.yaml
```

검증에 성공하면 컴포넌트 본문을 컬렉터 구성의 `receivers.obi` 아래에 복사한다. 그런 다음 해당하는 트레이스 파이프라인과 메트릭 파이프라인에 `obi`를 추가한다.

독립 실행형 전용인 `enrich`, `correlation`, `daemon` 섹션은 리시버 구성에 추가하지 않는다. 보강에는 `k8sattributes` 같은 컬렉터 프로세서를, 운영 설정에는 컬렉터 서비스 텔레메트리를, 데이터 내보내기에는 컬렉터 익스포터를 사용한다. 전체 설정은 [OBI를 컬렉터 리시버로 실행하기](/docs/zero-code/obi/configure/collector-receiver/)를 참고한다.

## 환경 변수

OBI는 구성 파일을 읽을 때 YAML을 파싱하기 전에 다음 환경 변수 표현식을 확장한다.

- `${VAR}`와 `${env:VAR}`
- `${VAR:-fallback}`과 `${env:VAR:-fallback}`

동등한 `$()` 형식도 사용할 수 있다. 표현식을 문자 그대로의 텍스트로 유지하려면 앞에 `$`를 하나 더 붙인다.

OBI는 Config v1 환경 변수 이름을 Config v2 필드에 자동으로 대응시키지 않는다. 환경 변수 재정의를 유지하려면 [환경 변수 재정의 마이그레이션](/docs/zero-code/obi/configure/migrate-to-config-v2/#migrate-environment-overrides)의 설명대로 해당하는 Config v2 필드에 치환 표현식을 추가한다.

## 구성 검증

배포 방식에 맞는 검증 모드를 사용한다. 이 명령은 지원하지 않는 필드와 충돌하는 설정을 보고한다.

```sh
# Standalone document
obi config validate ./obi-v2.yaml

# 리시버 컴포넌트 본문
obi config validate --mode=receiver ./obi-receiver-v2.yaml
```

검증 명령은 OBI를 시작하거나, eBPF 프로그램을 연결하거나, 익스포터에 접속하거나, 실행 중인 커널을 확인하지 않는다. 검증에 성공하면 카나리 배포에서 구성을 테스트한다.
