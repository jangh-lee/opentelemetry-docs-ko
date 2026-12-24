---
title: 선언적 구성
---

선언적 구성은 `application.yaml` 안에서 [OpenTelemetry 선언적 구성 스키마](/docs/languages/sdk-configuration/declarative-configuration/)를 사용한다.

이 방식은 다음과 같은 경우에 유용하다.

- 설정할 구성 옵션이 많은 경우
- `application.properties`나 `application.yaml`로 제공되지 않는 구성 옵션을
  사용하려는 경우
- [Java 에이전트](/docs/zero-code/java/agent/declarative-configuration/)와 같은
  구성 형식을 사용하려는 경우

:::caution
선언적 구성은 실험적 기능이다.
:::

선언적 구성이 Spring Boot 스타터에 어떻게 적용되는지에 대한 배경은 블로그 글 [The Voyage of a Small Environment Variable](/blog/2026/spring-boot-declarative-config/)을 참고한다.

## 지원 버전

선언적 구성은 **OpenTelemetry Spring Boot 스타터 2.26.0 버전 이상**에서 지원한다.

## 의존성 관리

[시작하기](/docs/zero-code/java/spring-boot-starter/getting-started/#dependency-management) 페이지의 설명대로 `dependencyManagement`에 `opentelemetry-instrumentation-bom`을 import해야 한다.

:::note[중요]
Spring Boot 3.5 이상에서는 `opentelemetry-instrumentation-bom` import가 **필수**다. Spring Boot 3.5+는 자체 OpenTelemetry 의존성 관리를 제공하는데, 이 관리 설정은 `opentelemetry-api`를 `io.opentelemetry.common.ComponentLoader`가 없는 버전으로 고정한다. 스타터의 선언적 구성에는 이 클래스가 필요하다. BOM이 없으면 애플리케이션이 `NoClassDefFoundError: io/opentelemetry/common/ComponentLoader`로 시작에 실패한다.

Maven을 사용할 때는 OpenTelemetry BOM의 버전이 우선하도록 Spring Boot parent / `spring-boot-dependencies` BOM보다 **앞에** OpenTelemetry BOM을 import해야 한다.
:::

<a id="getting-started"></a>

## 시작하기

선언적 구성에 옵트인하려면 `application.yaml`에 `otel.file_format: "1.0"`(또는 현재 버전이나 원하는 버전)을 추가한다.

```yaml
otel:
  file_format: '1.0'

  resource:
    detection/development:
      detectors:
        - service:
    attributes:
      - name: service.name
        value: my-spring-app

  propagator:
    composite:
      - tracecontext:
      - baggage:

  tracer_provider:
    processors:
      - batch:
          exporter:
            otlp_http:
              endpoint: ${OTEL_EXPORTER_OTLP_TRACES_ENDPOINT:http://localhost:4318/v1/traces}

  meter_provider:
    readers:
      - periodic:
          exporter:
            otlp_http:
              endpoint: ${OTEL_EXPORTER_OTLP_METRICS_ENDPOINT:http://localhost:4318/v1/metrics}

  logger_provider:
    processors:
      - batch:
          exporter:
            otlp_http:
              endpoint: ${OTEL_EXPORTER_OTLP_LOGS_ENDPOINT:http://localhost:4318/v1/logs}
```

`${VAR:default}`는 콜론 하나를 사용하는 Spring 문법이며, 에이전트의 독립 YAML 파일에서 쓰는 `${VAR:-default}` 문법이 아니라는 점에 유의한다.

## 기존 구성 변환

[OpenTelemetry 웹사이트에서 구성 변환기 열기](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)

## 구성 옵션 매핑

다음 규칙은 `application.properties` / `application.yaml` 구성 옵션이 선언적 구성의 어느 항목에 대응하는지 설명한다.

### 계측 활성화/비활성화

선언적 구성에서는 계측을 활성화하거나 비활성화할 때 개별 속성 대신 중앙 집중식 목록을 사용한다. 계측 이름에는 `-`(kebab-case)가 아니라 `_`(snake_case)를 사용한다.

| 속성 | 선언적 구성 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| `otel.instrumentation.jdbc.enabled=true`              | `otel.distribution.spring_starter.instrumentation.enabled: [jdbc]`              |
| `otel.instrumentation.logback-appender.enabled=false` | `otel.distribution.spring_starter.instrumentation.disabled: [logback_appender]` |
| `otel.instrumentation.common.default-enabled=false`   | `otel.distribution.spring_starter.instrumentation.default_enabled: false`       |

예:

```yaml
otel:
  distribution:
    spring_starter:
      instrumentation:
        default_enabled: false
        enabled:
          - jdbc
          - spring_web
        disabled:
          - logback_appender
```

<a id="instrumentation-configuration"></a>

### 계측 구성

`otel.instrumentation.*` 아래의 구성 옵션(활성화/비활성화 제외)은 `otel.instrumentation/development.java.*`에 대응한다.

1. `otel.instrumentation.` 접두사를 제거한다
2. 세그먼트별로 `-`를 `_`로 바꾼다
3. `otel.instrumentation/development.java.` 아래에 둔다
4. 키의 `/development` 접미사는 실험적 기능을 나타낸다(역방향 매핑은
   [`ConfigPropertiesBackedDeclarativeConfigProperties`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/declarative-config-bridge/src/main/java/io/opentelemetry/instrumentation/config/bridge/ConfigPropertiesBackedDeclarativeConfigProperties.java)의
   `translateName` 메서드를 참고한다)

예를 들면 다음과 같다.

| 속성 | 선언적 구성 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `otel.instrumentation.logback-appender.experimental-log-attributes` | `otel.instrumentation/development.java.logback_appender.experimental_log_attributes/development` |

일부 옵션에는 기본 알고리즘을 따르지 않는 특수한 매핑이 있다.

| 속성 | 선언적 구성 |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `otel.instrumentation.common.db.query-sanitization.enabled`                     | `otel.instrumentation/development.java.common.db.query_sanitization.enabled`                       |
| `otel.instrumentation.common.db-statement-sanitizer.enabled` (deprecated)       | `otel.instrumentation/development.java.common.db_statement_sanitizer.enabled`                      |
| `otel.instrumentation.common.db.experimental.sqlcommenter.enabled`              | `otel.instrumentation/development.java.common.db.sqlcommenter/development.enabled`                 |
| `otel.instrumentation.http.client.capture-request-headers`                      | `otel.instrumentation/development.general.http.client.request_captured_headers`                    |
| `otel.instrumentation.http.client.capture-response-headers`                     | `otel.instrumentation/development.general.http.client.response_captured_headers`                   |
| `otel.instrumentation.http.server.capture-request-headers`                      | `otel.instrumentation/development.general.http.server.request_captured_headers`                    |
| `otel.instrumentation.http.server.capture-response-headers`                     | `otel.instrumentation/development.general.http.server.response_captured_headers`                   |
| `otel.instrumentation.http.client.emit-experimental-telemetry`                  | `otel.instrumentation/development.java.common.http.client.emit_experimental_telemetry/development` |
| `otel.instrumentation.http.server.emit-experimental-telemetry`                  | `otel.instrumentation/development.java.common.http.server.emit_experimental_telemetry/development` |
| `otel.instrumentation.http.known-methods`                                       | `otel.instrumentation/development.java.common.http.known_methods`                                  |
| `otel.instrumentation.messaging.experimental.receive-telemetry.enabled`         | `otel.instrumentation/development.java.common.messaging.receive_telemetry/development.enabled`     |
| `otel.instrumentation.messaging.experimental.capture-headers`                   | `otel.instrumentation/development.java.common.messaging.capture_headers/development`               |
| `otel.instrumentation.genai.capture-message-content`                            | `otel.instrumentation/development.java.common.gen_ai.capture_message_content`                      |
| `otel.instrumentation.sanitization.url.experimental.sensitive-query-parameters` | `otel.instrumentation/development.general.sanitization.url.sensitive_query_parameters/development` |
| `otel.semconv-stability.opt-in`                                                 | `otel.instrumentation/development.general.semconv_stability.opt_in`                                |
| `otel.semconv.exception.signal.preview`                                         | `otel.instrumentation/development.general.semconv_exception.signal.preview`                        |
| `otel.instrumentation.experimental.span-suppression-strategy`                   | `otel.instrumentation/development.java.common.span_suppression_strategy/development`               |
| `otel.instrumentation.opentelemetry-annotations.exclude-methods`                | `otel.instrumentation/development.java.opentelemetry_extension_annotations.exclude_methods`        |
| `otel.experimental.javascript-snippet`                                          | `otel.instrumentation/development.java.servlet.javascript_snippet/development`                     |
| `otel.jmx.enabled`                                                              | `otel.instrumentation/development.java.jmx.enabled`                                                |
| `otel.jmx.config`                                                               | `otel.instrumentation/development.java.jmx.config`                                                 |
| `otel.jmx.discovery.delay`                                                      | `otel.instrumentation/development.java.jmx.discovery.delay`                                        |
| `otel.jmx.target.system`                                                        | `otel.instrumentation/development.java.jmx.target.system`                                          |

`instrumentation/development` 섹션에는 최상위 그룹이 두 개 있다.

- `general.*`: 언어 공통 구성(HTTP 헤더, 시맨틱 컨벤션 안정성)
- `java.*`: Java 전용 계측 구성

### SDK 비활성화

| 속성 | 선언적 구성 |
| ------------------------ | ------------------------- |
| `otel.sdk.disabled=true` | `otel.disabled: true`     |

### SDK 구성

SDK 수준의 구성(익스포터, 전파자, 리소스)은 [시작하기](#getting-started) 예시처럼 `otel:` 바로 아래에서 표준 [선언적 구성 스키마](/docs/languages/sdk-configuration/declarative-configuration/)를 따른다.

## 에이전트 선언적 구성과의 차이

| 항목 | 에이전트 | Spring Boot 스타터 |
| --------------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| Config location | Separate file (`-Dotel.config.file=...`)                 | Inside `application.yaml`                                     |
| 변수 문법 | `${VAR:-default}` (이중 콜론) | `${VAR:default}` (단일 콜론, Spring) |
| 프로파일 | 지원하지 않음 | Spring 프로파일이 정상 동작 |
| Enable/disable  | `distribution.javaagent.instrumentation.*`               | `distribution.spring_starter.instrumentation.*`               |
| Default-enabled | `distribution.javaagent.instrumentation.default_enabled` | `distribution.spring_starter.instrumentation.default_enabled` |

<a id="environment-variable-overrides"></a>

## 환경 변수 재정의

Spring의 relaxed binding을 사용하면 환경 변수로 선언적 구성 YAML의 어느 부분이든 재정의할 수 있다.

```shell
# instrumentation/development 아래의 스칼라 값을 재정의한다
OTEL_INSTRUMENTATION/DEVELOPMENT_JAVA_FOO_STRING_KEY=new_value

# 인덱스가 있는 목록 요소를 재정의한다(예: 익스포터 엔드포인트)
OTEL_TRACER_PROVIDER_PROCESSORS_0_BATCH_EXPORTER_OTLP_HTTP_ENDPOINT=http://custom:4318/v1/traces
```

규칙: 대문자로 쓰고, `.`은 `_`로 바꾸며, `/`는 그대로 두고(예: `INSTRUMENTATION/DEVELOPMENT`), 목록 인덱스에는 `_0_`, `_1_`을 사용한다.

이는 표준 Spring 기능이므로 `application.yaml`의 모든 키에 적용된다.

## 기간 형식

선언적 구성은 **밀리초 단위의 지속 시간만 지원한다**(예: 5초는 `5000`). `5s` 같은 지속 시간 문자열을 사용하면 오류가 발생한다.

## 프로그래밍 방식 구성

선언적 구성에서는 `AutoConfigurationCustomizerProvider`([프로그래밍 방식 구성](/docs/zero-code/java/spring-boot-starter/programmatic-configuration/) 참고)를 `DeclarativeConfigurationCustomizerProvider`가 대체한다. 스팬 익스포터 같은 컴포넌트는 `ComponentProvider` API를 사용한다. 자세한 내용과 예시는 [에이전트 익스텐션 API 절](/docs/zero-code/java/agent/declarative-configuration/)을 참고한다. 같은 API가 Spring Boot 스타터에도 적용된다.
