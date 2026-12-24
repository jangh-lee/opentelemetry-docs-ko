---
title: OpenTelemetry eBPF 계측
description: 자동 계측을 위한 OpenTelemetry eBPF 계측 사용법을 알아본다.
sidebar:
  label: OBI
---

OpenTelemetry 라이브러리는 널리 쓰이는 프로그래밍 언어와 프레임워크의 텔레메트리 수집 기능을 제공한다. 하지만 분산 트레이싱을 시작하는 일은 복잡할 수 있다. Go나 Rust 같은 일부 컴파일 언어에서는 코드에 트레이스포인트를 직접 추가해야 한다.

OpenTelemetry eBPF 계측(OBI)은 애플리케이션 옵저버빌리티를 쉽게 시작할 수 있는 자동 계측 도구이다. OBI는 eBPF를 사용해 애플리케이션 실행 파일과 OS 네트워킹 계층을 자동으로 검사하고, 지원하는 Linux 워크로드의 트레이스 스팬, RED(Rate Errors Duration) 메트릭, 런타임 메트릭, 애플리케이션 및 네트워크 관계를 캡처한다. 모든 데이터 캡처는 애플리케이션 코드나 구성을 수정하지 않고 이루어진다.

OBI는 다음 기능을 제공한다.

- **폭넓은 언어 지원**: Java(JDK 8+), .NET, Go, Python, Ruby, Node.js, C, C++,
  Rust
- **경량**: 코드 변경, 라이브러리 설치, 재시작이 필요 없다
- **효율적인 계측**: eBPF 프로브가 최소한의 오버헤드로 트레이스와 메트릭을
  캡처한다
- **분산 트레이싱**: 분산 트레이스 스팬을 캡처해 컬렉터(Collector)에 보고한다
- **로그 보강**: 상관관계를 위해 JSON 로그와 평문 로그에 트레이스 컨텍스트를
  보강한다
- **Kubernetes 네이티브**: Kubernetes 애플리케이션에 구성 없는 자동 계측을
  제공한다
- **암호화 통신 가시성**: 복호화 없이 TLS/SSL 트랜잭션을 캡처한다
- **컨텍스트 전파**: 서비스 간에 트레이스 컨텍스트를 자동으로 전파한다
- **프로토콜 지원(클라이언트와 서버)**: HTTP/S, HTTP/2, gRPC, Kafka, NATS,
  MQTT, Memcached, SunRPC(NFS 포함), JSON-RPC
- **프로토콜 지원(클라이언트만)**: AMQP 1.0, DNS 쿼리
- **데이터베이스 계측(클라이언트와 서버)**: PostgreSQL(pgx 드라이버 포함),
  MySQL, MSSQL, Redis
- **데이터베이스 계측(클라이언트만)**: MongoDB, Couchbase(N1QL/SQL++ 및 KV
  프로토콜), Aerospike, Elasticsearch, OpenSearch
- **HTTP 페이로드 계측**: 서버 측 GraphQL, 클라이언트 측 Elasticsearch,
  OpenSearch, AWS S3, SQS, SNS, 그리고 클라이언트와 서버 양쪽의 MCP over
  JSON-RPC
- **GenAI 계측**: OpenAI, OpenAI 호환 게이트웨이, Ollama, Anthropic Claude,
  Google AI Studio(Gemini), AWS Bedrock, Qwen(DashScope), MCP over JSON-RPC,
  임베딩 및 리랭크 API, 벡터 검색 시스템의 트레이스와 메트릭
- **런타임 메트릭**: SDK 변경 없이 Go, JVM, .NET, Node.js, Python 런타임
  메트릭을 수집한다
- **GPU 계측**: Linux에서 지원하는 CUDA 런타임 작업을 캡처한다
- **스팬 메트릭과 서비스 그래프 메트릭**: 애플리케이션 스팬 메트릭과 서비스 간
  관계를 내보낸다
- **낮은 카디널리티 메트릭**: 비용 절감을 위한 낮은 카디널리티의 Prometheus
  호환 메트릭
- **네트워크 옵저버빌리티**: 바이트 및 패킷 카운터, TCP RTT, 재전송, 연결, 소켓
  I/O 메트릭으로 서비스 간 네트워크 플로우를 캡처한다
- **향상된 서비스 탐색**: DNS 해석을 사용한 향상된 서비스 이름 조회
- **컬렉터 통합**: OBI를 OpenTelemetry 컬렉터 리시버 컴포넌트로 실행한다

## 안정성

