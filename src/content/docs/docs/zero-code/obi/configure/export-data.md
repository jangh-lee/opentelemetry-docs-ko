---
title: OBI 프로메테우스 및 OpenTelemetry 데이터 내보내기 구성
description: 프로메테우스 및 OpenTelemetry 메트릭과 OpenTelemetry 트레이스를 내보내도록 OBI 컴포넌트를 구성한다
sidebar:
  label: 데이터 내보내기
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

OBI는 OpenTelemetry 메트릭과 트레이스를 OTLP 엔드포인트로 내보낼 수 있다.

## 계측 호환성

OBI는 트레이스와 메트릭 계측에 대해 다음 프로토콜 및 기능 버전을 지원한다.

| 영역 | 지원 버전 | 참고 |
| :------------ | :---------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| HTTP | `1.0/1.1` | 컨텍스트 전파를 지원한다. |
| HTTP | `2.0` | 평문 HTTP/2와 gRPC는 네트워크 수준 HPACK 컨텍스트 전파를 지원한다. 일반적인 암호화 HTTP/2에는 라이브러리 수준 계측이 필요하다. |
| gRPC | `1.0+` | 컨텍스트 전파를 지원한다. OBI보다 먼저 시작한 장기 연결은 메서드 이름에 `*`를 사용할 수 있다. |
| MySQL | 전체 | OBI 시작 전에 생성된 prepared statement에는 쿼리 텍스트가 없을 수 있다. |
| PostgreSQL | 전체 | OBI 시작 전에 생성된 prepared statement에는 쿼리 텍스트가 없을 수 있다. |
| MSSQL | 전체 | OBI 시작 전에 생성된 prepared statement에는 쿼리 텍스트가 없을 수 있다. |
| Redis | 전체 | 기존 연결에는 데이터베이스 번호나 `db.namespace`가 없을 수 있다. |
| MongoDB | `5.0+` | 압축된 페이로드는 지원하지 않는다. |
| Couchbase | 전체 | OBI 시작 전에 협상이 끝난 경우 버킷이나 컬렉션 이름을 알 수 없을 수 있다. |
| Aerospike | 전체 | 압축된 페이로드는 파싱하지 않으며, record 값과 bin 값은 수집하지 않는다. |
| Memcached | 전체 | `quit`과 meta 명령을 제외한 ASCII 텍스트 프로토콜의 일부를 지원한다. |
| Kafka | 전체 | fetch API 버전 `13+`에서는 토픽 이름 조회가 실패할 수 있다. |
| MQTT | `3.1.1/5.0` | 페이로드는 수집하지 않는다. |
| NATS | 전체 | 추가로 문서화된 버전 제한 없음. |
| AMQP | `1.0` | transfer performative만 스팬을 생성한다. |
| SunRPC | 전체 | TCP 기반 ONC RPC를 지원하며 UDP는 지원하지 않는다. RPCSEC_GSS는 프로시저 인자를 숨긴다. |
| GraphQL | 전체 | 추가로 문서화된 버전 제한 없음. |
| Elasticsearch | `7.14+` | 추가로 문서화된 버전 제한 없음. |
| OpenSearch | `3.0.0+` | 추가로 문서화된 버전 제한 없음. |
| AWS S3 | 전체 | 추가로 문서화된 버전 제한 없음. |
| AWS SNS | 전체 | 클라이언트 계측은 v0.14.0에서 추가되었다. |
| AWS SQS | 전체 | 추가로 문서화된 버전 제한 없음. |
| SQL++ | 전체 | 추가로 문서화된 버전 제한 없음. |
| GenAI | OpenAI, Anthropic, Gemini, AWS Bedrock, Qwen, Ollama, OpenAI 호환 게이트웨이, MCP, embedding, rerank, 벡터 검색 API | 프로바이더별 페이로드 추출에는 해당하는 `ebpf.payload_extraction.http` 플래그가 필요하다. |

일부 애플리케이션 수준 계측은 특정 런타임, 라이브러리, 서버 버전에도 의존한다.

| 영역 | 지원 버전 | 참고 |
| :---------------- | :--------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| Go 애플리케이션 | Go `1.17+` | Go 라이브러리 수준 계측에 적용된다. Go 라이브러리 수준 컨텍스트 전파에는 Go `1.18+`가 필요하다. |
| Java 애플리케이션 | JDK `8+` | 추가로 문서화된 런타임 제약 없음. |
| NGINX | NGINX `1.27.5`와 `1.29.7`에서 검증 | 현재 문서화된 검증 범위에 포함된 NGINX 버전이다. |

### Go 라이브러리 계측 호환성

OBI는 애플리케이션 계측에 대해 다음 Go 라이브러리와 최소 버전을 지원한다.

| 라이브러리 | 지원 버전 |
| :------------------------------- | :------------------------------ |
| `net/http`                       | `>= 1.17`                       |
| `golang.org/x/net/http2`         | `>= 0.12.0`                     |
| `github.com/gorilla/mux`         | `>= v1.5.0`                     |
| `github.com/gin-gonic/gin`       | `>= v1.6.0`, `!= v1.7.5`        |
| `google.golang.org/grpc`         | `>= 1.40`                       |
| `net/rpc/jsonrpc`                | `>= 1.17`                       |
| `database/sql`                   | `>= 1.17`                       |
| `github.com/go-sql-driver/mysql` | `>= v1.5.0`                     |
| `github.com/lib/pq` | 모든 버전 |
| `github.com/redis/go-redis/v9`   | `>= v9.0.0`                     |
| `github.com/segmentio/kafka-go`  | `>= v0.4.11`                    |
| `github.com/IBM/sarama`          | `>= 1.37`                       |
| `go.mongodb.org/mongo-driver`    | `v1: >= v1.10.1; v2: >= v2.0.1` |

