---
title: 기본 제공 계측
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/spring-starter"?>

여러 프레임워크에 기본 제공 계측을 사용할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-141" id="tab-141-1" checked /><label for="tab-141-1">Properties</label>
<section>

| 기능 | 속성 | 기본값 |
| --------------------- | ----------------------------------------------- | ------- |
| JDBC                  | `otel.instrumentation.jdbc.enabled`             | true    |
| Logback               | `otel.instrumentation.logback-appender.enabled` | true    |
| Logback MDC           | `otel.instrumentation.logback-mdc.enabled`      | true    |
| Spring Web            | `otel.instrumentation.spring-web.enabled`       | true    |
| Spring Web MVC        | `otel.instrumentation.spring-webmvc.enabled`    | true    |
| Spring WebFlux        | `otel.instrumentation.spring-webflux.enabled`   | true    |
| Kafka                 | `otel.instrumentation.kafka.enabled`            | true    |
| MongoDB               | `otel.instrumentation.mongo.enabled`            | true    |
| Micrometer            | `otel.instrumentation.micrometer.enabled`       | false   |
| R2DBC (reactive JDBC) | `otel.instrumentation.r2dbc.enabled`            | true    |

특정 계측을 비활성화하려면 다음과 같이 한다.

```yaml
otel:
  instrumentation:
    logback-appender:
      enabled: false
```

</section>
<input type="radio" name="tabs-141" id="tab-141-2" /><label for="tab-141-2">Declarative Configuration</label>
<section>

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 계측의 활성화/비활성화에 `otel.distribution.spring_starter.instrumentation` 아래의 중앙 집중식 목록을 사용한다. 계측 이름에는 `-`(kebab-case)가 아니라 `_`(snake_case)를 사용한다.

| 기능 | 이름 | 기본값 |
| --------------------- | ------------------ | -------- |
| JDBC                  | `jdbc`             | enabled  |
| Logback               | `logback_appender` | enabled  |
| Logback MDC           | `logback_mdc`      | enabled  |
| Spring Web            | `spring_web`       | enabled  |
| Spring Web MVC        | `spring_webmvc`    | enabled  |
| Spring WebFlux        | `spring_webflux`   | enabled  |
| Kafka                 | `kafka`            | enabled  |
| MongoDB               | `mongo`            | enabled  |
| Micrometer            | `micrometer`       | disabled |
| R2DBC (reactive JDBC) | `r2dbc`            | enabled  |

특정 계측을 비활성화하려면 다음과 같이 한다.

```yaml
otel:
  distribution:
    spring_starter:
      instrumentation:
        disabled:
          - logback_appender
```

</section>
</div>

## 계측 선택적으로 켜기

<div class="otel-tabs">
<input type="radio" name="tabs-142" id="tab-142-1" checked /><label for="tab-142-1">Properties</label>
<section>

특정 계측만 사용하려면 먼저 모든 계측을 끈 다음 하나씩 켠다.

```yaml
otel:
  instrumentation:
    common:
      default-enabled: false
    jdbc:
      enabled: true
```

</section>
<input type="radio" name="tabs-142" id="tab-142-2" /><label for="tab-142-2">Declarative Configuration</label>
<section>

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 `default_enabled`를 `false`로 설정하고 원하는 계측을 `enabled`에 나열한다.

```yaml
otel:
  distribution:
    spring_starter:
      instrumentation:
        default_enabled: false
        enabled:
          - jdbc
```

</section>
</div>

## 공통 계측 구성

모든 데이터베이스 계측에 공통인 속성은 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-143" id="tab-143-1" checked /><label for="tab-143-1">Properties</label>
<section>

모든 데이터베이스 계측의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation:
    common:
      db-statement-sanitizer:
        enabled: true # default: true
```

</section>
<input type="radio" name="tabs-143" id="tab-143-2" /><label for="tab-143-2">Declarative Configuration</label>
<section>

모든 데이터베이스 계측의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation/development:
    java:
      common:
        database:
          statement_sanitizer:
            enabled: true
```

</section>
</div>

## JDBC 계측