OBI v1.0.0은 첫 안정 릴리스이다. 다음 항목의 호환성을 보장한다.

- [`go.opentelemetry.io/obi`](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/VERSIONING.md#go-module-api)의
  공개 Go API.
- Config v2, 그로부터 생성한 스키마, OpenTelemetry 선언적 구성의 지원 하위 집합.
- 문서화된 CLI 플래그, 환경 변수, 릴리스 바이너리, 컨테이너 이미지 동작.
- OTLP와 내장 Prometheus 출력 모두에서 `stable`로 분류한 텔레메트리.
- 지원 환경과 문서화된 업그레이드 및 사용 중단 규칙.

이 보장을 깨는 변경에는 새 메이저 버전이 필요하다. 마이너 릴리스는 호환되는 기능을 추가할 수 있으며, 패치 릴리스는 호환성을 유지한다. [릴리스 노트](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v1.0.0)와 [버전 관리 정책](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/VERSIONING.md#compatibility-and-release-rules-after-v1)을 참고한다.

[컬렉터 리시버](/docs/zero-code/obi/configure/collector-receiver/)는 별도의 v0 릴리스 라인에서 버전을 관리한다. `stable`로 표시되지 않은 텔레메트리와 속성은 여전히 바뀔 수 있으며, 네트워크 플로우 속성 이름도 시맨틱 컨벤션을 맞추는 동안 바뀔 수 있다. [텔레메트리 안정성](/docs/zero-code/obi/metrics/#stability)을 참고한다.

## v1.0.0으로 업그레이드

- [Config v2](/docs/zero-code/obi/configure/config-v2/)를 사용한다. Config v1은 계속 지원하지만
  버그 수정이나 새 기능은 제공되지 않는다.
  [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 따르고, 롤아웃하기
  전에 마이그레이션한 구성을 인스턴스 하나에서 테스트한다.
- 컬렉터 리시버는 `v0.15.2`를 유지한다. 코어 `v1.0.0`은 별도로 선택한다.
  [컬렉터 리시버 설정](/docs/zero-code/obi/configure/collector-receiver/)을 참고한다.
- 텔레메트리 스키마 URL이 `0.15.2`에서 `1.0.0`으로 바뀐다. 이 스키마는 이전
  변환을 유지하며 새 이름 변경은 추가하지 않는다. 스키마 제한 사항은
  [텔레메트리 안정성](/docs/zero-code/obi/metrics/#stability)을 참고한다.

v1.0.0-rc.1이나 v0.15.2 이전 릴리스에서 업그레이드할 때는 [v0.15.2 릴리스 노트](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v0.15.2)에서 스팬 이름, 기본 메트릭 속성, Prometheus 레이블, Go 구성 API의 변경 사항을 검토한다. v0.14.0 이전 릴리스에서 업그레이드한다면 [v0.14.0 릴리스 노트](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v0.14.0)도 검토한다. 롤아웃하는 동안 [알려진 운영상 제한 사항](#limitations)을 확인한다.

업스트림 예시를 살펴보려면 [NGINX 연습](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/tree/v1.0.0/examples/nginx)과 [Apache 연습](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/tree/v1.0.0/examples/apache)을 참고한다.

## OBI의 동작 방식

다음 다이어그램은 OBI의 상위 수준 아키텍처와 텔레메트리 파이프라인에서 eBPF 계측이 놓이는 위치를 보여 준다.

![OBI eBPF 아키텍처](../../../../../assets/docs/zero-code/obi/ebpf-arch.svg)

<a id="compatibility"></a>

## 호환성

OBI는 다음 요구 사항을 충족하는 Linux 환경을 지원한다.

| 요구 사항 | 지원 |
| :--------------- | :-------------------------------------------------------------------- |
| CPU architecture | `amd64`, `arm64`                                                      |
| Linux 커널 | `5.8+`, 또는 필요한 eBPF 백포트가 적용된 RHEL 계열 Linux `4.18+` |
| Kernel features  | BTF                                                                   |
| 권한 | root, 또는 활성화한 OBI 기능에 필요한 Linux capability |

OBI는 다음 지원 릴리스 산출물을 게시한다.

| 산출물 | 지원 플랫폼 |
| :-------------------------------------------------- | :--------------------------- |
| `obi` 바이너리 아카이브 | Linux `amd64`, Linux `arm64` |
| `otel/ebpf-instrument` 컨테이너 이미지 | Linux `amd64`, Linux `arm64` |
| `otel/opentelemetry-ebpf-k8s-cache` 컨테이너 이미지 | Linux `amd64`, Linux `arm64` |

환경이 위 요구 사항을 충족하면 OBI를 독립 실행형 Linux 호스트, 컨테이너, Kubernetes에 배포할 수 있다.

지원 환경과 기능별 요구 사항은 [지원 현황표](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/SUPPORT_MATRIX.md)에 정의되어 있다.

OBI는 Linux가 아닌 운영 체제, `amd64`와 `arm64` 이외의 Linux 아키텍처, BTF가 없는 Linux 환경, 그리고 문서화된 RHEL 계열 `4.18+` 예외를 벗어난 Linux `5.8` 이전 커널 버전을 지원하지 않는다.

기능별 지원 세부 사항은 다음 가이드에 설명되어 있다.

- [분산 트레이스](/docs/zero-code/obi/distributed-traces/): 컨텍스트 전파 지원, 런타임별 요구 사항,
  분산 트레이싱 제한 사항
- [트레이스 컨텍스트 연결](/docs/zero-code/obi/context-propagation/): 비동기 및 스레드 기반 요청
  처리의 부모-자식 연결 지원
- [데이터 내보내기](/docs/zero-code/obi/configure/export-data/): 프로토콜, 데이터베이스, 메시징,
  GenAI, GPU, Go 라이브러리 계측 지원

<a id="limitations"></a>

## 제한 사항

OBI는 코드 변경 없이 애플리케이션과 프로토콜 옵저버빌리티를 제공하지만, 모든 상황에서 언어 수준 계측을 대체하지는 않는다. 사용자 정의 스팬, 애플리케이션별 속성, 비즈니스 이벤트, eBPF 기반 계측이 자동으로 도출할 수 없는 그 밖의 프로세스 내부 텔레메트리가 필요하면 언어 에이전트나 수동 계측을 사용한다.

OBI는 네트워크와 프로토콜 활동을 자동으로 캡처할 수 있지만, eBPF 관찰 지점에서 보이지 않는 애플리케이션별 세부 정보를 항상 복원할 수 있는 것은 아니다.

일부 기능은 핵심 플랫폼 요구 사항보다 주의 사항이 더 있거나 지원 범위가 좁다. 자세한 내용은 [분산 트레이스](/docs/zero-code/obi/distributed-traces/)와 [내보내는 계측 데이터](/docs/zero-code/obi/configure/export-data/)의 기능별 문서를 참고한다.

알려진 제한 사항과 해결되지 않은 보고는 다음과 같다.

- Kubernetes 파드가 시작되거나 재시작된 뒤 애플리케이션 메트릭이 계속 누락될 수
  있다. OBI를 재시작하면 복구될 수 있다.
  [파드 재시작 후 애플리케이션 메트릭 누락](/docs/zero-code/obi/troubleshooting/#missing-application-metrics-after-a-pod-restart)을
  참고한다.
- 한 사용자가 OpenShift 4.16의 OBI v0.9.0/v0.10.0에서
  [자식 스팬의 타임스탬프가 부모보다 이른 현상을 보고했다](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/issues/2568).
  [보고된 조건](/docs/zero-code/obi/troubleshooting/#reported-span-timestamp-anomalies)을 참고한다.
- OBI가 메타데이터를 해석할 수 없으면 서비스 그래프에 `outgoing` 대상이
  표시되거나, 같은 서비스가 Kubernetes 이름과 OpenTelemetry 이름으로 따로
  표시될 수 있다.
  [서비스 그래프 제한 사항](/docs/zero-code/obi/metrics/#service-graph-limitations)을 참고한다.

OBI에 필요한 전체 capability 목록은 [보안, 권한, capability](/docs/zero-code/obi/security/)를 참고한다.

## OBI 시작하기

- [설정](/docs/zero-code/obi/setup/) 문서에 따라 Docker나 Kubernetes에서 OBI를 시작한다.
- [트레이스-로그 상관관계](/docs/zero-code/obi/trace-log-correlation/)에서 트레이스를 애플리케이션
  로그와 연결하고 JSON 로그에 트레이스 컨텍스트를 보강하는 방법을 알아본다.
- 텔레메트리를 중앙에서 처리하도록
  [OBI를 컬렉터 리시버로 실행하는](/docs/zero-code/obi/configure/collector-receiver/) 방법을
  알아본다.

## 문제 해결

- 흔한 문제는 [문제 해결](/docs/zero-code/obi/troubleshooting/) 가이드를 참고한다.
