---
title: Java 에이전트 선언적 구성
sidebar:
  label: 선언적 구성
---

선언적 구성은 환경 변수나 시스템 속성 대신 YAML 파일을 사용한다.

이 방식은 다음과 같은 경우에 유용하다.

- 설정할 구성 옵션이 많다
- 환경 변수나 시스템 속성으로 제공되지 않는 구성 옵션을 사용하려 한다

환경 변수처럼 이 구성 구문은 언어에 구애받지 않으며, OpenTelemetry Java 에이전트를 포함해 선언적 구성을 지원하는 모든 OpenTelemetry Java SDK에서 동작한다.

:::caution
선언적 구성 스키마는 안정 상태다. 아직 실험적인 부분에는 `/development` 접미사가 붙는다. Java 에이전트의 선언적 구성 지원은 아직 실험적이다.
:::

## 지원 버전

선언적 구성은 **OpenTelemetry Java 에이전트 2.26.0 이상 버전**에서 지원한다.

## 시작하기

1. 아래 구성 파일을 `otel-config.yaml`로 저장한다.
2. JVM 시작 인자에 다음을 추가한다:<br>
   `-Dotel.config.file=/path/to/otel-config.yaml`

```yaml
file_format: '1.0'

resource:
  attributes_list: ${OTEL_RESOURCE_ATTRIBUTES}
  detection/development:
    detectors:
      - service: # will add "service.instance.id" and "service.name" from OTEL_SERVICE_NAME

propagator:
  composite:
    - tracecontext:
    - baggage:

tracer_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_TRACES_ENDPOINT:-http://localhost:4318/v1/traces}

meter_provider:
  readers:
    - periodic:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_METRICS_ENDPOINT:-http://localhost:4318/v1/metrics}

logger_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: ${OTEL_EXPORTER_OTLP_LOGS_ENDPOINT:-http://localhost:4318/v1/logs}
```

선언적 구성의 더 일반적인 시작 가이드는 [SDK 선언적 구성](/docs/languages/sdk-configuration/declarative-configuration/) 문서를 참고한다.

