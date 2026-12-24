---
title: OBI Config v1에서 Config v2로 마이그레이션
description: OBI Config v1 파일을 Config v2로 안전하게 마이그레이션하는 방법을 알아본다.
sidebar:
  label: Config v2로 마이그레이션
---

OBI v0.11.0 이상에는 구성을 마이그레이션하고 검증하는 명령이 있다. 배포를 한 번에 하나씩 마이그레이션하고, 생성된 Config v2 파일을 검증하고, 테스트한 뒤에 롤아웃을 이어간다.

새 구성에는 Config v2를 사용한다. Config v1은 계속 지원하지만 버그 수정이나 새 기능은 제공되지 않는다.

이 가이드는 독립 실행형 OBI 구성과 OBI 컬렉터(Collector) 리시버 구성을 마이그레이션하는 방법을 설명한다. Config v2 구조와 지원 필드는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다.

## 마이그레이션 전 준비

마이그레이션하기 전에 롤백 계획을 준비한다.

1. 현재 Config v1 파일을 저장한다. 배포에 사용하는 정확한 OBI 바이너리 버전, 이미지
   태그 또는 이미지 다이제스트를 기록한다.
2. 환경 변수, 커맨드라인 플래그, Helm 값, Kubernetes 매니페스트, 시크릿 주입으로
   제공하는 설정을 모두 정리한다. 마이그레이션 명령은 지정한 파일만 읽는다.
3. 배포하려는 OBI 버전을 설치한다.
4. 카나리 배포에 사용할 대표 인스턴스나 워크로드를 하나 고른다.

마이그레이션 명령은 원본 파일의 치환 표현식을 해석한다. 따라서 생성된 파일에 비밀 값이 들어갈 수 있다. 출력은 비공개 임시 디렉터리에 쓰고, 꼼꼼히 검토하며, 비밀 값은 커밋하지 않는다.

## 독립 실행형 구성 마이그레이션

`obi config migrate` 명령은 Config v1 파일 하나를 받는다. 생성한 Config v2 YAML은 표준 출력에 쓰고 마이그레이션 보고서는 표준 오류에 쓴다.

```sh
umask 077
migration_dir="$(mktemp -d)"

obi config migrate ./obi-v1.yaml \
  > "${migration_dir}/obi-v2.yaml" \
  2> "${migration_dir}/migration-report.txt"
```

생성된 파일을 사용하기 전에 종료 상태를 확인한다. 종료 상태 0은 성공을 뜻한다. 성공 보고서는 `migrated v1 config to OBI config v2`로 시작한다. 오류는 `migration failed:`로 시작한다.

그런 다음 생성된 파일을 검증한다.

```sh
obi config validate "${migration_dir}/obi-v2.yaml"
```

마이그레이션 명령과 검증 명령은 다음 종료 상태를 사용한다.

| 상태 | 의미 |
| ------ | -------------------------------------------- |
| `0` | 명령이 성공했다. |
| `1` | 파싱, 검증 또는 마이그레이션에 실패했다. |
| `2` | 명령 구문이나 인자가 잘못됐다. |

## 생성된 구조 이해

마이그레이션 명령은 Config v1 설정을 다음 Config v2 섹션으로 옮긴다.

| Config v1 설정 | Config v2 위치 |
| ---------------------------------------------------------- | ------------------------------------------------------------------ |
| Discovery selectors                                        | `extensions.obi.capture.policy` and `extensions.obi.capture.rules` |
| Application protocols                                      | `extensions.obi.capture.instrumentation`                           |
| Runtime instrumentation                                    | `extensions.obi.capture.runtimes`                                  |
| 네트워크 캡처와 통계 | `extensions.obi.capture.network` |
| eBPF와 배치 제어 | `extensions.obi.capture.engine` |
| Kubernetes 및 서비스 이름 보강 | `extensions.obi.enrich` |
| 트레이스-로그 상관관계 | `extensions.obi.correlation` |
| 프로세스 로깅, 프로파일링, 종료, 내부 메트릭 | `extensions.obi.daemon` |
| 트레이스 샘플링과 내보내기 | 최상위 `tracer_provider` |
| Metric features                                            | `extensions.obi.capture.metrics.features`                          |
| Metric export                                              | Top-level `meter_provider`                                         |
| Resource attributes                                        | Top-level `resource`                                               |

Config v1 동작을 유지하는 데 필요하면 생성된 파일에 기본값이 명시적으로 들어간다. 카나리 배포에서 구성을 테스트하기 전까지 이 값들은 바꾸지 않는다.

## 동작 변화 검토

### 캡처 기본값과 규칙 순서

