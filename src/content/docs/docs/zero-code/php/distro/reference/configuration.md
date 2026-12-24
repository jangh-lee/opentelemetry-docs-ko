---
title: 구성
description: OpenTelemetry PHP Distro의 구성 옵션.
---

OpenTelemetry PHP Distro는 표준 OpenTelemetry SDK 구성과 배포판 전용 옵션을 지원한다.

## 구성 방법

PHP 프로세스에서 사용할 수 있는 환경 변수로 구성한다.

- OpenTelemetry 표준 옵션은 `OTEL_*`
- 배포판 전용 옵션은 `OTEL_PHP_*`

예:

```sh
export OTEL_EXPORTER_OTLP_ENDPOINT="https://your-endpoint:443/"
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Bearer <token>"
export OTEL_PHP_LOG_LEVEL_STDERR="INFO"
```

## OpenTelemetry 옵션

배포판은 표준 OpenTelemetry PHP SDK 옵션을 지원한다.

| 옵션 | 기본값 | 허용 값 | 설명 |
| --------------------------------------- | ----------------------- | -------------------------------- | ------------------------------------------ |
| `OTEL_EXPORTER_OTLP_ENDPOINT`           | `http://localhost:4318` | URL                              | OTLP endpoint URL                          |
| `OTEL_EXPORTER_OTLP_HEADERS` | (empty) | `key=value,key2=value2` | OTLP 요청 헤더 |
| `OTEL_EXPORTER_OTLP_INSECURE` | `false` | `true` or `false` | TLS 검증 비활성화(테스트 전용) |
| `OTEL_EXPORTER_OTLP_CERTIFICATE` | (empty) | Filesystem path (PEM) | OTLP TLS용 CA 인증서 경로 |
| `OTEL_EXPORTER_OTLP_CLIENT_CERTIFICATE` | (empty) | Filesystem path (PEM) | OTLP mTLS용 클라이언트 인증서 |
| `OTEL_EXPORTER_OTLP_CLIENT_KEY` | (empty) | Filesystem path (PEM) | OTLP mTLS용 클라이언트 키 |
| `OTEL_EXPORTER_OTLP_CLIENT_KEYPASS` | (empty) | String | 암호화된 OTLP 클라이언트 키의 암호 |
| `OTEL_SERVICE_NAME` | `unknown_service` | String | `service.name` 리소스 속성의 값 |
| `OTEL_RESOURCE_ATTRIBUTES`              | (empty)                 | `key=value,key2=value2`          | Resource attributes                        |
| `OTEL_TRACES_SAMPLER`                   | `parentbased_always_on` | Sampler name                     | Trace sampler                              |
| `OTEL_TRACES_SAMPLER_ARG`               | (empty)                 | String/number                    | Sampler argument                           |
| `OTEL_LOG_LEVEL` | `info` | `error`, `warn`, `info`, `debug` | SDK 내부 로그 레벨 |

## 배포판 전용 옵션(`OTEL_PHP_*`)

모든 `OTEL_PHP_*` 옵션은 환경 변수나 `php.ini`에서 설정할 수 있다.

`php.ini`에서는 `opentelemetry_distro.` 접두사와 소문자 옵션 이름을 사용한다.

예:

```sh
export OTEL_PHP_ENABLED=true
```

```ini
opentelemetry_distro.enabled=true
```

### 일반 구성