이 페이지는 [OpenTelemetry Java 에이전트](https://github.com/open-telemetry/opentelemetry-java-instrumentation) 고유의 내용에 집중한다. Spring Boot starter는 [Spring Boot starter 선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)을 참고한다.

## 기존 구성 변환

[OpenTelemetry 웹사이트에서 구성 변환기 열기](/docs/zero-code/java/agent/declarative-configuration/)

## 구성 옵션 매핑

기존 환경 변수나 시스템 속성 구성을 선언적 구성에 매핑하려면 다음 규칙을 사용한다.

1. 구성 옵션이 `otel.javaagent.`로 시작하면(예: `otel.javaagent.logging`), 환경 변수나 시스템 속성으로만 설정할 수 있는 속성일 가능성이 높다(자세한 내용은 아래의 [환경 변수와 시스템 속성 전용 옵션](#environment-variables-and-system-properties-only-options) 섹션 참고). 그렇지 않으면 `otel.javaagent.` 접두사를 떼고 아래의 `agent` 섹션에 넣는다.
2. 구성 옵션이 `otel.instrumentation.`으로 시작하면(예: `otel.instrumentation.spring-batch.experimental.chunk.new-trace`), `otel.instrumentation.` 접두사를 떼고 아래의 `instrumentation` 섹션에 넣는다.
3. 그 밖의 옵션은 SDK 구성에 속할 가능성이 높다. [마이그레이션 구성](https://github.com/open-telemetry/opentelemetry-configuration/blob/main/examples/otel-sdk-migration-config.yaml)에서 알맞은 섹션을 찾는다. `otel.bsp.schedule.delay` 같은 시스템 속성이 있다면 마이그레이션 구성에서 대응하는 환경 변수 `OTEL_BSP_SCHEDULE_DELAY`를 찾는다.
4. `.`는 들여쓰기 수준을 만드는 데 사용한다.
5. `-`는 `_`로 바꾼다.
6. 적절한 곳에서는 YAML 불리언 타입과 정수 타입을 사용한다(예: `"true"` 대신 `true`, `"5000"` 대신 `5000`).
7. 특별한 매핑이 있는 옵션은 아래에 따로 표시한다.

```yaml
instrumentation/development:
  general:
    http:
      client:
        request_captured_headers: # was otel.instrumentation.http.client.capture-request-headers
          - Content-Type
          - Accept
        response_captured_headers: # was otel.instrumentation.http.client.capture-response-headers
          - Content-Type
          - Content-Encoding
      server:
        request_captured_headers: # was otel.instrumentation.http.server.capture-request-headers
          - Content-Type
          - Accept
        response_captured_headers: # was otel.instrumentation.http.server.capture-response-headers
          - Content-Type
          - Content-Encoding

  java:
    common:
      service_mapping: # was "otel.instrumentation.common.peer-service-mapping"
        - peer: 1.2.3.4
          service_name: FooService
        - peer: 2.3.4.5
          service_name: BarService

    agent:
      # 이전 이름: otel.instrumentation.common.default-enabled
      # instrumentation_mode: none  # was false
      instrumentation_mode: default # was true
    spring_batch:
      experimental:
        chunk:
          new_trace: true
```

에이전트 전용 옵션(`otel.javaagent.`로 시작)은 `distribution` 섹션 아래에 둔다.

```yaml
distribution:
  javaagent:
    instrumentation:
      default_enabled: false # was otel.instrumentation.common.default-enabled
      enabled:
        - tomcat
        - spring_webmvc
      disabled:
        - armeria_grpc
    exclude_classes: # was otel.javaagent.exclude-classes
      - com.example.excluded.Class1
    exclude_class_loaders: # was otel.javaagent.exclude-class-loaders
      - com.example.ExcludedClassLoader
```

<a id="environment-variables-and-system-properties-only-options"></a>

## 환경 변수와 시스템 속성 전용 옵션

다음 구성 옵션은 선언적 구성에서 지원하지만 환경 변수나 시스템 속성으로만 설정할 수 있다.

- `otel.javaagent.configuration-file`(다만 선언적 구성에서는 필요 없을 것이다)
- `otel.javaagent.debug`
- `otel.javaagent.enabled`
- `otel.javaagent.experimental.field-injection.enabled`
- `otel.javaagent.experimental.security-manager-support.enabled`
- `otel.javaagent.extensions`
- `otel.javaagent.logging.application.logs-buffer-max-records`
- `otel.javaagent.logging`

이 옵션은 선언적 구성 파일을 읽기 전인 에이전트 시작 시점에 필요하다.

## 기간 형식

- 선언적 구성은 **밀리초 단위의 기간만 지원한다**(예: 5초는 `5000`).
- `OTEL_BSP_SCHEDULE_DELAY=5s`를 사용하면 오류가 발생한다(환경 변수로는 유효하지만 선언적 구성에서는 유효하지 않다).

예:

```yaml
tracer_provider:
  processors:
    - batch:
        schedule_delay: ${OTEL_BSP_SCHEDULE_DELAY:-5000}
```

## 동작 차이

- 리소스 속성 `telemetry.distro.name`(Java 에이전트가 기본으로 추가)의 값이 `opentelemetry-java-instrumentation`이 아니라 `opentelemetry-javaagent`다(3.0 릴리스에서 다시 맞춘다).

## 아직 지원하지 않는 기능

### 여전히 환경 변수나 시스템 속성이 필요한 기능

환경 변수와 시스템 속성에서 지원하는 일부 기능은 아직 선언적 구성에서 지원하지 않는다.

다음 설정은 여전히 환경 변수나 시스템 속성으로 지정해야 한다.

- `otel.javaagent.experimental.thread-propagation-debugger.enabled`

### 아직 전혀 지원하지 않는 기능

아직 선언적 구성에서 지원하지 않는 Java 에이전트 기능:

- `otel.javaagent.add-thread-details`

아직 선언적 구성에서 지원하지 않는 contrib 기능:

- [AWS X-Ray](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/aws-xray)
- [GCP 인증](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/gcp-auth-extension)
- [Inferred Spans](https://github.com/open-telemetry/opentelemetry-java-contrib/blob/main/inferred-spans)

## 익스텐션 API

익스텐션은 새로운 선언적 구성 API를 사용한다.

- `AutoConfigurationCustomizerProvider`를 사용하는 익스텐션은 새로운 `DeclarativeConfigurationCustomizerProvider` API로 마이그레이션해야 한다. 기존 [AgentTracerProviderConfigurer](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/javaagent-tooling/src/main/java/io/opentelemetry/javaagent/tooling/AgentTracerProviderConfigurer.java)가 새 [SpanLoggingCustomizerProvider](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/javaagent-tooling/src/main/java/io/opentelemetry/javaagent/tooling/SpanLoggingCustomizerProvider.java)에 어떻게 대응하는지 살펴본다.
- 스팬 익스포터 같은 컴포넌트는 이제 `ComponentProvider` API를 사용해야 한다. 예로, 이전 API와 새 API를 모두 지원하는 [배기지 프로세서](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/baggage-processor)를 살펴본다.