선택 필드가 없는 Config v1 파일은 애플리케이션 캡처를 비활성화한다. 반면 Config v2 파일은 기본적으로 워크로드를 포함한다. 원본 파일이 워크로드를 선택하지 않으면, 마이그레이션 명령은 Config v1 동작을 유지하려고 `default_action`을 `exclude`로 설정한다.

마이그레이션 명령은 내장 제외 항목도 기록하며, Config v1 include 셀렉터의 순서를 뒤집을 수 있다. 생성된 순서는 Config v2 규칙 모델에서 Config v1의 우선순위를 유지한다. 겹치는 규칙과 한 규칙에만 일치하는 워크로드를 테스트하기 전에는 규칙 순서를 바꾸지 않는다.

`rules: []`를 명시적으로 설정하면 OBI는 내장 제외 항목을 제거한다.

### 필터

Config v1은 애플리케이션 텔레메트리, 네트워크 텔레메트리, TCP 통계에 필터를 각각 하나씩 제공한다. 마이그레이션 명령은 생성된 구성이 원래 동작을 유지하도록 각 Config v1 필터를 대응하는 모든 Config v2 필드에 복사한다.

이 기준선을 확보한 뒤에는 Config v2에서 프로토콜과 시그널별로 애플리케이션 필터를 따로 조정할 수 있다. 예를 들어 HTTP 트레이스 필터가 HTTP 메트릭 필터나 SQL 필터와 더는 같을 필요가 없다. 이런 변경은 카나리 배포에 적용하고, 롤아웃하기 전에 텔레메트리 양과 카디널리티를 비교한다.

네트워크 플로우 필터와 TCP 통계 필터는 여전히 트레이스와 메트릭이 공유한다. 각 그룹 안의 두 맵은 동일하게 유지한다. 서로 다르면 검증에서 오류를 보고한다.

### 메트릭 패밀리와 프로토콜 지원 범위

v0.15.2에서 마이그레이션은 런타임 메트릭, 스팬 메트릭, 서비스 그래프, 네트워크 변형을 포함한 전역 메트릭 기능 이름을 `capture.metrics.features`에 유지한다. 명시적으로 지정한 빈 목록은 빈 상태로 남는다. 프로토콜 스위치와 네트워크 스위치도 캡처 동작을 유지한다.

Config v1 익스포터의 `instrumentations` 목록은 애플리케이션 메트릭은 제한하지만 스팬 메트릭과 서비스 그래프는 제한하지 않는다. Config v2의 프로토콜 `enabled.metrics` 스위치는 세 패밀리 모두에 적용된다. 마이그레이션이 이들의 개별 지원 범위를 유지할 수 없으면 익스포터의 `instrumentations` 필드를 보고한다. `--allow-partial`을 사용해 생성된 구성을 살펴보고, 배포하기 전에 원하는 프로토콜 지원 범위를 선택한다.

### HTTP 라우트

Config v1의 전역 라우트 설정은 수신 트래픽과 송신 트래픽에 모두 적용된다. 마이그레이션 명령은 이를 `capture.instrumentation.http.routes` 아래의 두 방향에 복사한다.

서비스별 라우트 패턴은 `rules[].refine.http.routes`로 옮겨진다. 각 방향에서 명시적인 서비스별 목록은 전역 목록을 대체하며, 빈 목록은 전역 목록을 비운다. 전역 패턴과 서비스별 패턴의 조합이 Config v1의 상속 동작을 유지할 수 없으면 마이그레이션에 실패한다.

### 워크로드 세부 설정

Config v1 셀렉터에는 내보내기와 라우트 세부 설정을 넣을 수 있다. Config v2에서 include 규칙은 앞서 일치한 규칙에서 생략된 세부 설정을 상속하지 않는다. 이 차이가 동작을 바꾸는 경우, `exports`나 `routes` 필드를 명시한 셀렉터와 생략한 셀렉터가 섞인 목록은 마이그레이션에 실패한다.

이런 셀렉터를 마이그레이션하려면 해당하는 모든 셀렉터에 각 세부 설정을 명시한다. 조건부 상속에 의존하는 셀렉터는 각 Config v2 규칙이 자체적으로 완결되도록 재구성한 뒤, 겹치는 규칙을 테스트한다.

<a id="configure-exporters"></a>

## 익스포터 구성

Config v2는 텔레메트리 파이프라인을 최상위 OpenTelemetry 섹션에 정의한다. 마이그레이션 명령은 OTLP/gRPC 익스포터를 생성할 수 있다. 의미를 바꾸지 않고는 엔드포인트나 프로토콜을 결정할 수 없으면 마이그레이션에 실패한다.