이 표에 나열한 버전은 OBI가 명시적으로 지원하는 버전이다. 다른 버전도 동작할 수 있지만, 별도 언급이 없으면 문서화된 지원 범위에 속하지 않는다.

벡터 검색 페이로드 파싱을 활성화하려면 `ebpf.payload_extraction.http.genai.retrieval.enabled: true` 또는 `OTEL_EBPF_HTTP_RETRIEVAL_ENABLED=true`를 설정한다. 지원하는 API에는 Pinecone, Qdrant, Milvus와 Zilliz, Chroma, Weaviate가 있다. 페이로드 파싱에는 0이 아닌 `ebpf.buffer_sizes.http` 값도 필요하다. v0.10.0에서 최대 HTTP 수집 크기는 요청 방향당 262144바이트이며, 수집은 기본으로 비활성화되어 있다.

### GPU 계측 호환성

환경이 [OBI 호환성 요구 사항](/docs/zero-code/obi/#compatibility)을 충족하고 애플리케이션이 지원하는 CUDA 런타임 또는 드라이버 라이브러리를 사용하면 OBI는 GPU 계측을 지원한다. GPU 모니터링은 GPU 사용률이나 온도 같은 장치 상태 메트릭이 아니라 애플리케이션의 GPU 작업을 보고한다.

| 요구 사항 | 지원 |
| :------------------- | :----------------------------- |
| Operating system     | Linux                          |
| CPU architecture     | `amd64`, `arm64`               |
| CUDA 런타임 라이브러리 | CUDA `7.0+`용 `libcudart.so` |
| CUDA 드라이버 라이브러리 | `libcuda.so` |

OBI는 다음 CUDA 작업을 계측한다.

| 작업 |
| :----------------- |
| `cudaLaunchKernel` |
| `cudaGraphLaunch`  |
| `cudaMalloc`       |
| `cudaMemcpy`       |
| `cudaMemcpyAsync`  |
| `cuLaunchKernel`   |
| `cuLaunchKernelEx` |
| `cuGraphLaunch`    |

OBI는 일부 메모리, 스트림, 이벤트, 장치 조회(introspection) 호출도 관측한다. 전체 API 목록과 메트릭은 [GPU 모니터링 레퍼런스](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/devdocs/gpu-monitoring.md)를 참고한다.

## 공통 메트릭 구성

YAML 섹션: `metrics`.

`metrics` 섹션에는 OpenTelemetry 메트릭 익스포터와 트레이스 익스포터의 공통 구성이 들어 있다.

현재는 내보낼 메트릭 세트를 선택하는 기능을 지원한다.

예:

```yaml
metrics:
  features: ['network', 'network_inter_zone']
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------- | ----------------- |
| `features`<br>`OTEL_EBPF_METRICS_FEATURES` | 내보낼 메트릭 그룹이다. 허용 값은 [메트릭 내보내기 기능](#metrics-export-features)을 참고한다. | 문자열 목록 | `["application"]` |

<a id="metrics-export-features"></a>

### 메트릭 내보내기 기능

OBI 메트릭 익스포터는 [메트릭 탐색](/docs/zero-code/obi/configure/export-data/) 구성의 항목과 일치하는 프로세스에 대해 다음 메트릭 데이터 그룹을 내보낼 수 있다.

- `all` 또는 `*`: 모든 메트릭 그룹(모든 메트릭을 활성화하는 편의 옵션)
- `application`: 애플리케이션 수준 RED 메트릭과 HTTP 본문 크기 히스토그램.
- `application_red`: HTTP 본문 크기 히스토그램을 제외한 애플리케이션 수준 RED
  메트릭.
- `application_sizes`: HTTP 요청 및 응답 본문 크기 히스토그램.
  `application_red`와 함께 사용한다. `application_sizes`만 지정하면 유효하지
  않다.
- `application_runtime`: 계측한 서비스에서 수집하는 Go, JVM, .NET, Node.js,
  Python 런타임 메트릭. [런타임 메트릭](#runtime-metrics)을 참고한다.
- `application_span`: 레거시 형식(`traces_spanmetrics_latency` 등)의 사용
  중단(deprecated)된 애플리케이션 수준 트레이스 스팬 메트릭. `spanmetrics`는
  별개가 아니다.
- `application_span_otel`: OpenTelemetry 형식(`traces.span.metrics.calls` 등)의
  애플리케이션 수준 트레이스 스팬 메트릭. `span_metrics`는 별개다.
- `application_span_sizes`: 요청 및 응답 크기를 보고하는, 사용
  중단(deprecated)된 애플리케이션 수준 트레이스 스팬 메트릭.
- `application_service_graph`: 애플리케이션 수준 서비스 그래프 메트릭. 서비스
  탐색에는 DNS를 사용하고, DNS 이름이 OBI가 사용하는 OpenTelemetry 서비스 이름과
  일치하도록 하는 것을 권장한다. 쿠버네티스 환경에서는 서비스 이름 탐색이
  설정하는 OpenTelemetry 서비스 이름이 서비스 그래프 메트릭에 가장 적합하다.
- `network`: 네트워크 수준 메트릭. 자세한 내용은
  [네트워크 메트릭](/docs/zero-code/obi/network/) 구성 문서를 참고한다.
- `network_flow_packets`: 네트워크 패킷 카운터 메트릭. 자세한 내용은
  [네트워크 메트릭](/docs/zero-code/obi/network/) 구성 문서를 참고한다.
- `network_inter_zone`: 네트워크 존 간 메트릭. 자세한 내용은
  [네트워크 메트릭](/docs/zero-code/obi/network/) 구성 문서를 참고한다.
- `stats`: 모든 TCP 통계 메트릭.
- `stats_tcp_rtt`: TCP 왕복 시간 히스토그램 메트릭.
- `stats_tcp_failed_connections`: 실패 원인 레이블이 붙은 TCP 연결 실패 카운터
  메트릭.
- `stats_tcp_successful_connections`: TCP 연결 성공 카운터 메트릭.
- `stats_tcp_retransmits`: TCP 재전송 카운터 메트릭.
- `stats_tcp_io`: I/O 방향 레이블이 붙은, 소켓 계층에서 전송한 TCP 바이트. 이
  기능은 모든 TCP 송신 및 수신 호출을 관측하므로 다른 stats 기능보다 오버헤드가
  클 수 있다.
- `ebpf`: 로드된 프로브와 맵의 eBPF 런타임 메트릭. 프로메테우스 익스포터와 내부
  메트릭 리포터로 노출한다.

:::note
v0.11.0부터 OTLP 직접 내보내기는 다음 메트릭 이름에 OpenTelemetry 점 표기법을 사용한다.

- `target_info`는 이제 `target.info`다.
- `traces_target_info`는 이제 `traces.target.info`다.
- `traces_host_info`는 이제 `traces.host.info`다.
- `traces_span_metrics_calls_total`은 이제 `traces.span.metrics.calls`다.
- `traces_span_metrics_duration`은 이제 `traces.span.metrics.duration`이다.

프로메테우스 메트릭 이름은 그대로다. v0.11.0으로 업그레이드할 때 OTLP 쿼리와 대시보드를 업데이트한다.
:::

`application` 번들에는 HTTP 본문 크기 히스토그램이 포함된다. 이 히스토그램 없이 RED 메트릭만 유지하려면 `metrics.features: [application_red]`를 설정한다. 서비스에 `discovery.instrument[].metrics.features`를 설정한 경우, 둘 다 필요하면 `application_red`와 `application_sizes`를 함께 넣는다.

### 애플리케이션별 메트릭 내보내기 기능

OBI에서는 각 `discovery > instrument` 항목에 `metrics > features` 속성을 추가해, 전역 메트릭 내보내기 기능을 애플리케이션별로 재정의할 수도 있다.

예를 들어 다음 구성을 보자.

- `apache`, `nginx`, `tomcat` 서비스 인스턴스는 (최상위 `metrics > features`
  구성에 정의한 대로) `application_service_graph` 메트릭만 내보낸다.

- `pyserver` 서비스는 `application` 메트릭 그룹만 내보낸다.

- 3030 또는 3040 포트에서 수신 대기하는 서비스는 `application`,
  `application_span`, `application_service_graph` 메트릭 그룹을 내보낸다.

```yaml
metrics:
  features: ['application_service_graph']
discovery:
  instrument:
    - open_ports: 3030,3040
      metrics:
        features:
          - 'application'
          - 'application_span'
          - 'application_service_graph'
    - name: pyserver
      open_ports: 7773
      metrics:
        features:
          - 'application'
    - name: apache
      open_ports: 8080
    - name: nginx
      open_ports: 8085
    - name: tomcat
      open_ports: 8090
```

<a id="runtime-metrics"></a>

## 런타임 메트릭

OBI는 대상 프로세스의 SDK를 변경하지 않고 런타임 메트릭을 수집할 수 있다.

`application_runtime` 메트릭 기능으로 Go, JVM, .NET, Node.js, Python 런타임 메트릭을 활성화한다. Go 런타임 값은 대상이 가비지 컬렉션 주기를 한 번 마친 뒤에 보고되므로, 새 프로세스는 이 메트릭을 즉시 방출하지 않을 수 있다. `GOGC`, `GOMEMLIMIT`, `GOMAXPROCS`의 변경은 다음 주기가 완료된 뒤에 반영된다.

Node.js의 경우 OBI는 이벤트 루프 시간, 사용률, 지연을 초당 한 번 샘플링한다. 이벤트 루프 시간과 사용률에는 Node.js 14.10 이상이 필요하다. 지연 메트릭에는 Node.js 16.14 이상이 필요하다. OBI는 메인 스레드 이벤트 루프만 보고하며, OBI가 런타임 메트릭 에이전트를 주입하려면 inspector에 접근할 수 있어야 한다.

Linux의 .NET 8 이상에서는 OBI가 프로세스의 진단 소켓을 통해 런타임 메트릭을 수집한다. 진단을 활성화한 상태로 두고, OBI가 대상 프로세스의 파일 시스템을 통해 소켓에 접근할 수 있게 한다. v0.15.2에는 프로세서 수, 프로세스 CPU 시간, 마지막 컬렉션의 힙 크기가 추가되었다. 기본 폴링 간격은 1초이며 `dotnet_runtime_metrics.sampling_interval`로 구성한다. 진단 IPC의 설정과 종료에는 `dotnet_runtime_metrics.timeout`(기본값 `10s`)을 사용한다. 수집 방식과 메트릭 제공 여부는 [.NET 런타임 레퍼런스](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/devdocs/runtimes/dotnet.md)를 참고한다.

OBI가 HotSpot JVM 메모리 메트릭을 샘플링하는 주기는 `jvm_runtime_metrics.sampling_interval`로 제어한다.

```yaml
metrics:
  features: [application_runtime]
jvm_runtime_metrics:
  sampling_interval: 1s
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ------------------------------------------------------------------ | ----------------------------------------------- | -------- | ------- |
| `sampling_interval`<br>`OBI_JVM_RUNTIME_METRICS_SAMPLING_INTERVAL` | OBI가 JVM 런타임 메트릭을 샘플링하는 주기를 설정한다. | Duration | `1s` |

<a id="opentelemetry-metrics-exporter-component"></a>

## OpenTelemetry 메트릭 익스포터 컴포넌트

YAML 섹션: `otel_metrics_export`

구성 파일이나 환경 변수에서 endpoint 속성을 설정해 OpenTelemetry 메트릭 내보내기 컴포넌트를 활성화한다. [메트릭 내보내기 구성 옵션](#opentelemetry-metrics-exporter-component)을 참고한다.

YAML 구성의 `otel_metrics_export` 섹션이나 환경 변수로 이 컴포넌트를 구성한다.

이 문서에 설명한 구성 외에도, 이 컴포넌트는 [표준 OpenTelemetry 익스포터 구성](/docs/languages/sdk-configuration/otlp-exporter/)의 환경 변수를 지원한다.

예를 들면 다음과 같다.

```yaml
otel_metrics_export:
  ttl: 5m
  endpoint: http://otelcol:4318
  protocol: grpc
  buckets:
    duration_histogram: [0, 1, 2]
  histogram_aggregation: base2_exponential_bucket_histogram
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- | --------------------------- |
| `endpoint`<br>`OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` | OBI가 메트릭을 보내는 엔드포인트다. HTTP(S), gRPC, 그리고 `unix:///var/run/otel.sock`이나 `unix://@otel` 같은 Unix 도메인 소켓 엔드포인트를 지원한다. | URL | |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | 메트릭 익스포터와 트레이스 익스포터의 공유 엔드포인트다. OBI는 메트릭을 보낼 때 OpenTelemetry 표준에 따라 URL에 `/v1/metrics` 경로를 추가한다. 이 동작을 막으려면 메트릭 전용 설정을 사용한다. | URL | |
| `protocol`<br>`OTEL_EXPORTER_OTLP_METRICS_PROTOCOL` | OpenTelemetry 엔드포인트의 전송 프로토콜/인코딩이다. [메트릭 내보내기 프로토콜](#metrics-export-protocol)을 참고한다. [허용 값](/docs/languages/sdk-configuration/otlp-exporter/#otel_exporter_otlp_protocol)은 `http/json`, `http/protobuf`, `grpc`다. | 문자열 | 사용 포트에서 추론 |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | 공유 엔드포인트와 비슷하게, 메트릭과 트레이스에 사용할 프로토콜이다. | 문자열 | 사용 포트에서 추론 |
| `insecure_skip_verify`<br>`OTEL_EBPF_INSECURE_SKIP_VERIFY` | `true`면 OBI는 검증을 건너뛰고 모든 서버 인증서를 수락한다. 프로덕션이 아닌 환경에서만 이 설정을 재정의한다. | boolean | `false` |
| `interval`<br>`OTEL_EBPF_METRICS_INTERVAL` | 내보내기 간격이다. | Duration | `60s` |
| `allow_service_graph_self_references`<br>`OTEL_EBPF_ALLOW_SERVICE_GRAPH_SELF_REFERENCES` | 자기 자신을 호출하는 서비스처럼 자기 참조하는 서비스를 OBI가 서비스 그래프 생성에 포함할지 제어한다. 자기 참조는 서비스 그래프의 유용성을 낮추고 데이터 카디널리티를 높인다. | boolean | `false` |
| `instrumentations`<br>`OTEL_EBPF_METRICS_INSTRUMENTATIONS` | OBI가 데이터를 수집할 메트릭 계측 목록이다. [메트릭 계측](#metrics-instrumentation) 절을 참고한다. | 문자열 목록 | `["*"]` |
| `buckets` | 여러 히스토그램의 버킷 경계를 재정의하는 방법을 설정한다. [히스토그램 버킷 재정의](/docs/zero-code/obi/configure/metrics-histograms/)를 참고한다. | (해당 없음) | Object |
| `histogram_aggregation`<br>`OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION` | OBI가 히스토그램 측정 도구(instrument)에 사용하는 기본 집계를 설정한다. 허용 값은 [`explicit_bucket_histogram`](/docs/specs/otel/metrics/sdk/#explicit-bucket-histogram-aggregation) 또는 [`base2_exponential_bucket_histogram`](/docs/specs/otel/metrics/sdk/#base2-exponential-bucket-histogram-aggregation)이다. | `string` | `explicit_bucket_histogram` |

<a id="metrics-export-protocol"></a>

### 메트릭 내보내기 프로토콜

메트릭 익스포터는 HTTP로 protobuf를 보낸다. Config v1은 `http/json`을 받아들이지만 메트릭을 protobuf로 보내고 경고를 로그에 남긴다. JSON 인코딩은 트레이스에서만 지원한다.

프로토콜을 설정하지 않으면 OBI는 다음과 같이 프로토콜을 정한다.

- `grpc`: 포트가 `4317`로 끝나는 경우. 예: `4317`, `14317`, `24317`.
- `http/protobuf`: 포트가 `4318`로 끝나는 경우. 예: `4318`, `14318`,
  `24318`.

<a id="metrics-instrumentation"></a>

### 메트릭 계측

OBI가 데이터를 수집할 수 있는 계측 영역 목록은 다음과 같다.

- `*`: 모든 계측. `*`가 있으면 OBI는 다른 값을 무시한다
- `http`: HTTP/HTTPS/HTTP/2 애플리케이션 메트릭
- `grpc`: gRPC 애플리케이션 메트릭
- `sql`: SQL 데이터베이스 클라이언트 호출 메트릭(PostgreSQL, MySQL, pgx 같은
  Go `database/sql` 드라이버 포함)
- `redis`: Redis 클라이언트/서버 데이터베이스 메트릭
- `kafka`: Kafka 클라이언트/서버 메시지 큐 메트릭
- `mqtt`: MQTT 발행/구독 메시지 메트릭(MQTT 3.1.1 및 5.0)
- `nats`: NATS 발행/구독 메시지 메트릭
- `amqp`: AMQP 1.0 발행/처리 메시지 메트릭
- `couchbase`: Couchbase N1QL/SQL++ 쿼리 메트릭과 memcached 프로토콜 기반
  KV(Key-Value) 프로토콜 메트릭
- `memcached`: Memcached ASCII 프로토콜 메트릭
- `genai`: GenAI 클라이언트 메트릭(OpenAI, Anthropic, Gemini, AWS Bedrock, Qwen,
  MCP, 지원하는 embedding, rerank, 벡터 검색 API)
- `gpu`: GPU 성능 메트릭
- `mongo`: MongoDB 클라이언트 호출 메트릭
- `dns`: DNS 쿼리 메트릭
- `sunrpc`: TCP 기반 ONC RPC 클라이언트 및 서버 메트릭

예를 들어 `instrumentations` 옵션을 `http,grpc`로 설정하면 `HTTP/HTTPS/HTTP2`와 `gRPC` 애플리케이션 메트릭 수집이 활성화되고 다른 계측은 비활성화된다.

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------- | ------- |
| `instrumentations`<br>`OTEL_EBPF_METRICS_INSTRUMENTATIONS` | OBI가 데이터를 수집할 계측 목록이다. [메트릭 계측](#metrics-instrumentation) 절을 참고한다. | 문자열 목록 | `["*"]` |

## OpenTelemetry 트레이스 익스포터 컴포넌트

YAML 섹션: `otel_traces_export`

YAML 구성의 `otel_traces_export` 섹션이나 환경 변수로 이 컴포넌트를 구성할 수 있다.

이 문서에 설명한 구성 외에도, 이 컴포넌트는 [표준 OpenTelemetry 익스포터 구성](/docs/languages/sdk-configuration/otlp-exporter/)의 환경 변수를 지원한다.

```yaml
otel_traces_export:
  endpoint: http://jaeger:4317
  protocol: grpc
  instrumentations: ['http', 'sql']
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `endpoint`<br>`OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`<br>`OTEL_EXPORTER_OTLP_ENDPOINT` | OBI가 트레이스를 보내는 엔드포인트다. `unix:///var/run/otel.sock`이나 `unix://@otel` 같은 Unix 도메인 소켓을 지원한다. `OTEL_EXPORTER_OTLP_ENDPOINT`를 사용하면 OBI는 OpenTelemetry 표준에 따라 HTTP 내보내기에 `/v1/traces`를 자동으로 추가한다. | URL | |
| `protocol`<br>`OTEL_EXPORTER_OTLP_TRACES_PROTOCOL`<br>`OTEL_EXPORTER_OTLP_PROTOCOL` | OpenTelemetry 엔드포인트의 전송 프로토콜/인코딩이다. [트레이스 내보내기 프로토콜](#traces-export-protocol)을 참고한다. [허용 값](/docs/languages/sdk-configuration/otlp-exporter/#otel_exporter_otlp_protocol)은 `http/json`, `http/protobuf`, `grpc`다. | 문자열 | 사용 포트에서 추론 |
| `insecure_skip_verify`<br>`OTEL_EBPF_INSECURE_SKIP_VERIFY` | `true`면 OBI는 검증을 건너뛰고 모든 서버 인증서를 수락한다. 프로덕션이 아닌 환경에서만 이 설정을 재정의한다. | boolean | `false` |
| `compression`<br>`OTEL_EXPORTER_OTLP_TRACES_COMPRESSION` | 내보내는 OTLP 트레이스 페이로드를 압축한다. 허용 값: `gzip`, `none`. | 문자열 | 설정 안 됨 |
| `instrumentations`<br>`OTEL_EBPF_TRACES_INSTRUMENTATIONS` | OBI가 데이터를 수집할 계측 목록이다. [트레이스 계측](#traces-instrumentation)을 참고한다. | 문자열 목록 | `http`, `grpc`, `sql`, `redis`, `kafka`, `mqtt`, `nats`, `amqp`, `mongo`, `couchbase`, `memcached`, `sunrpc`, `aerospike` |

<a id="traces-export-protocol"></a>

### 트레이스 내보내기 프로토콜

프로토콜을 설정하지 않으면 OBI는 다음과 같이 프로토콜을 정한다.

- `grpc`: 포트가 `4317`로 끝나는 경우. 예: `4317`, `14317`, `24317`.
- `http/protobuf`: 포트가 `4318`로 끝나는 경우. 예: `4318`, `14318`,
  `24318`.

<a id="traces-instrumentation"></a>

### 트레이스 계측

OBI가 데이터를 수집할 수 있는 계측 영역 목록은 다음과 같다.

- `*`: 모든 계측. `*`가 있으면 OBI는 다른 값을 무시한다
- `http`: HTTP/HTTPS/HTTP/2 애플리케이션 트레이스
- `grpc`: gRPC 애플리케이션 트레이스
- `sql`: SQL 데이터베이스 클라이언트 호출 메트릭(PostgreSQL, MySQL, pgx 같은
  Go `database/sql` 드라이버 포함)
- `redis`: Redis 클라이언트/서버 데이터베이스 트레이스
- `kafka`: Kafka 클라이언트/서버 메시지 큐 트레이스
- `mqtt`: MQTT 발행/구독 메시지 트레이스(MQTT 3.1.1 및 5.0)
- `nats`: NATS 발행/구독 메시지 트레이스
- `amqp`: AMQP 1.0 발행/처리 메시지 트레이스
- `couchbase`: 쿼리 텍스트와 작업 세부 정보를 포함한 Couchbase N1QL/SQL++ 쿼리
  트레이스와 KV(Key-Value) 프로토콜 트레이스
- `memcached`: Memcached ASCII 프로토콜 트레이스
- `genai`: GenAI 클라이언트 트레이스(OpenAI, Anthropic, Gemini, AWS Bedrock,
  Qwen, MCP, 지원하는 embedding, rerank, 벡터 검색 API)
- `gpu`: GPU 성능 트레이스
- `mongo`: MongoDB 클라이언트 호출 트레이스
- `dns`: DNS 쿼리 트레이스
- `sunrpc`: TCP 기반 ONC RPC 클라이언트 및 서버 트레이스

예를 들어 `instrumentations` 옵션을 `http,grpc`로 설정하면 `HTTP/HTTPS/HTTP2`와 `gRPC` 애플리케이션 트레이스 수집이 활성화되고 다른 계측은 비활성화된다.

#### MQTT 계측

OBI는 IoT와 임베디드 시스템에서 흔히 쓰는 경량 메시징 프로토콜인 MQTT 통신을 자동으로 계측한다.

**지원하는 작업**:

- `publish`: 토픽에 메시지 발행
- `subscribe`: 토픽 구독 요청

**프로토콜 버전**:

- MQTT 3.1.1
- MQTT 5.0

**수집 항목**:

- 토픽 이름(구독 작업에서는 첫 번째 토픽 필터로 제한)
- 작업 지연 시간
- 클라이언트-서버 통신 패턴

**제한 사항**:

- 구독 작업에서는 첫 번째 토픽 필터만 수집한다
- 오버헤드를 최소화하기 위해 메시지 페이로드는 수집하지 않는다

**유스케이스 예**: MQTT 브로커에 센서 데이터를 발행하는 IoT 게이트웨이를 모니터링해, 메시지 전달률을 추적하고 통신 문제를 식별한다.

#### PostgreSQL pgx 드라이버 계측

OBI는 PostgreSQL 데이터베이스용 고성능 네이티브 Go 드라이버인 pgx를 위한 전용 계측을 제공한다.

**pgx 계측의 특징**: pgx 계측은 Go 전용 eBPF 트레이싱으로 Go 드라이버에 직접 훅을 걸어, 일반적인 네트워크 수준 SQL 계측의 오버헤드 없이 데이터베이스 전용 옵저버빌리티를 제공한다.

**지원하는 작업**:

- `Query`: 결과 집합이 있는 SQL 쿼리 실행
- 커넥션 풀링(pgxpool 사용)
- 네이티브 pgx API와 database/SQL 래퍼 인터페이스 모두

**수집 항목**:

- SQL 쿼리 텍스트
- PostgreSQL 서버 호스트 이름(pgx 연결 구성에서 추출)
- 작업 지속 시간과 오류 세부 정보
- 모든 표준 database/SQL 메트릭 레이블

**지원하는 pgx 버전**: pgx v5.0.0 이상(v5.8.0까지 테스트). database/SQL 래퍼 `github.com/jackc/pgx/v5/stdlib`를 통해서도 지원한다

#### Couchbase 계측

Couchbase는 직접 키-값 액세스와 SQL++를 통한 SQL 유사 쿼리를 모두 지원하는 NoSQL 문서 데이터베이스로, 유연한 스키마와 고가용성이 필요한 애플리케이션에 흔히 쓰인다. OBI는 두 가지 프로토콜로 Couchbase 작업을 계측한다.

- **KV(Key-Value) 프로토콜**: 11210 포트에서 직접 키-값 액세스에 쓰는 바이너리
  프로토콜로,
  [Memcached Binary Protocol](https://github.com/couchbase/memcached/blob/master/docs/BinaryProtocol.md)의
  확장을 기반으로 한다.
- **SQL++(N1QL)**: 8093 포트에서 `/query/service` 엔드포인트를 사용하는 HTTP
  기반 쿼리 프로토콜.

##### KV(Key-Value) 프로토콜

**수집 항목**:

| 속성 | 출처 | 예시 |
| ------------------------- | ---------------------- | ------------------- |
| `db.system.name`          | Constant               | `couchbase`         |
| `db.operation.name`       | Opcode                 | `GET`, `SET`        |
| `db.namespace`            | Bucket                 | `travel-sample`     |
| `db.collection.name`      | Scope + Collection     | `inventory.airline` |
| `db.collection.name`      | Collection             | `airline`           |
| `db.response.status_code` | 상태 코드(오류 시) | `1` |
| `server.address`          | Connection info        | Server hostname     |
| `server.port`             | Connection info        | `11210`             |

**버킷, 스코프, 컬렉션 추적**: Couchbase는 Bucket → Scope → Collection의 계층형 네임스페이스를 사용한다. 요청마다 네임스페이스를 지정하는 프로토콜과 달리, 네임스페이스는 연결 수준에서 설정된다.

- `SELECT_BUCKET`(트레이싱하지 않음): 연결의 이후 모든 작업에 사용할 활성 버킷을
  설정한다. MySQL의 `USE database`나 Redis의 `SELECT db_number`와 비슷하다.
- `GET_COLLECTION_ID`(트레이싱하지 않음): `scope.collection` 경로를 숫자 컬렉션
  ID로 해석한다. OBI는 이를 사용해 스팬 속성에 스코프와 컬렉션 이름을 보강한다.

OBI는 연결별로 버킷, 스코프, 컬렉션 이름의 캐시를 유지하고, 이를 이후의 모든 스팬에 붙인다.

**제한 사항**:

- OBI 시작 전에 `SELECT_BUCKET`이 발생하면 해당 연결의 버킷 이름을 알 수 없다
- OBI 시작 전에 `GET_COLLECTION_ID`가 발생하면 컬렉션 이름을 알 수 없다
- 인증 작업과 메타데이터 작업은 수집하지 않는다
- 이 제한은 OBI 초기화 전에 맺은 연결에만 영향을 준다

##### SQL++(N1QL) 작업

SQL++ 쿼리(N1QL 쿼리 언어의 현재 이름)는 8093 포트의 `/query/service` 엔드포인트에 있는 Couchbase HTTP 쿼리 서비스를 통해 자동으로 감지된다.

**지원하는 작업**:

- 모든 SQL++ 쿼리 유형: SELECT, INSERT, UPDATE, DELETE, UPSERT
- SQL 경로(예: `bucket.scope.collection`)로 접근하는 버킷 및 컬렉션 작업
- 컬렉션 간, 버킷 간 쿼리

**수집 항목**:

| 속성 | 출처 | 예시 |
| ------------------------- | ---------------------------- | ---------------------------- |
| `db.system.name` | N1QL 버전 헤더 | `couchbase` 또는 `other_sql` |
| `db.operation.name`       | SQL parser                   | `SELECT`, `INSERT`, `UPDATE` |
| `db.namespace`            | Table path / `query_context` | `travel-sample`              |
| `db.collection.name`      | Table path                   | `inventory.airline`          |
| `db.query.text` | 요청 본문 | 전체 SQL++ 쿼리 텍스트 |
| `db.response.status_code` | 오류 코드(오류 시) | `12003` |
| `error.type` | 오류 메시지(오류 시) | Couchbase의 오류 메시지 |

**지원하는 데이터베이스**:

- **Couchbase Server**: 응답의 N1QL 버전 헤더로 감지한다
- **기타 SQL++ 구현**: Apache AsterixDB와 호환 데이터베이스도 일반
  `other_sql` 표시로 지원한다

**요청 형식**: SQL++ 요청은 `/query/service`에 보내는 JSON 본문과 폼 인코딩 POST를 모두 받아들인다.

<div class="otel-tabs">
<input type="radio" name="tabs-155" id="tab-155-1" checked /><label for="tab-155-1">JSON Body</label>
<section>

```json
{
  "statement": "SELECT * FROM `bucket`.`scope`.`collection` WHERE id = $1",
  "query_context": "default:`bucket`.`scope`"
}
```

</section>
<input type="radio" name="tabs-155" id="tab-155-2" /><label for="tab-155-2">Form Encoded</label>
<section>

```text
statement=SELECT+*+FROM+users&query_context=default:`travel-sample`.`inventory`
```

</section>
</div>

**네임스페이스 해석**: 파서는 다음에서 버킷과 컬렉션을 추출한다.

1. SQL 문의 테이블 경로: `` `bucket`.`scope`.`collection` ``
2. `query_context` 필드(있는 경우)
3. 단일 식별자: (`query_context`가 있으면) 컬렉션 이름으로, (`query_context`가
   없는 레거시 모드면) 버킷 이름으로 처리

**구성**: SQL++ 계측은 명시적으로 활성화해야 한다.

```bash
export OTEL_EBPF_HTTP_SQLPP_ENABLED=true
export OTEL_EBPF_BPF_BUFFER_SIZE_HTTP=2048  # Larger than default; needed to capture request/response bodies
```

**제한 사항**:

- 버킷과 컬렉션을 알아내려면 쿼리의 SQL 경로 표기(예:
  `bucket.scope.collection`)나 요청의 `query_context` 필드가 필요하다
- Couchbase 버전 헤더가 없는 응답은 일반 `other_sql` 작업으로 표시한다

**유스케이스 예**: 세션 저장과 콘텐츠 관리에 Couchbase를 사용하는 트래픽이 많은 웹 애플리케이션을 모니터링해, 쿼리 성능을 추적하고 비효율적인 N1QL 쿼리를 식별한다.

<a id="prometheus-exporter-component"></a>

## 프로메테우스 익스포터 컴포넌트

YAML 섹션: `prometheus_export`

YAML 구성의 `prometheus_export` 섹션이나 환경 변수로 이 컴포넌트를 구성할 수 있다. 이 컴포넌트는 자동 계측 도구에 HTTP 엔드포인트를 열어, 외부 스크레이퍼가 프로메테우스 형식의 메트릭을 가져갈 수 있게 한다. `port` 속성을 설정하면 활성화된다.

```yaml
prometheus_export:
  port: 8999
  path: /metrics
  extra_resource_attributes: ['deployment_environment']
  ttl: 1s
  buckets:
    request_size_histogram: [0, 10, 20, 22]
    response_size_histogram: [0, 10, 20, 22]
  instrumentations: ['http', 'sql']
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------ |
| `port`<br>`OTEL_EBPF_PROMETHEUS_PORT` | 프로메테우스 스크레이프 엔드포인트의 HTTP 포트다. 설정하지 않거나 0이면 프로메테우스 엔드포인트를 열지 않는다. | int | |
| `path`<br>`OTEL_EBPF_PROMETHEUS_PATH` | 프로메테우스 메트릭 목록을 가져오는 HTTP 쿼리 경로다. | 문자열 | `/metrics` |
| `extra_resource_attributes`<br>`OTEL_EBPF_PROMETHEUS_EXTRA_RESOURCE_ATTRIBUTES` | 보고하는 `target_info` 메트릭에 추가할 리소스 속성 목록이다. 런타임에 발견되는 속성에 대한 중요한 내용은 [추가 리소스 속성](#prometheus-extra-resource-attributes)을 참고한다. | 문자열 목록 | |
| `ttl`<br>`OTEL_EBPF_PROMETHEUS_TTL` | 메트릭 인스턴스가 이 기간 동안 업데이트되지 않으면 보고하지 않는다. 종료된 애플리케이션 인스턴스를 무기한 보고하지 않기 위해 사용한다. | Duration | `5m` |
| `buckets` | 여러 히스토그램의 버킷 경계를 재정의하는 방법을 설정한다. [히스토그램 버킷 재정의](/docs/zero-code/obi/configure/metrics-histograms/)를 참고한다. | Object | |
| `exemplar_filter`<br>`OTEL_EBPF_PROMETHEUS_EXEMPLAR_FILTER` | 프로메테우스 메트릭에 이그젬플러(exemplar)를 언제 붙일지 제어한다. 허용 값: `always_on`, `always_off`, `trace_based`. | 문자열 | `always_off` |
| `allow_service_graph_self_references`<br>`OTEL_EBPF_PROMETHEUS_ALLOW_SERVICE_GRAPH_SELF_REFERENCES` | OBI가 서비스 그래프 생성에 자기 참조 서비스를 포함할지 여부다. 자기 참조는 서비스 그래프에 유용하지 않고 데이터 카디널리티를 높인다. | boolean | `false` |
| `instrumentations`<br>`OTEL_EBPF_PROMETHEUS_INSTRUMENTATIONS` | OBI가 데이터를 수집할 계측 목록이다. [프로메테우스 계측](#prometheus-instrumentation) 절을 참고한다. | 문자열 목록 | `["*"]` |

<a id="prometheus-extra-resource-attributes"></a>

### 프로메테우스 추가 리소스 속성

프로메테우스 API 클라이언트의 내부 제한 때문에, OBI는 각 메트릭에 노출할 속성을 미리 알아야 한다. 따라서 계측 중 런타임에 발견되는 일부 속성은 기본적으로 보이지 않는다. 예를 들어 쿠버네티스 어노테이션이나 대상 애플리케이션의 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수로 애플리케이션마다 정의한 속성이 그렇다.

예를 들어 애플리케이션이 `OTEL_RESOURCE_ATTRIBUTES=deployment.environment=production`을 환경 변수로 정의한 경우, 메트릭을 OpenTelemetry로 내보내면 `target_info{deployment.environment="production"}` 속성이 기본으로 보이지만 프로메테우스로 내보내면 보이지 않는다.

`deployment_environment`가 프로메테우스에 보이게 하려면 `extra_resource_attributes` 목록에 추가해야 한다.

<a id="prometheus-instrumentation"></a>

### 프로메테우스 계측

OBI가 데이터를 수집할 수 있는 계측 영역 목록은 다음과 같다.

- `*`: 모든 계측. `*`가 있으면 OBI는 다른 값을 무시한다
- `http`: HTTP/HTTPS/HTTP/2 애플리케이션 메트릭
- `grpc`: gRPC 애플리케이션 메트릭
- `sql`: SQL 데이터베이스 클라이언트 호출 메트릭(PostgreSQL, MySQL, pgx 같은
  Go `database/sql` 드라이버 포함)
- `redis`: Redis 클라이언트/서버 데이터베이스 메트릭
- `kafka`: Kafka 클라이언트/서버 메시지 큐 메트릭
- `mqtt`: MQTT 발행/구독 메시지 메트릭
- `nats`: NATS 발행/구독 메시지 메트릭
- `amqp`: AMQP 1.0 발행/처리 메시지 메트릭
- `couchbase`: Couchbase N1QL/SQL++ 쿼리 메트릭과 KV 프로토콜 메트릭
- `memcached`: Memcached ASCII 프로토콜 메트릭
- `genai`: GenAI 클라이언트 메트릭(OpenAI, Anthropic, Gemini, AWS Bedrock, Qwen,
  MCP, 지원하는 embedding, rerank, 벡터 검색 API)
- `gpu`: GPU 성능 메트릭
- `mongo`: MongoDB 클라이언트 호출 메트릭
- `dns`: DNS 쿼리 메트릭
- `sunrpc`: TCP 기반 ONC RPC 클라이언트 및 서버 메트릭

예를 들어 `instrumentations` 옵션을 `http,grpc`로 설정하면 `HTTP/HTTPS/HTTP2`와 `gRPC` 애플리케이션 메트릭 수집이 활성화되고 다른 계측은 비활성화된다.