<div class="otel-tabs">
<input type="radio" name="tabs-144" id="tab-144-1" checked /><label for="tab-144-1">Properties</label>
<section>

JDBC의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation:
    jdbc:
      statement-sanitizer:
        enabled: true # default: true
```

</section>
<input type="radio" name="tabs-144" id="tab-144-2" /><label for="tab-144-2">Declarative Configuration</label>
<section>

JDBC의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation/development:
    java:
      jdbc:
        statement_sanitizer:
          enabled: true
```

</section>
</div>

## Logback

시스템 속성으로 실험적 기능을 활성화해 속성을 수집할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-145" id="tab-145-1" checked /><label for="tab-145-1">Properties</label>
<section>

| 속성 | 타입 | 기본값 | 설명 |
| ------------------------------------------------ | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `experimental-log-attributes` | Boolean | false | 실험적 로그 속성 `thread.name`과 `thread.id` 수집을 활성화한다. |
| `experimental.capture-code-attributes` | Boolean | false | [소스 코드 속성](/docs/specs/semconv/general/attributes/#source-code-attributes) 수집을 활성화한다. 로깅 지점에서 소스 코드 속성을 수집하면 성능 오버헤드가 늘 수 있다는 점에 유의한다. |
| `experimental.capture-marker-attribute` | Boolean | false | Logback 마커를 속성으로 수집하는 기능을 활성화한다. |
| `experimental.capture-key-value-pair-attributes` | Boolean | false | Logback 키-값 쌍을 속성으로 수집하는 기능을 활성화한다. |
| `experimental.capture-logger-context-attributes` | Boolean | false | Logback 로거 컨텍스트 속성(property)을 속성으로 수집하는 기능을 활성화한다. |
| `experimental.capture-mdc-attributes` | String | | 수집할 MDC 속성의 쉼표 구분 목록이다. 모든 속성을 수집하려면 와일드카드 문자 `*`를 사용한다. |

```yaml
otel:
  instrumentation:
    logback-appender:
      experimental-log-attributes: false
      experimental:
        capture-code-attributes: false
        capture-marker-attribute: false
        capture-key-value-pair-attributes: false
        capture-logger-context-attributes: false
        capture-mdc-attributes: '*'
```

</section>
<input type="radio" name="tabs-145" id="tab-145-2" /><label for="tab-145-2">Declarative Configuration</label>
<section>

| 속성 | 타입 | 기본값 | 설명 |
| ----------------------------------------------- | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `experimental_log_attributes/development` | Boolean | false | 실험적 로그 속성 `thread.name`과 `thread.id` 수집을 활성화한다. |
| `capture_code_attributes/development` | Boolean | false | [소스 코드 속성](/docs/specs/semconv/general/attributes/#source-code-attributes) 수집을 활성화한다. 로깅 지점에서 소스 코드 속성을 수집하면 성능 오버헤드가 늘 수 있다는 점에 유의한다. |
| `capture_marker_attribute/development` | Boolean | false | Logback 마커를 속성으로 수집하는 기능을 활성화한다. |
| `capture_key_value_pair_attributes/development` | Boolean | false | Logback 키-값 쌍을 속성으로 수집하는 기능을 활성화한다. |
| `capture_logger_context_attributes/development` | Boolean | false | Logback 로거 컨텍스트 속성(property)을 속성으로 수집하는 기능을 활성화한다. |
| `capture_mdc_attributes/development` | String | | 수집할 MDC 속성의 쉼표 구분 목록이다. 모든 속성을 수집하려면 와일드카드 문자 `*`를 사용한다. |

```yaml
otel:
  instrumentation/development:
    java:
      logback_appender:
        experimental_log_attributes/development: false
        capture_code_attributes/development: false
        capture_marker_attribute/development: false
        capture_key_value_pair_attributes/development: false
        capture_logger_context_attributes/development: false
        capture_mdc_attributes/development: '*'
```

</section>
</div>

또는 `logback.xml`이나 `logback-spring.xml` 파일에 OpenTelemetry Logback appender를 추가해 이 기능을 활성화할 수 있다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
    <appender name="console" class="ch.qos.logback.core.ConsoleAppender">
        <encoder>
            <pattern>
                %d{HH:mm:ss.SSS} [%thread] %-5level %logger{36} - %msg%n
            </pattern>
        </encoder>
    </appender>
    <appender name="OpenTelemetry"
        class="io.opentelemetry.instrumentation.logback.appender.v1_0.OpenTelemetryAppender">
        <captureExperimentalAttributes>false</captureExperimentalAttributes>
        <captureCodeAttributes>true</captureCodeAttributes>
        <captureMarkerAttribute>true</captureMarkerAttribute>
        <captureKeyValuePairAttributes>true</captureKeyValuePairAttributes>
        <captureLoggerContext>true</captureLoggerContext>
        <captureMdcAttributes>*</captureMdcAttributes>
    </appender>
    <root level="INFO">
        <appender-ref ref="console"/>
        <appender-ref ref="OpenTelemetry"/>
    </root>
</configuration>
```

## Spring Web 자동 구성

[opentelemetry-spring-web-3.1](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-web/spring-web-3.1/library)에 정의된 `RestTemplate` 트레이스 인터셉터의 자동 구성을 제공한다. 이 자동 구성은 `RestTemplate` 빈 후처리기를 적용해 Spring `RestTemplate` 빈으로 보내는 모든 요청을 계측한다. 이 기능은 spring web 3.1 이상에서 지원한다. OpenTelemetry `RestTemplate` 인터셉터에 대해 더 알아보려면 [opentelemetry-spring-web-3.1](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-web/spring-web-3.1/library)을 참고한다.

`RestTemplate`을 생성하는 방법 중 다음을 지원한다.

<?code-excerpt "src/main/java/otel/RestTemplateConfig.java"?>
```java
package otel;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

@Configuration
public class RestTemplateConfig {

  @Bean
  public RestTemplate restTemplate() {
    return new RestTemplate();
  }
}
```

<?code-excerpt "src/main/java/otel/RestTemplateController.java"?>
```java
package otel;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;

@RestController
public class RestTemplateController {

  private final RestTemplate restTemplate;

  public RestTemplateController(RestTemplateBuilder restTemplateBuilder) {
    restTemplate = restTemplateBuilder.rootUri("http://localhost:8080").build();
  }
}
```

`RestClient`를 생성하는 방법 중 다음을 지원한다.

<?code-excerpt "src/main/java/otel/RestClientConfig.java"?>
```java
package otel;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

  @Bean
  public RestClient restClient() {
    return RestClient.create();
  }
}
```

<?code-excerpt "src/main/java/otel/RestClientController.java"?>
```java
package otel;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
public class RestClientController {

  private final RestClient restClient;

  public RestClientController(RestClient.Builder restClientBuilder) {
    restClient = restClientBuilder.baseUrl("http://localhost:8080").build();
  }
}
```

Java 에이전트와 마찬가지로 다음 항목의 수집을 구성할 수 있다.

- [HTTP 요청 및 응답 헤더](/docs/zero-code/java/agent/instrumentation/http/#capturing-http-request-and-response-headers)
- [알려진 HTTP 메서드](/docs/zero-code/java/agent/instrumentation/http/#configuring-known-http-methods)
- [실험적 HTTP 텔레메트리](/docs/zero-code/java/agent/instrumentation/http/#enabling-experimental-http-telemetry)

## Spring Web MVC 자동 구성

이 기능은 [텔레메트리를 생성하는 서블릿 `Filter`](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/spring/spring-webmvc/spring-webmvc-5.3/library/src/main/java/io/opentelemetry/instrumentation/spring/webmvc/v5_3/WebMvcTelemetryProducingFilter.java) 빈을 애플리케이션 컨텍스트에 추가해 Spring WebMVC 컨트롤러의 계측을 자동 구성한다. 이 필터는 요청 실행을 서버 스팬으로 감싸고, HTTP 요청에서 트레이싱 컨텍스트를 받았다면 전파한다. OpenTelemetry Spring WebMVC 계측에 대해 더 알아보려면 [opentelemetry-spring-webmvc-5.3 계측 라이브러리](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-webmvc/spring-webmvc-5.3/library)를 참고한다.

Java 에이전트와 마찬가지로 다음 항목의 수집을 구성할 수 있다.

- [HTTP 요청 및 응답 헤더](/docs/zero-code/java/agent/instrumentation/http/#capturing-http-request-and-response-headers)
- [알려진 HTTP 메서드](/docs/zero-code/java/agent/instrumentation/http/#configuring-known-http-methods)
- [실험적 HTTP 텔레메트리](/docs/zero-code/java/agent/instrumentation/http/#enabling-experimental-http-telemetry)

## Spring WebFlux 자동 구성

[opentelemetry-spring-webflux-5.3](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-webflux/spring-webflux-5.3/library)에 정의된 OpenTelemetry WebClient ExchangeFilter의 자동 구성을 제공한다. 이 자동 구성은 빈 후처리기를 적용해 Spring의 WebClient 빈과 WebClient Builder 빈으로 보내는 모든 아웃바운드 HTTP 요청을 계측한다. 이 기능은 spring webflux 5.0 이상에서 지원한다. 자세한 내용은 [opentelemetry-spring-webflux-5.3](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-webflux/spring-webflux-5.3/library)을 참고한다.

`WebClient`를 생성하는 방법 중 다음을 지원한다.

<?code-excerpt "src/main/java/otel/WebClientConfig.java"?>
```java
package otel;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

  @Bean
  public WebClient webClient() {
    return WebClient.create();
  }
}
```

<?code-excerpt "src/main/java/otel/WebClientController.java"?>
```java
package otel;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;