| 옵션 | 기본값 | 허용 값 | 설명 |
| ---------------------------------------------------- | ------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_ENABLED` | `true` | `true` or `false` | 자동 부트스트랩을 활성화한다 |
| `OTEL_PHP_OPENTELEMETRY_EXTENSION_EMULATION_ENABLED` | `true` | `true` or `false` | 에뮬레이션한 `opentelemetry` 익스텐션 등록을 활성화해, `opentelemetry.so` 없이도 자동 계측이 동작하게 한다 |
| `OTEL_PHP_NATIVE_OTLP_SERIALIZER_ENABLED` | `true` | `true` or `false` | 네이티브 OTLP protobuf 직렬화기를 활성화한다 |

### 비동기 데이터 전송

| 옵션 | 기본값 | 허용 값 | 설명 |
| ------------------------------------------- | ------- | ------------------------------------- | ---------------------------------------- |
| `OTEL_PHP_ASYNC_TRANSPORT` | `true` | `true` or `false` | 텔레메트리의 백그라운드 전송을 활성화한다 |
| `OTEL_PHP_ASYNC_TRANSPORT_SHUTDOWN_TIMEOUT` | `30s` | Duration (`ms`, `s`, `m`) | 종료 시 플러시 타임아웃 |
| `OTEL_PHP_MAX_SEND_QUEUE_SIZE` | `2MB` | Integer with optional `B`, `MB`, `GB` | 워커당 최대 비동기 버퍼 크기 |

### 로깅

| 옵션 | 기본값 | 허용 값 | 설명 |
| --------------------------- | ------- | --------------------------------------------------------------- | ---------------------- |
| `OTEL_PHP_LOG_FILE` | (empty) | Filesystem path | 로그 출력 파일 경로 |
| `OTEL_PHP_LOG_LEVEL_FILE` | `OFF` | `OFF`, `CRITICAL`, `ERROR`, `WARNING`, `INFO`, `DEBUG`, `TRACE` | 파일 싱크 로그 레벨 |
| `OTEL_PHP_LOG_LEVEL_STDERR` | `OFF` | `OFF`, `CRITICAL`, `ERROR`, `WARNING`, `INFO`, `DEBUG`, `TRACE` | stderr 싱크 로그 레벨 |
| `OTEL_PHP_LOG_LEVEL_SYSLOG` | `OFF` | `OFF`, `CRITICAL`, `ERROR`, `WARNING`, `INFO`, `DEBUG`, `TRACE` | syslog 싱크 로그 레벨 |
| `OTEL_PHP_LOG_FEATURES` | (empty) | `FEATURE=LEVEL,...` | 기능별 로그 레벨 |

### 트랜잭션 스팬

| 옵션 | 기본값 | 허용 값 | 설명 |
| --------------------------------------- | ------- | ------------------------- | --------------------------- |
| `OTEL_PHP_TRANSACTION_SPAN_ENABLED` | `true` | `true` or `false` | 웹 SAPI의 자동 루트 스팬 |
| `OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI` | `true` | `true` or `false` | CLI의 자동 루트 스팬 |
| `OTEL_PHP_TRANSACTION_URL_GROUPS` | (empty) | Comma-separated wildcards | URL 그룹화 패턴 |

### 어트리뷰트 기반 계측

| 옵션 | 기본값 | 허용 값 | 설명 |
| ----------------------------- | ------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_ATTR_HOOKS_ENABLED` | `false` | `true` or `false` | `#[WithSpan]` / `#[SpanAttribute]` 어트리뷰트 기반 스팬 생성을 활성화한다. [어트리뷰트 기반 계측](/docs/zero-code/php/distro/reference/attribute-instrumentation/)을 참고한다. |

### 스코프 의존성 브리지

