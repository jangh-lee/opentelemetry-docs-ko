---
title: 프로그래밍 방식 구성
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/spring-starter"?>

`AutoConfigurationCustomizerProvider`를 사용해 프로그래밍 방식으로 구성할 수 있다. 프로그래밍 방식 구성은 속성으로 구성할 수 없는 고급 유스케이스에 권장한다.

:::caution
`AutoConfigurationCustomizerProvider`는 [선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서 동작하지 않는다. 선언적 구성에서는 대신 `DeclarativeConfigurationCustomizerProvider`를 사용한다. 자세한 내용과 예시는 [에이전트 익스텐션 API 절](/docs/zero-code/java/agent/declarative-configuration/)을 참고한다.
:::

## 트레이싱에서 actuator 엔드포인트 제외

예를 들어 헬스 체크 엔드포인트를 트레이싱에서 제외하도록 샘플러를 사용자 정의할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-149" id="tab-149-1" checked /><label for="tab-149-1">Maven (pom.xml)</label>
<section>

```xml
<dependencies>
  <dependency>
    <groupId>io.opentelemetry.contrib</groupId>
    <artifactId>opentelemetry-samplers</artifactId>
    <version>1.54.0-alpha</version>
  </dependency>
</dependencies>
```

</section>
<input type="radio" name="tabs-149" id="tab-149-2" /><label for="tab-149-2">Gradle (build.gradle)</label>
<section>

```kotlin
dependencies {
  implementation("io.opentelemetry.contrib:opentelemetry-samplers:1.54.0-alpha")
}
```

</section>
</div>

<?code-excerpt "src/main/java/otel/FilterPaths.java"?>

```java
package otel;

import io.opentelemetry.api.trace.SpanKind;
import io.opentelemetry.contrib.sampler.RuleBasedRoutingSampler;
import io.opentelemetry.sdk.autoconfigure.spi.AutoConfigurationCustomizerProvider;
import io.opentelemetry.semconv.UrlAttributes;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FilterPaths {

  @Bean
  public AutoConfigurationCustomizerProvider otelCustomizer() {
    return p ->
        p.addSamplerCustomizer(
            (fallback, config) ->
                RuleBasedRoutingSampler.builder(SpanKind.SERVER, fallback)
                    .drop(UrlAttributes.URL_PATH, "^/actuator")
                    .build());
  }
}
```

## 프로그래밍 방식으로 익스포터 구성

OTLP 익스포터를 프로그래밍 방식으로 구성할 수도 있다. 이 구성은 기본 OTLP 익스포터를 대체하고 요청에 사용자 정의 헤더를 추가한다.

<?code-excerpt "src/main/java/otel/CustomAuth.java"?>

```java
package otel;

import io.opentelemetry.exporter.otlp.http.trace.OtlpHttpSpanExporter;
import io.opentelemetry.sdk.autoconfigure.spi.AutoConfigurationCustomizerProvider;
import java.util.Collections;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CustomAuth {
  @Bean
  public AutoConfigurationCustomizerProvider otelCustomizer() {
    return p ->
        p.addSpanExporterCustomizer(
            (exporter, config) -> {
              if (exporter instanceof OtlpHttpSpanExporter) {
                return ((OtlpHttpSpanExporter) exporter)
                    .toBuilder().setHeaders(this::headers).build();
              }
              return exporter;
            });
  }

  private Map<String, String> headers() {
    return Collections.singletonMap("Authorization", "Bearer " + refreshToken());
  }

  private String refreshToken() {
    // 예: kubernetes secret에서 토큰을 읽는다
    return "token";
  }
}
```

## 프로그래밍 방식으로 계측 구성 읽기

:::note
OpenTelemetry Spring Boot 스타터 2.30.0 이상 버전이 필요하다.
:::

계측 모듈은 `application.properties` / `application.yaml`로 구성했든 [선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)으로 구성했든 `ConfigProvider` 빈을 통해 구성을 읽는다. 자체 코드에서 계측 구성 값을 읽어야 하면 `ConfigProvider` 빈을 직접 autowire한다.

선언적 구성을 활성화하면 `otelProperties`(`ConfigProperties`) 빈은 호환성 브리지로만 제공된다. 이 빈은 사용 중단(deprecated)되었고 3.0에서 제거될 예정이므로 대신 `ConfigProvider`를 사용한다.

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/spring-declarative-configuration"?>

<?code-excerpt "src/main/java/io/opentelemetry/examples/fileconfig/ReadInstrumentationConfig.java" from="package"?>

```java
package io.opentelemetry.examples.fileconfig;

import io.opentelemetry.api.incubator.config.ConfigProvider;
import io.opentelemetry.api.incubator.config.DeclarativeConfigProperties;
import org.springframework.stereotype.Component;

/** Example of reading instrumentation configuration from application code. */
@Component
public class ReadInstrumentationConfig {

  private final ConfigProvider configProvider;

  public ReadInstrumentationConfig(ConfigProvider configProvider) {
    this.configProvider = configProvider;
  }

  public boolean isDbQuerySanitizationEnabled() {
    DeclarativeConfigProperties dbConfig =
        configProvider
            .getInstrumentationConfig()
            .get("java")
            .get("common")
            .get("db")
            .get("query_sanitization");
    return dbConfig.getBoolean("enabled", true);
  }
}
```

`getInstrumentationConfig()` 아래의 키는 값을 `otel.instrumentation.*` 속성으로 설정했든 선언적 YAML로 설정했든, [선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/#instrumentation-configuration)에서 사용하는 `instrumentation/development.java.*` 구조를 똑같이 따른다. 속성 이름이 이 구조로 어떻게 바뀌는지는 [매핑 표](/docs/zero-code/java/spring-boot-starter/declarative-configuration/#instrumentation-configuration)를 참고한다.