@RestController
public class WebClientController {

  private final WebClient webClient;

  public WebClientController(WebClient.Builder webClientBuilder) {
    webClient = webClientBuilder.baseUrl("http://localhost:8080").build();
  }
}
```

## Kafka 계측

Kafka 클라이언트 계측의 자동 구성을 제공한다.

<div class="otel-tabs">
<input type="radio" name="tabs-146" id="tab-146-1" checked /><label for="tab-146-1">Properties</label>
<section>

Kafka의 실험적 스팬 속성 수집을 활성화한다.

```yaml
otel:
  instrumentation:
    kafka:
      experimental-span-attributes: false # default: false
```

</section>
<input type="radio" name="tabs-146" id="tab-146-2" /><label for="tab-146-2">Declarative Configuration</label>
<section>

Kafka의 실험적 스팬 속성 수집을 활성화한다.

```yaml
otel:
  instrumentation/development:
    java:
      kafka:
        experimental_span_attributes/development: false
```

</section>
</div>

## Micrometer 계측

Micrometer에서 OpenTelemetry로 잇는 브리지의 자동 구성을 제공한다.

## MongoDB 계측

MongoDB 클라이언트 계측의 자동 구성을 제공한다.

<div class="otel-tabs">
<input type="radio" name="tabs-147" id="tab-147-1" checked /><label for="tab-147-1">Properties</label>
<section>

MongoDB의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation:
    mongo:
      statement-sanitizer:
        enabled: true # default: true
```

</section>
<input type="radio" name="tabs-147" id="tab-147-2" /><label for="tab-147-2">Declarative Configuration</label>
<section>

MongoDB의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation/development:
    java:
      mongo:
        statement_sanitizer:
          enabled: true
```

</section>
</div>

## R2DBC 계측

OpenTelemetry R2DBC 계측의 자동 구성을 제공한다.

<div class="otel-tabs">
<input type="radio" name="tabs-148" id="tab-148-1" checked /><label for="tab-148-1">Properties</label>
<section>

R2DBC의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation:
    r2dbc:
      statement-sanitizer:
        enabled: true # default: true
```

</section>
<input type="radio" name="tabs-148" id="tab-148-2" /><label for="tab-148-2">Declarative Configuration</label>
<section>

R2DBC의 DB 문장 정제를 활성화한다.

```yaml
otel:
  instrumentation/development:
    java:
      r2dbc:
        statement_sanitizer:
          enabled: true
```

</section>
</div>