| 옵션 | 기본값 | 허용 값 | 설명 |
| ------------------------------------- | ------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_SCOPED_DEPS_BRIDGE_ENABLED` | `false` | `true` or `false` | 애플리케이션 자체의 OpenTelemetry 사용이 배포판의 런타임(tracer provider, context)을 공유해, 그 스팬이 배포판의 트레이스에 합류하게 한다. [아래 설명](#scoped-dependencies-bridge-interop)을 참고한다. |

### 추론 스팬

| 옵션 | 기본값 | 허용 값 | 설명 |
| -------------------------------------------- | ------- | ------------------------- | ------------------------------------- |
| `OTEL_PHP_INFERRED_SPANS_ENABLED` | `false` | `true` or `false` | 추론 스팬을 활성화한다 |
| `OTEL_PHP_INFERRED_SPANS_REDUCTION_ENABLED` | `true` | `true` or `false` | 연속으로 중복된 프레임을 줄인다 |
| `OTEL_PHP_INFERRED_SPANS_STACKTRACE_ENABLED` | `true` | `true` or `false` | 추론 스팬에 스택 트레이스를 첨부한다 |
| `OTEL_PHP_INFERRED_SPANS_SAMPLING_INTERVAL` | `50ms` | Duration (`ms`, `s`, `m`) | 스택 트레이스 샘플링 간격 |
| `OTEL_PHP_INFERRED_SPANS_MIN_DURATION` | `0` | Duration (`ms`, `s`, `m`) | 추론 스팬의 최소 지속 시간 |

### 중앙 구성(OpAMP)

| 옵션 | 기본값 | 허용 값 | 설명 |
| ----------------------------------- | ------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_OPAMP_ENDPOINT` | (empty) | HTTP/HTTPS URL ending with `/v1/opamp` | OpAMP 엔드포인트 |
| `OTEL_PHP_OPAMP_HEADERS` | (empty) | `key=value,key2=value2` | OpAMP 요청 헤더 |
| `OTEL_PHP_OPAMP_HEARTBEAT_INTERVAL` | `30s` | Duration (`ms`, `s`, `m`) | OpAMP 서버로 보내는 하트비트 메시지의 간격. |
| `OTEL_PHP_OPAMP_POLLING_INTERVAL` | `30s` | Duration (`ms`, `s`, `m`) | 에이전트가 갱신된 구성을 확인하려고 OpAMP 서버를 폴링하는 간격. 하트비트 간격과 독립적이다. |
| `OTEL_PHP_OPAMP_SEND_TIMEOUT` | `10s` | Duration (`ms`, `s`, `m`) | OpAMP 전송 타임아웃 |
| `OTEL_PHP_OPAMP_SEND_MAX_RETRIES`   | `3`     | Integer >= 0                           | Retry count                                                                                                                |
| `OTEL_PHP_OPAMP_SEND_RETRY_DELAY`   | `10s`   | Duration (`ms`, `s`, `m`)              | Retry delay                                                                                                                |
| `OTEL_PHP_OPAMP_INSECURE` | `false` | `true` or `false` | TLS 검증 비활성화(테스트 전용) |
| `OTEL_PHP_OPAMP_CERTIFICATE` | (empty) | Filesystem path (PEM) | OpAMP TLS용 CA 인증서 경로 |
| `OTEL_PHP_OPAMP_CLIENT_CERTIFICATE` | (empty) | Filesystem path (PEM) | OpAMP mTLS용 클라이언트 인증서 경로 |
| `OTEL_PHP_OPAMP_CLIENT_KEY` | (empty) | Filesystem path (PEM) | OpAMP mTLS용 클라이언트 키 경로 |
| `OTEL_PHP_OPAMP_CLIENT_KEYPASS` | (empty) | String | 암호화된 클라이언트 키의 암호 |

### 지원 편의성

