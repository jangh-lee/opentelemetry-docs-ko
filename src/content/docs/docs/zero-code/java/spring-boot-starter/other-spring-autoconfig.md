---
title: 기타 Spring 자동 구성
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/spring-starter"?>

OpenTelemetry Spring 스타터 대신 OpenTelemetry Zipkin 스타터를 사용할 수 있다.

## Zipkin 스타터

OpenTelemetry Zipkin Exporter Starter는 분산 트레이싱 설정에 필요한 `opentelemetry-api`, `opentelemetry-sdk`, `opentelemetry-extension-annotations`, `opentelemetry-logging-exporter`, `opentelemetry-spring-boot-autoconfigurations`, Spring 프레임워크 스타터를 포함하는 스타터 패키지다. 또한 [opentelemetry-exporters-zipkin](https://github.com/open-telemetry/opentelemetry-java/tree/v1.64.0/exporters/zipkin) 아티팩트와 해당 익스포터 자동 구성을 제공한다.

런타임에 익스포터가 클래스패스에 있는데 Spring 애플리케이션 컨텍스트에 익스포터의 Spring 빈이 없으면, 익스포터 빈이 초기화되어 활성 트레이서 프로바이더의 simple 스팬 프로세서에 추가된다. 자세한 내용은 [구현(OpenTelemetryAutoConfiguration.java)](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/spring/spring-boot-autoconfigure/src/main/java/io/opentelemetry/instrumentation/spring/autoconfigure/OpenTelemetryAutoConfiguration.java)을 참고한다.

<div class="otel-tabs">
<input type="radio" name="tabs-139" id="tab-139-1" checked /><label for="tab-139-1">Maven (pom.xml)</label>
<section>

```xml
<dependencies>
  <dependency>
    <groupId>io.opentelemetry</groupId>
    <artifactId>opentelemetry-exporter-zipkin</artifactId>
    <version>1.69.1</version>
  </dependency>
</dependencies>
```

</section>
<input type="radio" name="tabs-139" id="tab-139-2" /><label for="tab-139-2">Gradle (build.gradle)</label>
<section>

```kotlin
dependencies {
  implementation("io.opentelemetry:opentelemetry-exporter-zipkin:1.69.1")
}
```

</section>
</div>

### 구성

<div class="otel-tabs">
<input type="radio" name="tabs-140" id="tab-140-1" checked /><label for="tab-140-1">Properties</label>
<section>

Zipkin 익스포터를 활성화한다(클래스패스에 `ZipkinSpanExporter`가 필요하다).

```yaml
otel:
  exporter:
    zipkin:
      enabled: true # default: true
```

</section>
<input type="radio" name="tabs-140" id="tab-140-2" /><label for="tab-140-2">Declarative Configuration</label>
<section>

[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)에서는 Zipkin 익스포터를 표준 [선언적 구성 스키마](/docs/languages/sdk-configuration/declarative-configuration/)의 일부로 `tracer_provider.processors` 아래에 구성한다.

```yaml
otel:
  tracer_provider:
    processors:
      - batch:
          exporter:
            zipkin:
              endpoint: http://localhost:9411/api/v2/spans
```

</section>
</div>