OTLP/gRPC 트레이스 익스포터에는 다음 구성을 사용한다.

```yaml
tracer_provider:
  processors:
    - batch:
        exporter:
          otlp_grpc:
            endpoint: http://collector:4317
            tls:
              insecure: true
```

OTLP/gRPC 메트릭 익스포터에는 다음 구성을 사용한다.

```yaml
meter_provider:
  readers:
    - periodic:
        exporter:
          otlp_grpc:
            endpoint: http://collector:4317
            tls:
              insecure: true
        interval: 60000
```

Config v1 파일이 OTLP over HTTP를 사용하면 다른 설정부터 마이그레이션한다. 그런 다음 HTTP 익스포터를 수동으로 추가한다.

```yaml
tracer_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: http://collector:4318/v1/traces
            encoding: protobuf

meter_provider:
  readers:
    - periodic:
        exporter:
          otlp_http:
            endpoint: http://collector:4318/v1/metrics
            encoding: protobuf
```

OTLP/HTTP 트레이스에는 `encoding`을 `json`으로 설정할 수도 있다. 메트릭은 protobuf만 지원한다. Config v2는 메트릭 익스포터의 `encoding: json`을 거부한다. Config v1은 메트릭에 `http/json`을 받아들이지만 protobuf를 전송하고 경고를 기록한다. Config v2는 선언적 익스포터 헤더도 지원한다. 익스포터 인증 환경 변수는 계속 런타임 입력이다. 마이그레이션 명령은 그 값을 생성 파일에 복사하지 않는다.

## 수동 변경이 필요한 설정 처리

마이그레이션 명령이 설정을 유지할 수 없으면 실패하며, 오류 메시지에 해당 Config v1 필드를 표시한다. 명령을 다시 실행하기 전에 지원하지 않는 동작을 대체하거나 폐기한다. 다음 설정은 흔히 수동 변경이 필요하다.

| Config v1 설정 | 조치 |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `service_name`, `service_namespace` | 독립 실행형 OBI는 `service.name`이나 `service.namespace`를 최상위 `resource` 속성으로 설정한다. OBI 컬렉터 리시버는 컬렉터 리소스 프로세서를 사용한다. |
| `prometheus_export.path` | 선택한 컬렉터 또는 Prometheus 익스포터가 지원하는 경로를 사용한다. Config v2에는 이에 해당하는 이식 가능한 필드가 없다. |
| 사용자 정의 또는 빈 `discovery.excluded_linux_system_paths` | 경로 기반 제외를 `capture.rules`의 워크로드 제외로 바꾼다. 대응하는 워크로드 제외가 필요 없으면 설정을 제거한다. |
| `health_check.*` | 배포 헬스 체크나 컬렉터 헬스 체크 기능을 사용한다. |
| `jvm_runtime_metrics.sampling_interval` | 사용자 정의 간격을 제거하고 Config v2의 JVM 샘플링 동작을 테스트한다. |
| `attributes.instance_id.dns` | `service.instance.id`를 최상위 리소스 속성으로 설정하거나 인스턴스 식별 정보 보강을 컬렉터 프로세서로 옮긴다. |
| `ebpf.stats_wakeup_data_bytes` | 사용자 정의 웨이크업 임곗값을 제거하고 Config v2 기본값으로 성능을 테스트한다. |
| 셀렉터의 `name`, `namespace`, 셀렉터별 메트릭, 셀렉터별 샘플러 | 지원하는 match 필드와 `refine` 필드로 셀렉터를 다시 설계한다. 세부 설정이 다르면 명시적인 규칙으로 분리한다. |
| 셀렉터 `exports.logs` | 셀렉터별 로그 내보내기 세부 설정을 제거한다. 캡처 규칙으로 로그 상관관계 대상 워크로드를 선택한다. |
| `ebpf.log_enricher.services` | 별도의 로그 어노테이션 셀렉터를 대상 워크로드를 선택하는 캡처 규칙으로 바꾼다. |
| `sensitive_query_params` | 마이그레이션 전에 개인정보 보호 정책을 다시 설계한다. Config v2에는 대응하는 필드가 없다. |
| Debug 익스포터 또는 지원하지 않는 샘플러 | 지원하는 OTLP 익스포터나 샘플러를 구성한다. |
| 서로 다른 활성 OTLP 및 Prometheus 계측 목록 | 마이그레이션 전에 프로토콜 메트릭 활성화를 일치시킨다. |