| 옵션 | 기본값 | 허용 값 | 설명 |
| ------------------------------ | ------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_SCOPED_DEPS_ENABLED` | `true` | `true` or `false` | 배포판이 스코프(네임스페이스 접두사 적용) 의존성과 원본 의존성 중 무엇을 사용할지 제어한다. [아래 설명](#scoped-dependencies-bridge-interop)을 참고한다. |

## 참고 사항

- 백그라운드 전송은 OTLP HTTP/protobuf 모드에서 동작한다.
- `OTEL_PHP_AUTOLOAD_ENABLED`는 배포판 런타임이 활성화 상태로 강제한다.
- 배포판 패키지에는 여러 의존성(OpenTelemetry SDK, 다양한 자동 계측 패키지, 그
  전이 의존성)이 포함된다. 애플리케이션 자체 의존성과의 네임스페이스 충돌을
  막으려고 배포판은 기본적으로 **스코프**(네임스페이스 접두사 적용) 의존성을
  사용한다. 스코프를 적용하지 않은 의존성으로 되돌리려면
  `OTEL_PHP_SCOPED_DEPS_ENABLED=false`를 설정한다.

<a id="scoped-dependencies-bridge-interop"></a>

### 스코프 의존성 브리지 상호 운용

기본적으로 배포판의 OpenTelemetry 런타임은 **스코프**가 적용되어 있다. 배포판의 클래스는 고유한 네임스페이스 접두사 아래에 있으며, 애플리케이션이 Composer로 설치하는 표준 `OpenTelemetry\*` 클래스와 분리된다. 따라서 애플리케이션 자체의 OpenTelemetry 사용은 별도 런타임에서 동작하며, 그 스팬은 내보내지지 않고 배포판의 트레이스에도 연결되지 않는다.

`OTEL_PHP_SCOPED_DEPS_BRIDGE_ENABLED=true`를 설정하면 둘을 연결한다. 애플리케이션의 Composer 오토로더가 실행되기 전에 배포판이 스코프 없는 `OpenTelemetry\*` API를 자신의 스코프 구현에 매핑하는 클래스 별칭을 등록한다. 그러면 애플리케이션 자체의 OpenTelemetry 사용이 배포판의 tracer provider와 context를 투명하게 사용하므로, 그 스팬이 내보내지고 배포판의 트레이스 안에서 올바른 부모를 가진다.

스코프를 비활성화하면(`OTEL_PHP_SCOPED_DEPS_ENABLED=false`) 이 옵션은 효과가 없다. 스코프가 없으면 배포판이 이미 스코프 없는 `OpenTelemetry\*` 클래스를 사용하므로 브리지 없이도 공유된다.

## 파일 기반 구성(선언적)

환경 변수 대신 `OTEL_CONFIG_FILE` 환경 변수를 설정해 YAML 구성 파일로 SDK를 구성할 수 있다.

```sh
export OTEL_CONFIG_FILE=/path/to/otel-config.yaml
```

`OTEL_CONFIG_FILE`을 설정하면 다음과 같이 동작한다.

- SDK는 개별 `OTEL_*` 환경 변수 대신 YAML 파일에서 모든 구성을 읽는다.
- YAML 파일 안에서 환경 변수 치환(`${MY_VAR:-default}`)을 지원한다.
- 중앙 구성(OpAMP)은 자동으로 비활성화된다. 파일 기반 구성과 원격 구성은 상호
  배타적이다.
- 배포판 전용 옵션(`OTEL_PHP_*`)은 SDK와 독립적인 네이티브 익스텐션 옵션이므로
  계속 동작한다.

<a id="distro-resource-detector"></a>

### 배포판 리소스 감지기

배포판은 `telemetry.distro.name`과 `telemetry.distro.version` 리소스 속성을 추가하는 `distro` 리소스 감지기를 제공한다. 파일 기반 구성에서 활성화하려면 `resource.detection/development.detectors` 섹션에 추가한다.

```yaml
file_format: '1.0-rc.2'

resource:
  attributes:
    - name: service.name
      value: my-service
  detection/development:
    detectors:
      - distro: {}

propagator:
  composite:
    - tracecontext:
    - baggage:

tracer_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: http://localhost:4318/v1/traces

meter_provider:
  readers:
    - periodic:
        exporter:
          otlp_http:
            endpoint: http://localhost:4318/v1/metrics

logger_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: http://localhost:4318/v1/logs
```

전체 YAML 스키마는 [OpenTelemetry Configuration Schema](https://github.com/open-telemetry/opentelemetry-configuration/blob/main/schema-docs.md)를 참고한다.

### 한계

- 파일 기반 구성이 활성화되어 있으면 중앙 구성(OpAMP)을 사용할 수 없다.
- `Registry::registerResourceDetector()`로 등록한 리소스 감지기(예:
  `opentelemetry-php-contrib`의 클라우드 프로바이더 감지기)는 자동으로 활성화되지
  않는다. `ComponentProvider`를 제공하고 YAML의
  `resource.detection/development.detectors` 섹션에 명시적으로 나열해야 한다.