명령은 지원하지 않는 히스토그램, 익스포터, Prometheus 설정을 하나씩 보고한다. 보고된 필드를 모두 검토하고 해결한 뒤 마이그레이션을 다시 실행한다. 직접 대응하는 필드가 없으면 지원하는 Config v2 또는 컬렉터 동작을 선택하고 카나리 배포에서 변경 사항을 확인한다.

명령은 알 수 없는 Config v1 필드, 이미 Config v2를 사용하는 파일, YAML 문서가 여러 개인 파일도 거부한다.

예를 들어 의도적으로 지정한 독립 실행형 서비스 식별 정보는 리소스 속성에 매핑한다.

```yaml
resource:
  attributes:
    - name: service.name
      value: checkout
    - name: service.namespace
      value: shop
```

이 조각은 독립 실행형 구성의 루트에만 추가한다. OBI 컬렉터 리시버에는 대신 컬렉터 리소스 프로세서를 사용한다.

<a id="migrate-environment-overrides"></a>

## 환경 변수 재정의 마이그레이션

마이그레이션 명령은 원본 파일을 읽지만 OBI 런타임 환경 변수 재정의는 적용하지 않는다. OBI는 Config v1 환경 변수 이름을 Config v2 필드에 자동으로 매핑하지도 않는다.

예를 들어 배포에서 `OTEL_EBPF_BPF_WAKEUP_LEN=999`를 설정한다면, 대응하는 Config v2 필드에 명시적인 치환 표현식을 추가한다.

```yaml
extensions:
  obi:
    version: '2.0'
    capture:
      engine:
        batching:
          wakeup_len: ${OTEL_EBPF_BPF_WAKEUP_LEN:-500}
```

구성 파일에서는 `${VAR}`, `${env:VAR}`와 각각의 `:-fallback` 형식을 사용할 수 있다. 대응하는 `$()` 형식도 사용할 수 있다. 표현식을 리터럴 텍스트로 남기려면 앞에 `$`를 하나 더 붙인다.

커맨드라인 재정의와 배포 수준 재정의도 같은 방식으로 검토한다. 각 값을 대응하는 Config v2 필드나 컬렉터 파이프라인 설정으로 옮긴다.

<a id="migrate-a-collector-receiver"></a>

## 컬렉터 리시버 마이그레이션

마이그레이션 명령에는 전체 컬렉터 구성이 아니라 OBI 리시버 컴포넌트 본문을 전달한다.

```sh
obi config migrate --mode=receiver ./obi-receiver-v1.yaml \
  > ./obi-receiver-v2.yaml \
  2> ./migration-report.txt

obi config validate --mode=receiver ./obi-receiver-v2.yaml
```

명령은 Config v2 리시버 컴포넌트 본문을 생성한다. 이 형식에서는 캡처 필드가 `capture` 계층 없이 `version` 옆에 놓인다.

```yaml
version: '2.0'
policy:
  default_action: exclude
rules:
  - action: include
    match:
      process:
        open_ports: '8080'
```

검증에 성공하면 컴포넌트 본문을 컬렉터 구성의 `receivers.obi` 아래에 복사한다.

리시버 마이그레이션은 독립 실행형 익스포터, 보강, 상관관계, 데몬, 내부 텔레메트리 필드를 받지 않는다. 같은 동작은 컬렉터 익스포터, 프로세서, 익스텐션, 서비스 텔레메트리로 구성한다. 전체 파이프라인 예시는 [OBI를 컬렉터 리시버로 실행하기](/docs/zero-code/obi/configure/collector-receiver/)를 참고한다.

## 마이그레이션 검증과 테스트

`obi config validate`는 YAML 구조를 확인하고, 지정한 Config v2 필드를 OBI가 지원하는지 검사한다. 이 명령은 OBI를 시작하거나, 익스포터에 접속하거나, eBPF 프로그램을 연결하거나, 커널 기능을 확인하지 않는다.

검증에 성공하면 Config v2를 인스턴스 하나에 배포하고 Config v1 배포와 비교한다.

- 같은 워크로드가 포함되고 제외되는지 확인한다.
- 트레이스, 메트릭, 라우트, 속성, 샘플링 동작을 확인한다.
- 익스포터 연결과 인증을 확인한다.
- 텔레메트리 양과 카디널리티를 비교한다.
- OBI 로그와 내부 메트릭에서 오류나 백프레셔를 확인한다.
- 겹치는 선택 규칙에 일치하는 워크로드를 실행해 본다.

카나리 테스트 동안에는 Config v1 파일과 이전 OBI 바이너리 또는 이미지를 계속 사용할 수 있게 둔다. 동작이 다르면 구성과 OBI 버전을 롤백한다. 불일치를 해결한 뒤에 롤아웃을 이어간다.
