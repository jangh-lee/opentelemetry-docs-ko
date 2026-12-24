---
title: SDK로 텔레메트리 관리하기
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/configuration"?>

SDK는 [API](/docs/languages/java/api/)의 내장 참조 구현으로, 계측의 API 호출이 생성한 텔레메트리를 처리하고 내보낸다. 이 페이지는 SDK의 개념을 개괄하며, 설명, 관련 Javadoc 링크, 아티팩트 좌표, 프로그래밍 방식 구성 예제 등을 담는다. [제로 코드 SDK autoconfigure](/docs/languages/java/configuration/#zero-code-sdk-autoconfigure)를 포함한 SDK 구성에 관한 자세한 내용은 <strong>[SDK 구성하기](/docs/languages/java/configuration/)</strong>를 참고한다.

SDK는 다음 최상위 컴포넌트로 구성된다.

- [SdkTracerProvider](#sdktracerprovider): 스팬의 샘플링, 처리, 내보내기 도구를 포함한 `TracerProvider`의 SDK 구현이다.
- [SdkMeterProvider](#sdkmeterprovider): 메트릭 스트림 구성과 메트릭 읽기 및 내보내기 도구를 포함한 `MeterProvider`의 SDK 구현이다.
- [SdkLoggerProvider](#sdkloggerprovider): 로그의 처리와 내보내기 도구를 포함한 `LoggerProvider`의 SDK 구현이다.
- [TextMapPropagator](#textmappropagator): 프로세스 경계 너머로 컨텍스트를 전파한다.

이들은 [OpenTelemetrySdk](#opentelemetrysdk)로 묶인다. 이 객체를 사용하면 완전히 구성한 [SDK 컴포넌트](#sdk-components)를 계측에 편하게 전달할 수 있다.

SDK에는 많은 유스케이스에 충분한 다양한 내장 컴포넌트가 함께 제공되며, 확장을 위한 [플러그인 인터페이스](#sdk-plugin-extension-interfaces)를 지원한다.

<a id="sdk-plugin-extension-interfaces"></a>

## SDK 플러그인 확장 인터페이스

내장 컴포넌트로 부족하면 다음 플러그인 확장 인터페이스를 구현해 SDK를 확장할 수 있다.

- [Sampler](#sampler): 어떤 스팬을 기록하고 샘플링할지 구성한다.
- [SpanProcessor](#spanprocessor): 스팬이 시작하고 끝날 때 처리한다.
- [SpanExporter](#spanexporter): 스팬을 프로세스 밖으로 내보낸다.
- [MetricReader](#metricreader): 집계된 메트릭을 읽는다.
- [MetricExporter](#metricexporter): 메트릭을 프로세스 밖으로 내보낸다.
- [LogRecordProcessor](#logrecordprocessor): 로그 레코드가 생성될 때 처리한다.
- [LogRecordExporter](#logrecordexporter): 로그 레코드를 프로세스 밖으로 내보낸다.
- [TextMapPropagator](#textmappropagator): 프로세스 경계 너머로 컨텍스트를 전파한다.

<a id="sdk-components"></a>

## SDK 컴포넌트

`io.opentelemetry:opentelemetry-sdk:1.69.1` 아티팩트에는 OpenTelemetry SDK가 들어 있다.

다음 절에서는 SDK의 핵심 사용자 대상 컴포넌트를 설명한다. 컴포넌트별 절은 다음 내용을 담는다.

- 간단한 설명과 Javadoc 타입 레퍼런스 링크.
- 컴포넌트가 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이면, 사용할 수 있는 내장 구현과 `opentelemetry-java-contrib` 구현의 표.
- [프로그래밍 방식 구성](/docs/languages/java/configuration/#programmatic-configuration)의 간단한 예제.
- 컴포넌트가 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이면, 사용자 정의 구현의 간단한 예제.

<a id="opentelemetrysdk"></a>

### OpenTelemetrySdk

[OpenTelemetrySdk](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk/latest/io/opentelemetry/sdk/OpenTelemetrySdk.html)는 [OpenTelemetry](/docs/languages/java/api/#opentelemetry)의 SDK 구현이다. 최상위 SDK 컴포넌트를 담는 객체로, 완전히 구성한 SDK 컴포넌트를 계측에 편하게 전달할 수 있다.

`OpenTelemetrySdk`는 애플리케이션 소유자가 구성하며, 다음으로 이루어진다.

- [SdkTracerProvider](#sdktracerprovider): `TracerProvider`의 SDK 구현이다.
- [SdkMeterProvider](#sdkmeterprovider): `MeterProvider`의 SDK 구현이다.
- [SdkLoggerProvider](#sdkloggerprovider): `LoggerProvider`의 SDK 구현이다.
- [ContextPropagators](#textmappropagator): 프로세스 경계 너머로 컨텍스트를 전파한다.

다음 코드 조각은 `OpenTelemetrySdk`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/OpenTelemetrySdkConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.resources.Resource;

public class OpenTelemetrySdkConfig {
  public static OpenTelemetrySdk create() {
    Resource resource = ResourceConfig.create();
    return OpenTelemetrySdk.builder()
        .setTracerProvider(SdkTracerProviderConfig.create(resource))
        .setMeterProvider(SdkMeterProviderConfig.create(resource))
        .setLoggerProvider(SdkLoggerProviderConfig.create(resource))
        .setPropagators(ContextPropagatorsConfig.create())
        .build();
  }
}
```

<a id="resource"></a>

### 리소스

[Resource](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-common/latest/io/opentelemetry/sdk/resources/Resource.html)는 텔레메트리 출처를 정의하는 속성의 모음이다. 애플리케이션은 [SdkTracerProvider](#sdktracerprovider), [SdkMeterProvider](#sdkmeterprovider), [SdkLoggerProvider](#sdkloggerprovider)에 같은 리소스를 연결해야 한다.

:::note
[ResourceProvider](/docs/languages/java/configuration/#resourceprovider)는 환경을 바탕으로 [자동 구성되는](/docs/languages/java/configuration/#zero-code-sdk-autoconfigure) 리소스에 컨텍스트 정보를 추가한다. 사용할 수 있는 `ResourceProvider` 목록은 문서를 참고한다.
:::

다음 코드 조각은 `Resource`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/ResourceConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.resources.Resource;
import io.opentelemetry.semconv.ServiceAttributes;

public class ResourceConfig {
  public static Resource create() {
    return Resource.getDefault().toBuilder()
        .put(ServiceAttributes.SERVICE_NAME, "my-service")
        .build();
  }
}
```

<a id="sdktracerprovider"></a>

### SdkTracerProvider

[SdkTracerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-trace/latest/io/opentelemetry/sdk/trace/SdkTracerProvider.html)는 [TracerProvider](/docs/languages/java/api/#tracerprovider)의 SDK 구현이며, API가 생성한 트레이스 텔레메트리를 처리한다.

`SdkTracerProvider`는 애플리케이션 소유자가 구성하며, 다음으로 이루어진다.

- [Resource](#resource): 스팬과 연결되는 리소스이다.
- [Sampler](#sampler): 어떤 스팬을 기록하고 샘플링할지 구성한다.
- [SpanProcessor](#spanprocessor): 스팬이 시작하고 끝날 때 처리한다.
- [SpanExporter](#spanexporter): 스팬을 프로세스 밖으로 내보낸다(연결된 `SpanProcessor`와 함께 동작한다).
- [SpanLimits](#spanlimits): 스팬에 연결되는 데이터의 제한을 제어한다.

다음 코드 조각은 `SdkTracerProvider`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SdkTracerProviderConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.resources.Resource;
import io.opentelemetry.sdk.trace.SdkTracerProvider;

public class SdkTracerProviderConfig {
  public static SdkTracerProvider create(Resource resource) {
    return SdkTracerProvider.builder()
        .setResource(resource)
        .addSpanProcessor(
            SpanProcessorConfig.batchSpanProcessor(
                SpanExporterConfig.otlpHttpSpanExporter("http://localhost:4318/v1/spans")))
        .setSampler(SamplerConfig.parentBasedSampler(SamplerConfig.traceIdRatioBased(.25)))
        .setSpanLimits(SpanLimitsConfig::spanLimits)
        .build();
  }
}
```

<a id="sampler"></a>

#### Sampler

[Sampler](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-trace/latest/io/opentelemetry/sdk/trace/samplers/Sampler.html)는 어떤 스팬을 기록하고 샘플링할지 결정하는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다.

:::note
기본적으로 `SdkTracerProvider`는 `ParentBased(root=AlwaysOn)` 샘플러로 구성된다. 따라서 호출하는 애플리케이션이 샘플링하지 않으면 스팬의 100%가 샘플링된다. 데이터가 너무 많거나 비용이 크면 샘플러를 바꾼다.
:::

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 샘플러는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| ------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ParentBased` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 부모 스팬의 샘플링 상태를 바탕으로 스팬을 샘플링한다. |
| `AlwaysOn` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 모든 스팬을 샘플링한다. |
| `AlwaysOff` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 모든 스팬을 버린다. |
| `TraceIdRatioBased` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 구성 가능한 비율에 따라 스팬을 샘플링한다. |
| `JaegerRemoteSampler` | `io.opentelemetry:opentelemetry-sdk-extension-jaeger-remote-sampler:1.69.1` | 원격 서버의 구성에 따라 스팬을 샘플링한다. |
| `LinksBasedSampler` | `io.opentelemetry.contrib:opentelemetry-samplers:1.63.0-alpha` | 스팬 링크의 샘플링 상태를 바탕으로 스팬을 샘플링한다. |
| `RuleBasedRoutingSampler` | `io.opentelemetry.contrib:opentelemetry-samplers:1.63.0-alpha` | 구성 가능한 규칙에 따라 스팬을 샘플링한다. |
| `ConsistentSamplers` | `io.opentelemetry.contrib:opentelemetry-consistent-sampling:1.63.0-alpha` | [확률 샘플링](/docs/specs/otel/trace/tracestate-probability-sampling/)에 정의된 여러 일관 샘플러 구현이다. |

다음 코드 조각은 `Sampler`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SamplerConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.extension.trace.jaeger.sampler.JaegerRemoteSampler;
import io.opentelemetry.sdk.trace.samplers.Sampler;
import java.time.Duration;

public class SamplerConfig {
  public static Sampler parentBasedSampler(Sampler root) {
    return Sampler.parentBasedBuilder(root)
        .setLocalParentNotSampled(Sampler.alwaysOff())
        .setLocalParentSampled(Sampler.alwaysOn())
        .setRemoteParentNotSampled(Sampler.alwaysOff())
        .setRemoteParentSampled(Sampler.alwaysOn())
        .build();
  }

  public static Sampler alwaysOn() {
    return Sampler.alwaysOn();
  }

  public static Sampler alwaysOff() {
    return Sampler.alwaysOff();
  }

  public static Sampler traceIdRatioBased(double ratio) {
    return Sampler.traceIdRatioBased(ratio);
  }

  public static Sampler jaegerRemoteSampler() {
    return JaegerRemoteSampler.builder()
        .setInitialSampler(Sampler.alwaysOn())
        .setEndpoint("http://endpoint")
        .setPollingInterval(Duration.ofSeconds(60))
        .setServiceName("my-service-name")
        .build();
  }
}
```

자체 샘플링 로직을 제공하려면 `Sampler` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomSampler.java"?>
```java
package otel;

import io.opentelemetry.api.common.Attributes;
import io.opentelemetry.api.trace.SpanKind;
import io.opentelemetry.context.Context;
import io.opentelemetry.sdk.trace.data.LinkData;
import io.opentelemetry.sdk.trace.samplers.Sampler;
import io.opentelemetry.sdk.trace.samplers.SamplingResult;
import java.util.List;

public class CustomSampler implements Sampler {
  @Override
  public SamplingResult shouldSample(
      Context parentContext,
      String traceId,
      String name,
      SpanKind spanKind,
      Attributes attributes,
      List<LinkData> parentLinks) {
    // 스팬이 시작될 때 모든 SpanProcessor보다 먼저 호출되는 콜백이다.
    // SamplingDecision이 다음과 같으면:
    // - DROP: 스팬을 버린다. 유효한 스팬 컨텍스트가 생성되고 SpanProcessor#onStart는
    // 여전히 호출되지만, 데이터는 기록되지 않고 SpanProcessor#onEnd는 호출되지 않는다.
    // - RECORD_ONLY: 스팬을 기록하지만 샘플링하지 않는다. 데이터가 스팬에 기록되고,
    // SpanProcessor#onStart와 SpanProcessor#onEnd가 호출되지만, 스팬의 sampled 상태는
    // 프로세스 밖으로 내보내지 말아야 함을 나타낸다.
    // - RECORD_AND_SAMPLE: 스팬을 기록하고 샘플링한다. 데이터가 스팬에 기록되고,
    // SpanProcessor#onStart와 SpanProcessor#onEnd가 호출되며, 스팬의 sampled 상태는
    // 프로세스 밖으로 내보내야 함을 나타낸다.
    return SpanKind.SERVER == spanKind ? SamplingResult.recordAndSample() : SamplingResult.drop();
  }

  @Override
  public String getDescription() {
    // 샘플러의 설명을 반환한다.
    return this.getClass().getSimpleName();
  }
}
```

<a id="spanprocessor"></a>

#### SpanProcessor

[SpanProcessor](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-trace/latest/io/opentelemetry/sdk/trace/SpanProcessor.html)는 스팬이 시작하고 끝날 때 호출되는 콜백을 가진 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. 보통 [SpanExporter](#spanexporter)와 짝을 이뤄 스팬을 프로세스 밖으로 내보내지만, 데이터 보강 같은 다른 용도도 있다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 스팬 프로세서는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| ------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `BatchSpanProcessor` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 샘플링된 스팬을 배치로 묶어 구성 가능한 `SpanExporter`로 내보낸다. |
| `SimpleSpanProcessor` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 샘플링된 스팬을 하나씩 구성 가능한 `SpanExporter`로 내보낸다. |
| `BaggageSpanProcessor` | `io.opentelemetry.contrib:opentelemetry-baggage-processor:1.63.0-alpha` | 배기지(baggage)로 스팬을 보강한다. |
| `JfrSpanProcessor` | `io.opentelemetry.contrib:opentelemetry-jfr-events:1.63.0-alpha` | 스팬에서 JFR 이벤트를 생성한다. |
| `StackTraceSpanProcessor` | `io.opentelemetry.contrib:opentelemetry-span-stacktrace:1.63.0-alpha` | 선택한 스팬을 스택 트레이스 데이터로 보강한다. |
| `InferredSpansProcessor` | `io.opentelemetry.contrib:opentelemetry-inferred-spans:1.63.0-alpha` | 계측 대신 async profiler로 스팬을 생성한다. |

다음 코드 조각은 `SpanProcessor`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SpanProcessorConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.trace.SpanProcessor;
import io.opentelemetry.sdk.trace.export.BatchSpanProcessor;
import io.opentelemetry.sdk.trace.export.SimpleSpanProcessor;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import java.time.Duration;

public class SpanProcessorConfig {
  public static SpanProcessor batchSpanProcessor(SpanExporter spanExporter) {
    return BatchSpanProcessor.builder(spanExporter)
        .setMaxQueueSize(2048)
        .setExporterTimeout(Duration.ofSeconds(30))
        .setScheduleDelay(Duration.ofSeconds(5))
        .build();
  }

  public static SpanProcessor simpleSpanProcessor(SpanExporter spanExporter) {
    return SimpleSpanProcessor.builder(spanExporter).build();
  }
}
```

자체 스팬 처리 로직을 제공하려면 `SpanProcessor` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomSpanProcessor.java"?>
```java
package otel;

import io.opentelemetry.context.Context;
import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.trace.ReadWriteSpan;
import io.opentelemetry.sdk.trace.ReadableSpan;
import io.opentelemetry.sdk.trace.SpanProcessor;

public class CustomSpanProcessor implements SpanProcessor {

  @Override
  public void onStart(Context parentContext, ReadWriteSpan span) {
    // 스팬이 시작될 때 호출되는 콜백이다.
    // 사용자 정의 속성으로 레코드를 보강한다.
    span.setAttribute("my.custom.attribute", "hello world");
  }

  @Override
  public boolean isStartRequired() {
    // onStart를 호출해야 하는지 나타낸다.
    return true;
  }

  @Override
  public void onEnd(ReadableSpan span) {
    // 스팬이 끝날 때 호출되는 콜백이다.
  }

  @Override
  public boolean isEndRequired() {
    // onEnd를 호출해야 하는지 나타낸다.
    return false;
  }

  @Override
  public CompletableResultCode shutdown() {
    // 선택적으로 프로세서를 종료하고 리소스를 정리한다.
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode forceFlush() {
    // 선택적으로 큐에 쌓였지만 아직 처리하지 않은 레코드를 처리한다.
    return CompletableResultCode.ofSuccess();
  }
}
```

<a id="spanexporter"></a>

#### SpanExporter

[SpanExporter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-trace/latest/io/opentelemetry/sdk/trace/export/SpanExporter.html)는 스팬을 프로세스 밖으로 내보내는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. `SdkTracerProvider`에 직접 등록하지 않고 [SpanProcessor](#spanprocessor)(보통 `BatchSpanProcessor`)와 짝을 이룬다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 스팬 익스포터는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| ------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `OtlpHttpSpanExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `http/protobuf`로 스팬을 내보낸다. |
| `OtlpGrpcSpanExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `grpc`로 스팬을 내보낸다. |
| `LoggingSpanExporter` | `io.opentelemetry:opentelemetry-exporter-logging:1.69.1` | 디버깅 형식으로 스팬을 JUL에 기록한다. |
| `OtlpJsonLoggingSpanExporter` | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP JSON 인코딩으로 스팬을 JUL에 기록한다. |
| `OtlpStdoutSpanExporter` | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP [JSON 파일 인코딩](/docs/specs/otel/protocol/file-exporter/#json-file-serialization)으로 스팬을 `System.out`에 기록한다(실험적). |
| `ZipkinSpanExporter` | `io.opentelemetry:opentelemetry-exporter-zipkin:1.69.1` | 스팬을 Zipkin으로 내보낸다. |
| `InterceptableSpanExporter` | `io.opentelemetry.contrib:opentelemetry-processors:1.63.0-alpha` | 내보내기 전에 스팬을 유연한 인터셉터에 전달한다. |
| `KafkaSpanExporter` | `io.opentelemetry.contrib:opentelemetry-kafka-exporter:1.63.0-alpha` | Kafka 토픽에 써서 스팬을 내보낸다. |

**[1]**: 구현에 관한 자세한 내용은 [OTLP 익스포터](#otlp-exporters)를 참고한다.

다음 코드 조각은 `SpanExporter`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SpanExporterConfig.java"?>
```java
package otel;

import io.opentelemetry.exporter.logging.LoggingSpanExporter;
import io.opentelemetry.exporter.logging.otlp.OtlpJsonLoggingSpanExporter;
import io.opentelemetry.exporter.otlp.http.trace.OtlpHttpSpanExporter;
import io.opentelemetry.exporter.otlp.trace.OtlpGrpcSpanExporter;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import java.time.Duration;

public class SpanExporterConfig {
  public static SpanExporter otlpHttpSpanExporter(String endpoint) {
    return OtlpHttpSpanExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static SpanExporter otlpGrpcSpanExporter(String endpoint) {
    return OtlpGrpcSpanExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static SpanExporter logginSpanExporter() {
    return LoggingSpanExporter.create();
  }

  public static SpanExporter otlpJsonLoggingSpanExporter() {
    return OtlpJsonLoggingSpanExporter.create();
  }
}
```

자체 스팬 내보내기 로직을 제공하려면 `SpanExporter` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomSpanExporter.java"?>
```java
package otel;

import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.trace.data.SpanData;
import io.opentelemetry.sdk.trace.export.SpanExporter;
import java.util.Collection;
import java.util.logging.Level;
import java.util.logging.Logger;

public class CustomSpanExporter implements SpanExporter {

  private static final Logger logger = Logger.getLogger(CustomSpanExporter.class.getName());

  @Override
  public CompletableResultCode export(Collection<SpanData> spans) {
    // 레코드를 내보낸다. 보통은 네트워크 프로토콜로 레코드를 프로세스 밖으로 보내지만,
    // 여기서는 설명을 위해 로그로만 남긴다.
    logger.log(Level.INFO, "Exporting spans");
    spans.forEach(span -> logger.log(Level.INFO, "Span: " + span));
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode flush() {
    // 큐에 쌓였지만 아직 내보내지 않은 레코드를 내보낸다.
    logger.log(Level.INFO, "flushing");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode shutdown() {
    // 익스포터를 종료하고 리소스를 정리한다.
    logger.log(Level.INFO, "shutting down");
    return CompletableResultCode.ofSuccess();
  }
}
```

<a id="spanlimits"></a>

#### SpanLimits

[SpanLimits](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-trace/latest/io/opentelemetry/sdk/trace/SpanLimits.html)는 최대 속성 길이, 최대 속성 수 등 스팬이 수집하는 데이터의 제약을 정의한다.

다음 코드 조각은 `SpanLimits`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SpanLimitsConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.trace.SpanLimits;

public class SpanLimitsConfig {
  public static SpanLimits spanLimits() {
    return SpanLimits.builder()
        .setMaxNumberOfAttributes(128)
        .setMaxAttributeValueLength(1024)
        .setMaxNumberOfLinks(128)
        .setMaxNumberOfAttributesPerLink(128)
        .setMaxNumberOfEvents(128)
        .setMaxNumberOfAttributesPerEvent(128)
        .build();
  }
}
```

<a id="sdkmeterprovider"></a>

### SdkMeterProvider

[SdkMeterProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-metrics/latest/io/opentelemetry/sdk/metrics/SdkMeterProvider.html)는 [MeterProvider](/docs/languages/java/api/#meterprovider)의 SDK 구현이며, API가 생성한 메트릭 텔레메트리를 처리한다.

`SdkMeterProvider`는 애플리케이션 소유자가 구성하며, 다음으로 이루어진다.

- [Resource](#resource): 메트릭과 연결되는 리소스이다.
- [MetricReader](#metricreader): 메트릭의 집계 상태를 읽는다.
  - 선택적으로 [CardinalityLimitSelector](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-metrics/latest/io/opentelemetry/sdk/metrics/export/CardinalityLimitSelector.html)를 사용해 측정 도구 종류별 카디널리티 제한을 재정의할 수 있다. 설정하지 않으면 각 측정 도구는 수집 주기당 서로 다른 속성 조합이 2000개로 제한된다. 카디널리티 제한은 [뷰](#views)로 개별 측정 도구에도 구성할 수 있다. 자세한 내용은 [카디널리티 제한](/docs/specs/otel/metrics/sdk/#cardinality-limits)을 참고한다.
- [MetricExporter](#metricexporter): 메트릭을 프로세스 밖으로 내보낸다(연결된 `MetricReader`와 함께 동작한다).
- [View](#views): 사용하지 않는 메트릭 버리기를 비롯해 메트릭 스트림을 구성한다.

다음 코드 조각은 `SdkMeterProvider`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SdkMeterProviderConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.metrics.SdkMeterProvider;
import io.opentelemetry.sdk.metrics.SdkMeterProviderBuilder;
import io.opentelemetry.sdk.resources.Resource;
import java.util.List;
import java.util.Set;

public class SdkMeterProviderConfig {
  public static SdkMeterProvider create(Resource resource) {
    SdkMeterProviderBuilder builder =
        SdkMeterProvider.builder()
            .setResource(resource)
            .registerMetricReader(
                MetricReaderConfig.periodicMetricReader(
                    MetricExporterConfig.otlpHttpMetricExporter(
                        "http://localhost:4318/v1/metrics")));
    // 주석을 해제하면 카디널리티 제한을 적용해 메트릭 리더를 선택적으로 등록한다
    // builder.registerMetricReader(
    //     MetricReaderConfig.periodicMetricReader(
    //         MetricExporterConfig.otlpHttpMetricExporter("http://localhost:4318/v1/metrics")),
    //     instrumentType -> 100);

    ViewConfig.dropMetricView(builder, "some.custom.metric");
    ViewConfig.histogramBucketBoundariesView(
        builder, "http.server.request.duration", List.of(1.0, 5.0, 10.0));
    ViewConfig.attributeFilterView(
        builder, "http.client.request.duration", Set.of("http.request.method"));
    ViewConfig.cardinalityLimitsView(builder, "http.server.active_requests", 100);
    return builder.build();
  }
}
```

<a id="metricreader"></a>

#### MetricReader

[MetricReader](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-metrics/latest/io/opentelemetry/sdk/metrics/export/MetricReader.html)는 집계된 메트릭을 읽는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. 보통 [MetricExporter](#metricexporter)와 짝을 이뤄 메트릭을 프로세스 밖으로 내보내지만, 풀(pull) 방식 프로토콜에서 외부 스크레이퍼에 메트릭을 제공하는 데 사용할 수도 있다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 메트릭 리더는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| ---------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `PeriodicMetricReader` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 주기적으로 메트릭을 읽어 구성 가능한 `MetricExporter`로 내보낸다. |
| `PrometheusHttpServer` | `io.opentelemetry:opentelemetry-exporter-prometheus:1.69.1-alpha` | 여러 prometheus 형식으로 HTTP 서버에서 메트릭을 제공한다. |

다음 코드 조각은 `MetricReader`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/MetricReaderConfig.java"?>
```java
package otel;

import io.opentelemetry.exporter.prometheus.PrometheusHttpServer;
import io.opentelemetry.sdk.metrics.export.MetricExporter;
import io.opentelemetry.sdk.metrics.export.MetricReader;
import io.opentelemetry.sdk.metrics.export.PeriodicMetricReader;
import java.time.Duration;

public class MetricReaderConfig {
  public static MetricReader periodicMetricReader(MetricExporter metricExporter) {
    return PeriodicMetricReader.builder(metricExporter).setInterval(Duration.ofSeconds(60)).build();
  }

  public static MetricReader prometheusMetricReader() {
    return PrometheusHttpServer.builder().setHost("localhost").setPort(9464).build();
  }
}
```

자체 메트릭 리더 로직을 제공하려면 `MetricReader` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomMetricReader.java"?>
```java
package otel;

import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.common.export.MemoryMode;
import io.opentelemetry.sdk.metrics.Aggregation;
import io.opentelemetry.sdk.metrics.InstrumentType;
import io.opentelemetry.sdk.metrics.data.AggregationTemporality;
import io.opentelemetry.sdk.metrics.export.AggregationTemporalitySelector;
import io.opentelemetry.sdk.metrics.export.CollectionRegistration;
import io.opentelemetry.sdk.metrics.export.MetricReader;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import java.util.logging.Level;
import java.util.logging.Logger;

public class CustomMetricReader implements MetricReader {

  private static final Logger logger = Logger.getLogger(CustomMetricExporter.class.getName());

  private final ScheduledExecutorService executorService = Executors.newScheduledThreadPool(1);
  private final AtomicReference<CollectionRegistration> collectionRef =
      new AtomicReference<>(CollectionRegistration.noop());

  @Override
  public void register(CollectionRegistration collectionRegistration) {
    // SdkMeterProvider가 초기화될 때 호출되는 콜백으로, 메트릭을 수집할 핸들을 제공한다.
    collectionRef.set(collectionRegistration);
    executorService.scheduleWithFixedDelay(this::collectMetrics, 0, 60, TimeUnit.SECONDS);
  }

  private void collectMetrics() {
    // 메트릭을 수집한다. 보통은 네트워크 프로토콜로 레코드를 프로세스 밖으로 보내지만,
    // 여기서는 설명을 위해 로그로만 남긴다.
    logger.log(Level.INFO, "Collecting metrics");
    collectionRef
        .get()
        .collectAllMetrics()
        .forEach(metric -> logger.log(Level.INFO, "Metric: " + metric));
  }

  @Override
  public CompletableResultCode forceFlush() {
    // 큐에 쌓였지만 아직 내보내지 않은 레코드를 내보낸다.
    logger.log(Level.INFO, "flushing");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode shutdown() {
    // 익스포터를 종료하고 리소스를 정리한다.
    logger.log(Level.INFO, "shutting down");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public AggregationTemporality getAggregationTemporality(InstrumentType instrumentType) {
    // 측정 도구 타입에 따라 필요한 집계 시간성을 지정한다
    return AggregationTemporalitySelector.deltaPreferred()
        .getAggregationTemporality(instrumentType);
  }

  @Override
  public MemoryMode getMemoryMode() {
    // 선택적으로 메모리 모드를 지정한다. 메트릭 레코드를 재사용할 수 있는지,
    // 불변이어야 하는지를 나타낸다
    return MemoryMode.REUSABLE_DATA;
  }

  @Override
  public Aggregation getDefaultAggregation(InstrumentType instrumentType) {
    // 선택적으로 측정 도구 종류에 따라 기본 집계를 지정한다
    return Aggregation.defaultAggregation();
  }
}
```

<a id="metricexporter"></a>

#### MetricExporter

[MetricExporter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-metrics/latest/io/opentelemetry/sdk/metrics/export/MetricExporter.html)는 메트릭을 프로세스 밖으로 내보내는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. `SdkMeterProvider`에 직접 등록하지 않고 [PeriodicMetricReader](#metricreader)와 짝을 이룬다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 메트릭 익스포터는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| -------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `OtlpHttpMetricExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `http/protobuf`로 메트릭을 내보낸다. |
| `OtlpGrpcMetricExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `grpc`로 메트릭을 내보낸다. |
| `LoggingMetricExporter` | `io.opentelemetry:opentelemetry-exporter-logging:1.69.1` | 디버깅 형식으로 메트릭을 JUL에 기록한다. |
| `OtlpJsonLoggingMetricExporter` | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP JSON 인코딩으로 메트릭을 JUL에 기록한다. |
| `OtlpStdoutMetricExporter` | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP [JSON 파일 인코딩](/docs/specs/otel/protocol/file-exporter/#json-file-serialization)으로 메트릭을 `System.out`에 기록한다(실험적). |
| `InterceptableMetricExporter` | `io.opentelemetry.contrib:opentelemetry-processors:1.63.0-alpha` | 내보내기 전에 메트릭을 유연한 인터셉터에 전달한다. |

**[1]**: 구현에 관한 자세한 내용은 [OTLP 익스포터](#otlp-exporters)를 참고한다.

다음 코드 조각은 `MetricExporter`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/MetricExporterConfig.java"?>
```java
package otel;

import io.opentelemetry.exporter.logging.LoggingMetricExporter;
import io.opentelemetry.exporter.logging.otlp.OtlpJsonLoggingMetricExporter;
import io.opentelemetry.exporter.otlp.http.metrics.OtlpHttpMetricExporter;
import io.opentelemetry.exporter.otlp.metrics.OtlpGrpcMetricExporter;
import io.opentelemetry.sdk.metrics.export.MetricExporter;
import java.time.Duration;

public class MetricExporterConfig {
  public static MetricExporter otlpHttpMetricExporter(String endpoint) {
    return OtlpHttpMetricExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static MetricExporter otlpGrpcMetricExporter(String endpoint) {
    return OtlpGrpcMetricExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static MetricExporter logginMetricExporter() {
    return LoggingMetricExporter.create();
  }

  public static MetricExporter otlpJsonLoggingMetricExporter() {
    return OtlpJsonLoggingMetricExporter.create();
  }
}
```

자체 메트릭 내보내기 로직을 제공하려면 `MetricExporter` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomMetricExporter.java"?>
```java
package otel;

import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.common.export.MemoryMode;
import io.opentelemetry.sdk.metrics.Aggregation;
import io.opentelemetry.sdk.metrics.InstrumentType;
import io.opentelemetry.sdk.metrics.data.AggregationTemporality;
import io.opentelemetry.sdk.metrics.data.MetricData;
import io.opentelemetry.sdk.metrics.export.AggregationTemporalitySelector;
import io.opentelemetry.sdk.metrics.export.MetricExporter;
import java.util.Collection;
import java.util.logging.Level;
import java.util.logging.Logger;

public class CustomMetricExporter implements MetricExporter {

  private static final Logger logger = Logger.getLogger(CustomMetricExporter.class.getName());

  @Override
  public CompletableResultCode export(Collection<MetricData> metrics) {
    // 레코드를 내보낸다. 보통은 네트워크 프로토콜로 레코드를 프로세스 밖으로 보내지만,
    // 여기서는 설명을 위해 로그로만 남긴다.
    logger.log(Level.INFO, "Exporting metrics");
    metrics.forEach(metric -> logger.log(Level.INFO, "Metric: " + metric));
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode flush() {
    // 큐에 쌓였지만 아직 내보내지 않은 레코드를 내보낸다.
    logger.log(Level.INFO, "flushing");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode shutdown() {
    // 익스포터를 종료하고 리소스를 정리한다.
    logger.log(Level.INFO, "shutting down");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public AggregationTemporality getAggregationTemporality(InstrumentType instrumentType) {
    // 측정 도구 타입에 따라 필요한 집계 시간성을 지정한다
    return AggregationTemporalitySelector.deltaPreferred()
        .getAggregationTemporality(instrumentType);
  }

  @Override
  public MemoryMode getMemoryMode() {
    // 선택적으로 메모리 모드를 지정한다. 메트릭 레코드를 재사용할 수 있는지,
    // 불변이어야 하는지를 나타낸다
    return MemoryMode.REUSABLE_DATA;
  }

  @Override
  public Aggregation getDefaultAggregation(InstrumentType instrumentType) {
    // 선택적으로 측정 도구 종류에 따라 기본 집계를 지정한다
    return Aggregation.defaultAggregation();
  }
}
```

<a id="views"></a>

#### 뷰

[뷰(View)](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-metrics/latest/io/opentelemetry/sdk/metrics/View.html)를 사용하면 메트릭 이름, 메트릭 설명, 메트릭 집계(즉, 히스토그램 버킷 경계), 유지할 속성 키 집합, 카디널리티 제한 등을 바꿔 메트릭 스트림을 사용자 정의할 수 있다.

:::note
특정 측정 도구에 여러 뷰가 일치하면 뷰의 동작은 다소 직관과 다르다. 일치하는 뷰 하나가 메트릭 이름을 바꾸고 다른 하나가 메트릭 집계를 바꾸면 이름과 집계가 모두 바뀔 것으로 예상할 수 있지만 그렇지 않다. 대신 메트릭 스트림 두 개가 만들어진다. 하나는 구성한 메트릭 이름과 기본 집계를 가지며, 다른 하나는 원래 메트릭 이름과 구성한 집계를 가진다. 즉, 일치하는 뷰는 _병합되지 않는다_. 최상의 결과를 얻으려면 선택 조건을 좁게 해 뷰를 구성한다(즉, 특정 측정 도구 하나만 선택한다).
:::

다음 코드 조각은 `View`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/ViewConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.metrics.Aggregation;
import io.opentelemetry.sdk.metrics.InstrumentSelector;
import io.opentelemetry.sdk.metrics.SdkMeterProviderBuilder;
import io.opentelemetry.sdk.metrics.View;
import java.util.List;
import java.util.Set;

public class ViewConfig {
  public static SdkMeterProviderBuilder dropMetricView(
      SdkMeterProviderBuilder builder, String metricName) {
    return builder.registerView(
        InstrumentSelector.builder().setName(metricName).build(),
        View.builder().setAggregation(Aggregation.drop()).build());
  }

  public static SdkMeterProviderBuilder histogramBucketBoundariesView(
      SdkMeterProviderBuilder builder, String metricName, List<Double> bucketBoundaries) {
    return builder.registerView(
        InstrumentSelector.builder().setName(metricName).build(),
        View.builder()
            .setAggregation(Aggregation.explicitBucketHistogram(bucketBoundaries))
            .build());
  }

  public static SdkMeterProviderBuilder attributeFilterView(
      SdkMeterProviderBuilder builder, String metricName, Set<String> keysToRetain) {
    return builder.registerView(
        InstrumentSelector.builder().setName(metricName).build(),
        View.builder().setAttributeFilter(keysToRetain).build());
  }

  public static SdkMeterProviderBuilder cardinalityLimitsView(
      SdkMeterProviderBuilder builder, String metricName, int cardinalityLimit) {
    return builder.registerView(
        InstrumentSelector.builder().setName(metricName).build(),
        View.builder().setCardinalityLimit(cardinalityLimit).build());
  }
}
```

<a id="sdkloggerprovider"></a>

### SdkLoggerProvider

[SdkLoggerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-logs/latest/io/opentelemetry/sdk/logs/SdkLoggerProvider.html)는 [LoggerProvider](/docs/languages/java/api/#loggerprovider)의 SDK 구현이며, log bridge API가 생성한 로그 텔레메트리를 처리한다.

`SdkLoggerProvider`는 애플리케이션 소유자가 구성하며, 다음으로 이루어진다.

- [Resource](#resource): 로그와 연결되는 리소스이다.
- [LogRecordProcessor](#logrecordprocessor): 로그가 생성될 때 처리한다.
- [LogRecordExporter](#logrecordexporter): 로그를 프로세스 밖으로 내보낸다(연결된 `LogRecordProcessor`와 함께 동작한다).
- [LogLimits](#loglimits): 로그에 연결되는 데이터의 제한을 제어한다.

다음 코드 조각은 `SdkLoggerProvider`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/SdkLoggerProviderConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.logs.SdkLoggerProvider;
import io.opentelemetry.sdk.resources.Resource;

public class SdkLoggerProviderConfig {
  public static SdkLoggerProvider create(Resource resource) {
    return SdkLoggerProvider.builder()
        .setResource(resource)
        .addLogRecordProcessor(
            LogRecordProcessorConfig.batchLogRecordProcessor(
                LogRecordExporterConfig.otlpHttpLogRecordExporter("http://localhost:4318/v1/logs")))
        .setLogLimits(LogLimitsConfig::logLimits)
        .build();
  }
}
```

<a id="logrecordprocessor"></a>

#### LogRecordProcessor

[LogRecordProcessor](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-logs/latest/io/opentelemetry/sdk/logs/LogRecordProcessor.html)는 로그가 생성될 때 호출되는 콜백을 가진 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. 보통 [LogRecordExporter](#logrecordexporter)와 짝을 이뤄 로그를 프로세스 밖으로 내보내지만, 데이터 보강 같은 다른 용도도 있다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 로그 레코드 프로세서는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| -------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `BatchLogRecordProcessor` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 로그 레코드를 배치로 묶어 구성 가능한 `LogRecordExporter`로 내보낸다. |
| `SimpleLogRecordProcessor` | `io.opentelemetry:opentelemetry-sdk:1.69.1` | 로그 레코드를 하나씩 구성 가능한 `LogRecordExporter`로 내보낸다. |
| `EventToSpanEventBridge` | `io.opentelemetry.contrib:opentelemetry-processors:1.63.0-alpha` | 이벤트 로그 레코드를 현재 스팬의 스팬 이벤트로 기록한다. |

다음 코드 조각은 `LogRecordProcessor`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/LogRecordProcessorConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.logs.LogRecordProcessor;
import io.opentelemetry.sdk.logs.export.BatchLogRecordProcessor;
import io.opentelemetry.sdk.logs.export.LogRecordExporter;
import io.opentelemetry.sdk.logs.export.SimpleLogRecordProcessor;
import java.time.Duration;

public class LogRecordProcessorConfig {
  public static LogRecordProcessor batchLogRecordProcessor(LogRecordExporter logRecordExporter) {
    return BatchLogRecordProcessor.builder(logRecordExporter)
        .setMaxQueueSize(2048)
        .setExporterTimeout(Duration.ofSeconds(30))
        .setScheduleDelay(Duration.ofSeconds(1))
        .build();
  }

  public static LogRecordProcessor simpleLogRecordProcessor(LogRecordExporter logRecordExporter) {
    return SimpleLogRecordProcessor.create(logRecordExporter);
  }
}
```

자체 로그 처리 로직을 제공하려면 `LogRecordProcessor` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomLogRecordProcessor.java"?>
```java
package otel;

import io.opentelemetry.api.common.AttributeKey;
import io.opentelemetry.context.Context;
import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.logs.LogRecordProcessor;
import io.opentelemetry.sdk.logs.ReadWriteLogRecord;

public class CustomLogRecordProcessor implements LogRecordProcessor {

  @Override
  public void onEmit(Context context, ReadWriteLogRecord logRecord) {
    // 로그 레코드가 생성될 때 호출되는 콜백이다.
    // 사용자 정의 속성으로 레코드를 보강한다.
    logRecord.setAttribute(AttributeKey.stringKey("my.custom.attribute"), "hello world");
  }

  @Override
  public CompletableResultCode shutdown() {
    // 선택적으로 프로세서를 종료하고 리소스를 정리한다.
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode forceFlush() {
    // 선택적으로 큐에 쌓였지만 아직 처리하지 않은 레코드를 처리한다.
    return CompletableResultCode.ofSuccess();
  }
}
```

<a id="logrecordexporter"></a>

#### LogRecordExporter

[LogRecordExporter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-logs/latest/io/opentelemetry/sdk/logs/export/LogRecordExporter.html)는 로그 레코드를 프로세스 밖으로 내보내는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다. `SdkLoggerProvider`에 직접 등록하지 않고 [LogRecordProcessor](#logrecordprocessor)(보통 `BatchLogRecordProcessor`)와 짝을 이룬다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 로그 레코드 익스포터는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| ------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `OtlpHttpLogRecordExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `http/protobuf`로 로그 레코드를 내보낸다. |
| `OtlpGrpcLogRecordExporter` **[1]** | `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1` | OTLP `grpc`로 로그 레코드를 내보낸다. |
| `SystemOutLogRecordExporter` | `io.opentelemetry:opentelemetry-exporter-logging:1.69.1` | 디버깅 형식으로 로그 레코드를 system out에 기록한다. |
| `OtlpJsonLoggingLogRecordExporter` **[2]** | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP JSON 인코딩으로 로그 레코드를 JUL에 기록한다. |
| `OtlpStdoutLogRecordExporter` | `io.opentelemetry:opentelemetry-exporter-logging-otlp:1.69.1` | OTLP [JSON 파일 인코딩](/docs/specs/otel/protocol/file-exporter/#json-file-serialization)으로 로그 레코드를 `System.out`에 기록한다(실험적). |
| `InterceptableLogRecordExporter` | `io.opentelemetry.contrib:opentelemetry-processors:1.63.0-alpha` | 내보내기 전에 로그 레코드를 유연한 인터셉터에 전달한다. |

**[1]**: 구현에 관한 자세한 내용은 [OTLP 익스포터](#otlp-exporters)를 참고한다.

**[2]**: `OtlpJsonLoggingLogRecordExporter`는 JUL에 기록하므로, 주의해서 구성하지 않으면 무한 루프(즉, JUL -> SLF4J -> Logback -> OpenTelemetry Appender -> OpenTelemetry Log SDK -> JUL)가 발생할 수 있다.

다음 코드 조각은 `LogRecordExporter`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/LogRecordExporterConfig.java"?>
```java
package otel;

import io.opentelemetry.exporter.logging.SystemOutLogRecordExporter;
import io.opentelemetry.exporter.logging.otlp.OtlpJsonLoggingLogRecordExporter;
import io.opentelemetry.exporter.otlp.http.logs.OtlpHttpLogRecordExporter;
import io.opentelemetry.exporter.otlp.logs.OtlpGrpcLogRecordExporter;
import io.opentelemetry.sdk.logs.export.LogRecordExporter;
import java.time.Duration;

public class LogRecordExporterConfig {
  public static LogRecordExporter otlpHttpLogRecordExporter(String endpoint) {
    return OtlpHttpLogRecordExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static LogRecordExporter otlpGrpcLogRecordExporter(String endpoint) {
    return OtlpGrpcLogRecordExporter.builder()
        .setEndpoint(endpoint)
        .addHeader("api-key", "value")
        .setTimeout(Duration.ofSeconds(10))
        .build();
  }

  public static LogRecordExporter systemOutLogRecordExporter() {
    return SystemOutLogRecordExporter.create();
  }

  public static LogRecordExporter otlpJsonLoggingLogRecordExporter() {
    return OtlpJsonLoggingLogRecordExporter.create();
  }
}
```

자체 로그 레코드 내보내기 로직을 제공하려면 `LogRecordExporter` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomLogRecordExporter.java"?>
```java
package otel;

import io.opentelemetry.sdk.common.CompletableResultCode;
import io.opentelemetry.sdk.logs.data.LogRecordData;
import io.opentelemetry.sdk.logs.export.LogRecordExporter;
import java.util.Collection;
import java.util.logging.Level;
import java.util.logging.Logger;

public class CustomLogRecordExporter implements LogRecordExporter {

  private static final Logger logger = Logger.getLogger(CustomLogRecordExporter.class.getName());

  @Override
  public CompletableResultCode export(Collection<LogRecordData> logs) {
    // 레코드를 내보낸다. 보통은 네트워크 프로토콜로 레코드를 프로세스 밖으로 보내지만,
    // 여기서는 설명을 위해 로그로만 남긴다.
    System.out.println("Exporting logs");
    logs.forEach(log -> System.out.println("log record: " + log));
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode flush() {
    // 큐에 쌓였지만 아직 내보내지 않은 레코드를 내보낸다.
    logger.log(Level.INFO, "flushing");
    return CompletableResultCode.ofSuccess();
  }

  @Override
  public CompletableResultCode shutdown() {
    // 익스포터를 종료하고 리소스를 정리한다.
    logger.log(Level.INFO, "shutting down");
    return CompletableResultCode.ofSuccess();
  }
}
```

<a id="loglimits"></a>

#### LogLimits

[LogLimits](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-logs/latest/io/opentelemetry/sdk/logs/LogLimits.html)는 최대 속성 길이와 최대 속성 수 등 로그 레코드가 수집하는 데이터의 제약을 정의한다.

다음 코드 조각은 `LogLimits`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/LogLimitsConfig.java"?>
```java
package otel;

import io.opentelemetry.sdk.logs.LogLimits;

public class LogLimitsConfig {
  public static LogLimits logLimits() {
    return LogLimits.builder()
        .setMaxNumberOfAttributes(128)
        .setMaxAttributeValueLength(1024)
        .build();
  }
}
```

<a id="textmappropagator"></a>

### TextMapPropagator

[TextMapPropagator](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-context/latest/io/opentelemetry/context/propagation/TextMapPropagator.html)는 컨텍스트를 텍스트 형식으로 프로세스 경계 너머에 전파하는 [플러그인 확장 인터페이스](#sdk-plugin-extension-interfaces)이다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 TextMapPropagator는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| --------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `W3CTraceContextPropagator` | `io.opentelemetry:opentelemetry-api:1.69.1` | W3C 트레이스 컨텍스트 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |
| `W3CBaggagePropagator` | `io.opentelemetry:opentelemetry-api:1.69.1` | W3C 배기지 전파 프로토콜로 배기지를 전파한다. |
| `MultiTextMapPropagator` | `io.opentelemetry:opentelemetry-context:1.69.1` | 여러 전파자를 조합한다. |
| `JaegerPropagator` | `io.opentelemetry:opentelemetry-extension-trace-propagators:1.69.1` | Jaeger 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |
| `B3Propagator` | `io.opentelemetry:opentelemetry-extension-trace-propagators:1.69.1` | B3 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |
| `OtTracePropagator` | `io.opentelemetry:opentelemetry-extension-trace-propagators:1.69.1` | OpenTracing 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |
| `PassThroughPropagator` | `io.opentelemetry:opentelemetry-api-incubator:1.69.1-alpha` | 텔레메트리에 관여하지 않고 구성 가능한 필드 집합을 전파한다. |
| `AwsXrayPropagator` | `io.opentelemetry.contrib:opentelemetry-aws-xray-propagator:1.63.0-alpha` | AWS X-Ray 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |
| `AwsXrayLambdaPropagator` | `io.opentelemetry.contrib:opentelemetry-aws-xray-propagator:1.63.0-alpha` | 환경 변수와 AWS X-Ray 전파 프로토콜로 트레이스 컨텍스트를 전파한다. |

다음 코드 조각은 `TextMapPropagator`의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/ContextPropagatorsConfig.java"?>
```java
package otel;

import io.opentelemetry.api.baggage.propagation.W3CBaggagePropagator;
import io.opentelemetry.api.trace.propagation.W3CTraceContextPropagator;
import io.opentelemetry.context.propagation.ContextPropagators;
import io.opentelemetry.context.propagation.TextMapPropagator;

public class ContextPropagatorsConfig {
  public static ContextPropagators create() {
    return ContextPropagators.create(
        TextMapPropagator.composite(
            W3CTraceContextPropagator.getInstance(), W3CBaggagePropagator.getInstance()));
  }
}
```

자체 전파자 로직을 제공하려면 `TextMapPropagator` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomTextMapPropagator.java"?>
```java
package otel;

import io.opentelemetry.context.Context;
import io.opentelemetry.context.propagation.TextMapGetter;
import io.opentelemetry.context.propagation.TextMapPropagator;
import io.opentelemetry.context.propagation.TextMapSetter;
import java.util.Collection;
import java.util.Collections;

public class CustomTextMapPropagator implements TextMapPropagator {

  @Override
  public Collection<String> fields() {
    // 전파에 사용하는 필드를 반환한다. 참조 구현은
    // W3CTraceContextPropagator를 참고한다.
    return Collections.emptyList();
  }

  @Override
  public <C> void inject(Context context, C carrier, TextMapSetter<C> setter) {
    // 컨텍스트를 주입한다. 참조 구현은 W3CTraceContextPropagator를 참고한다.
  }

  @Override
  public <C> Context extract(Context context, C carrier, TextMapGetter<C> getter) {
    // 컨텍스트를 추출한다. 참조 구현은 W3CTraceContextPropagator를 참고한다.
    return context;
  }
}
```

## 부록

<a id="internal-logging"></a>

### 내부 로깅

SDK 컴포넌트는 [java.util.logging](https://docs.oracle.com/javase/7/docs/api/java/util/logging/package-summary.html)에 다양한 정보를 기록한다. 로그 레벨은 여러 가지이며, 로거 이름은 해당 컴포넌트의 정규화된 클래스 이름을 바탕으로 한다.

기본적으로 로그 메시지는 애플리케이션의 루트 핸들러가 처리한다. 애플리케이션에 사용자 정의 루트 핸들러를 설치하지 않았다면 `INFO` 이상 레벨의 로그가 기본적으로 콘솔에 출력된다.

OpenTelemetry 로거의 동작을 바꾸고 싶을 수 있다. 예를 들어 디버깅할 때 로그 레벨을 낮춰 추가 정보를 출력하거나, 특정 클래스의 레벨을 높여 그 클래스에서 나오는 오류를 무시하거나, 사용자 정의 핸들러나 필터를 설치해 OpenTelemetry가 특정 메시지를 기록할 때마다 사용자 정의 코드를 실행할 수 있다. 로거 이름과 로그 정보의 상세 목록은 관리하지 않는다. 다만 모든 OpenTelemetry API, SDK, contrib, 계측 컴포넌트는 `io.opentelemetry.*` 패키지 접두사를 공유한다. 모든 `io.opentelemetry.*`에 더 상세한 로그를 활성화하고 출력을 살펴본 뒤 관심 있는 패키지나 FQCN으로 좁혀 가면 유용하다.

예를 들면 다음과 같다.

```properties
## Turn off all OpenTelemetry logging
io.opentelemetry.level = OFF
```

```properties
## Turn off logging for just the BatchSpanProcessor
io.opentelemetry.sdk.trace.export.BatchSpanProcessor.level = OFF
```

```properties
## Log "FINE" messages for help in debugging
io.opentelemetry.level = FINE

## Sets the default ConsoleHandler's logger's level
## Note this impacts the logging outside of OpenTelemetry as well
java.util.logging.ConsoleHandler.level = FINE
```

더 세밀한 제어와 특수한 경우 처리가 필요하면 코드로 사용자 정의 핸들러와 필터를 지정할 수 있다.

```java
// 내보내기에서 발생하는 오류를 기록하지 않는 사용자 정의 필터
public class IgnoreExportErrorsFilter implements java.util.logging.Filter {

 public boolean isLoggable(LogRecord record) {
    return !record.getMessage().contains("Exception thrown by the export");
 }
}
```

```properties
## Registering the custom filter on the BatchSpanProcessor
io.opentelemetry.sdk.trace.export.BatchSpanProcessor = io.opentelemetry.extension.logging.IgnoreExportErrorsFilter
```

<a id="otlp-exporters"></a>

### OTLP 익스포터

[스팬 익스포터](#spanexporter), [메트릭 익스포터](#metricexporter), [로그 익스포터](#logrecordexporter) 절에서는 다음 형태의 OTLP 익스포터를 설명한다.

- `OtlpHttp{Signal}Exporter`: OTLP `http/protobuf`로 데이터를 내보낸다
- `OtlpGrpc{Signal}Exporter`: OTLP `grpc`로 데이터를 내보낸다

모든 시그널의 익스포터는 `io.opentelemetry:opentelemetry-exporter-otlp:1.69.1`로 제공되며, OTLP 프로토콜의 `grpc`와 `http/protobuf` 버전 사이, 그리고 시그널 사이에 겹치는 부분이 많다. 다음 절에서는 이 핵심 개념을 자세히 설명한다.

- [Sender](#senders): 서로 다른 HTTP / gRPC 클라이언트 라이브러리를 위한 추상화이다.
- OTLP 익스포터의 [인증](#authentication) 옵션.
- 익스포터와 기타 SDK 컴포넌트가 내보내는 [SDK 자체 모니터링 메트릭](#sdk-self-monitoring-metrics).

<a id="senders"></a>

#### Sender

OTLP 익스포터는 HTTP와 gRPC 요청을 실행하기 위해 여러 클라이언트 라이브러리에 의존한다. Java 생태계에는 모든 유스케이스를 충족하는 HTTP / gRPC 클라이언트 라이브러리가 하나도 없다.

- Java 11+에는 내장 `java.net.http.HttpClient`가 있지만, `opentelemetry-java`는 Java 8+ 사용자를 지원해야 한다. 또 트레일러 헤더를 지원하지 않아 `gRPC`로 내보내는 데 사용할 수 없다.
- [OkHttp](https://lysine.dev/okhttp/)는 트레일러 헤더를 지원하는 강력한 HTTP 클라이언트를 제공하지만, kotlin 표준 라이브러리에 의존한다.
- [grpc-java](https://github.com/grpc/grpc-java)는 다양한 [전송 구현](https://github.com/grpc/grpc-java#transport)을 갖춘 자체 `ManagedChannel` 추상화를 제공하지만 `http/protobuf`에는 적합하지 않다.

다양한 유스케이스를 수용하기 위해 `opentelemetry-exporter-otlp`는 내부 "sender" 추상화를 사용하며, 애플리케이션 제약에 맞는 여러 구현이 있다. 다른 구현을 선택하려면 기본 의존성인 `io.opentelemetry:opentelemetry-exporter-sender-okhttp`를 제외하고 대안의 의존성을 추가한다.

| 아티팩트 | 설명 | OTLP 프로토콜 | 기본값 |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------- | ------- |
| `io.opentelemetry:opentelemetry-exporter-sender-okhttp:1.69.1` | OkHttp 기반 구현이다. | `grpc`, `http/protobuf` | 예 |
| `io.opentelemetry:opentelemetry-exporter-sender-jdk:1.69.1` | Java 11+ `java.net.http.HttpClient` 기반 구현이다. | `http/protobuf` | 아니오 |
| `io.opentelemetry:opentelemetry-exporter-sender-grpc-managed-channel:1.69.1` **[1]** | `grpc-java` `ManagedChannel` 기반 구현이다. | `grpc` | 아니오 |

**[1]**: `opentelemetry-exporter-sender-grpc-managed-channel`을 사용하려면 [gRPC 전송 구현](https://github.com/grpc/grpc-java#transport) 의존성도 추가해야 한다.

<a id="authentication"></a>

#### 인증

OTLP 익스포터는 정적·동적 헤더 기반 인증과 mTLS를 위한 메커니즘을 제공한다.

환경 변수와 시스템 속성을 사용하는 [제로 코드 SDK autoconfigure](/docs/languages/java/configuration/#zero-code-sdk-autoconfigure)를 사용한다면 [관련 시스템 속성](/docs/languages/java/configuration/#properties-exporters)을 참고한다.

- 정적 헤더 기반 인증에는 `otel.exporter.otlp.headers`를 사용한다.
- mTLS 인증에는 `otel.exporter.otlp.client.key`, `otel.exporter.otlp.client.certificate`를 사용한다.

다음 코드 조각은 정적·동적 헤더 기반 인증의 프로그래밍 방식 구성을 보여준다.

<?code-excerpt "src/main/java/otel/OtlpAuthenticationConfig.java"?>
```java
package otel;

import io.opentelemetry.exporter.otlp.http.logs.OtlpHttpLogRecordExporter;
import io.opentelemetry.exporter.otlp.http.metrics.OtlpHttpMetricExporter;
import io.opentelemetry.exporter.otlp.http.trace.OtlpHttpSpanExporter;
import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.Map;
import java.util.function.Supplier;

public class OtlpAuthenticationConfig {
  public static void staticAuthenticationHeader(String endpoint) {
    // OTLP 대상이 API 키 같은 수명이 긴 정적 인증 헤더를 받으면
    // 헤더로 설정한다.
    // 소스 코드에 비밀값을 하드코딩하지 않도록 OTLP_API_KEY 환경 변수에서
    // API 키를 읽는다.
    String apiKeyHeaderName = "api-key";
    String apiKeyHeaderValue = System.getenv("OTLP_API_KEY");

    // 비슷한 패턴으로 OTLP Span, Metric, LogRecord 익스포터를 초기화한다
    OtlpHttpSpanExporter spanExporter =
        OtlpHttpSpanExporter.builder()
            .setEndpoint(endpoint)
            .addHeader(apiKeyHeaderName, apiKeyHeaderValue)
            .build();
    OtlpHttpMetricExporter metricExporter =
        OtlpHttpMetricExporter.builder()
            .setEndpoint(endpoint)
            .addHeader(apiKeyHeaderName, apiKeyHeaderValue)
            .build();
    OtlpHttpLogRecordExporter logRecordExporter =
        OtlpHttpLogRecordExporter.builder()
            .setEndpoint(endpoint)
            .addHeader(apiKeyHeaderName, apiKeyHeaderValue)
            .build();
  }

  public static void dynamicAuthenticationHeader(String endpoint) {
    // OTLP 대상이 주기적으로 갱신해야 하는 JWT 같은 동적 인증 헤더를 요구하면
    // 헤더 supplier를 사용한다.
    // 여기서는 "Authorization: Bearer <token>" 형식의 헤더를 추가하는 간단한 supplier를
    // 구현한다. <token>은 10분마다 refreshBearerToken에서 가져온다.
    String username = System.getenv("OTLP_USERNAME");
    String password = System.getenv("OTLP_PASSWORD");
    Supplier<Map<String, String>> supplier =
        new AuthHeaderSupplier(() -> refreshToken(username, password), Duration.ofMinutes(10));

    // 비슷한 패턴으로 OTLP Span, Metric, LogRecord 익스포터를 초기화한다
    OtlpHttpSpanExporter spanExporter =
        OtlpHttpSpanExporter.builder().setEndpoint(endpoint).setHeaders(supplier).build();
    OtlpHttpMetricExporter metricExporter =
        OtlpHttpMetricExporter.builder().setEndpoint(endpoint).setHeaders(supplier).build();
    OtlpHttpLogRecordExporter logRecordExporter =
        OtlpHttpLogRecordExporter.builder().setEndpoint(endpoint).setHeaders(supplier).build();
  }

  private static class AuthHeaderSupplier implements Supplier<Map<String, String>> {
    private final Supplier<String> tokenRefresher;
    private final Duration tokenRefreshInterval;
    private Instant refreshedAt = Instant.ofEpochMilli(0);
    private String currentTokenValue;

    private AuthHeaderSupplier(Supplier<String> tokenRefresher, Duration tokenRefreshInterval) {
      this.tokenRefresher = tokenRefresher;
      this.tokenRefreshInterval = tokenRefreshInterval;
    }

    @Override
    public Map<String, String> get() {
      return Collections.singletonMap("Authorization", "Bearer " + getToken());
    }

    private synchronized String getToken() {
      Instant now = Instant.now();
      if (currentTokenValue == null || now.isAfter(refreshedAt.plus(tokenRefreshInterval))) {
        currentTokenValue = tokenRefresher.get();
        refreshedAt = now;
      }
      return currentTokenValue;
    }
  }

  private static String refreshToken(String username, String password) {
    // 운영 환경에서는 이 부분을 username / password를 bearer token으로 교환하는
    // 별도 채널 요청으로 대체한다.
    return "abc123";
  }
}
```

<a id="sdk-self-monitoring-metrics"></a>

### SDK 자체 모니터링 메트릭

Java SDK는 익스포터, 스팬·로그 레코드 프로세서, 트레이서·로거 프로바이더, 주기적 메트릭 리더의 자체 모니터링 메트릭을 내보낼 수 있다. 스키마 선택은 OTLP 익스포터와 배치 스팬·로그 레코드 프로세서에 적용된다. 다른 컴포넌트에서는 어떤 이름을 사용할지가 아니라 자체 모니터링을 활성화할지 여부를 제어한다.

OTLP 익스포터 빌더는 기본적으로 자체 모니터링에 `GlobalOpenTelemetry.getMeterProvider()`를 사용한다. 다른 프로바이더를 사용하려면 빌더에서 `setMeterProvider(...)`를 호출한다. [제로 코드 SDK autoconfigure](/docs/languages/java/configuration/#zero-code-sdk-autoconfigure)는 구성한 SDK `MeterProvider`를 자동으로 제공한다.

프로그래밍 방식으로 만든 익스포터는 `InternalTelemetryVersion.LEGACY` 또는 `InternalTelemetryVersion.LATEST`를 지정해 `setInternalTelemetryVersion(...)`을 호출하여 메트릭 스키마를 선택한다. 제로 코드 SDK autoconfigure에서는 `otel.experimental.sdk.telemetry.version`을 `legacy` 또는 `latest`로 설정한다. 기본값은 `legacy`이다.

[선언적 구성](/docs/languages/java/configuration/#declarative-configuration)에서는 SDK 자체 모니터링 텔레메트리가 기본적으로 비활성화되어 있다. 활성화하려면 `instrumentation/development.java.otel_sdk.internal_telemetry_version`을 `legacy` 또는 `latest`로 설정한다.

```yaml
instrumentation/development:
  java:
    otel_sdk:
      internal_telemetry_version: latest
```

다음 표는 컴포넌트별로 내보내는 메트릭 이름을 정리한 것이다. 대시(-)는 해당 스키마가 그 컴포넌트의 메트릭을 정의하지 않는다는 뜻이다.

| 컴포넌트 | `legacy` | `latest` |
| ------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OTLP exporters            | `otlp.exporter.seen`, `otlp.exporter.exported` | `otel.sdk.exporter.span.inflight`, `otel.sdk.exporter.span.exported`, `otel.sdk.exporter.metric_data_point.inflight`, `otel.sdk.exporter.metric_data_point.exported`, `otel.sdk.exporter.log.inflight`, `otel.sdk.exporter.log.exported`, `otel.sdk.exporter.operation.duration` |
| `BatchSpanProcessor`      | `queueSize`, `processedSpans`                  | `otel.sdk.processor.span.queue.capacity`, `otel.sdk.processor.span.queue.size`, `otel.sdk.processor.span.processed`                                                                                                                                                              |
| `BatchLogRecordProcessor` | `queueSize`, `processedLogs`                   | `otel.sdk.processor.log.queue.capacity`, `otel.sdk.processor.log.queue.size`, `otel.sdk.processor.log.processed`                                                                                                                                                                 |
| `SdkTracerProvider`       | —                                              | `otel.sdk.span.started`, `otel.sdk.span.live`                                                                                                                                                                                                                                    |
| `SdkLoggerProvider`       | —                                              | `otel.sdk.log.created`                                                                                                                                                                                                                                                           |
| `PeriodicMetricReader`    | —                                              | `otel.sdk.metric_reader.collection.duration`                                                                                                                                                                                                                                     |

`SimpleSpanProcessor`와 `SimpleLogRecordProcessor`는 항상 시맨틱 컨벤션 스키마를 사용하며, 각각 `otel.sdk.processor.span.processed`와 `otel.sdk.processor.log.processed`를 기록한다.

레거시 익스포터 메트릭에는 모두 값이 `span`, `metric`, `log` 중 하나인 `type` 속성이 있다. `otlp.exporter.exported`에는 `success` 속성도 있다.

`latest` 이름은 [SDK 메트릭 시맨틱 컨벤션](/docs/specs/semconv/otel/sdk-metrics/)을 따른다. 익스포터 메트릭에는 `otel.component.type`, `otel.component.name`, `server.address`, `server.port`가 포함된다. 내보내기에 실패하면 `.exported`와 `.duration` 메트릭에는 `error.type`이 추가되지만 `.inflight` 메트릭에는 추가되지 않는다. `otel.sdk.exporter.operation.duration` 메트릭에는 HTTP이면 `http.response.status_code`, gRPC이면 `rpc.grpc.status_code`도 포함된다.

레거시 메트릭은 SDK 메트릭 시맨틱 컨벤션보다 먼저 만들어졌으며, 기존 사용자에게 영향을 주지 않도록 SDK autoconfigure의 기본값으로 남아 있다. Java SDK는 현재 이 메트릭의 제거 일정을 정하지 않았다.

### 벤치마크

SDK는 [JMH](https://github.com/openjdk/jmh) 벤치마크 결과를 [open-telemetry.github.io/opentelemetry-java/benchmarks/](https://open-telemetry.github.io/opentelemetry-java/benchmarks/)에 게시한다. 벤치마크는 노이즈를 줄이기 위해 전용 베어메탈 러너에서 `main`의 모든 커밋마다 실행한다. 결과 페이지에는 날짜 필터링과 시리즈 선택 도구가 있고, 무엇을 왜 측정하는지 Javadoc으로 설명한 벤치마크 소스 코드 링크도 있다.

현재 벤치마크는 세 시그널 모두의 **기록 경로**를 다룬다. 기록 경로는 스팬 시작/종료, 메트릭 측정, 로그 생성 때마다 애플리케이션 스레드가 거치는 핫 패스이다.

| 벤치마크 | 측정 차원 |
| -------------------------------------------- | --------------------------------------------------------------------------------------- |
| [`SpanRecordBenchmark`](https://github.com/open-telemetry/opentelemetry-java/blob/main/sdk/all/src/jmh/java/io/opentelemetry/sdk/SpanRecordBenchmark.java) | 스팬 크기, 동시 스레드 |
| [`MetricRecordBenchmark`](https://github.com/open-telemetry/opentelemetry-java/blob/main/sdk/all/src/jmh/java/io/opentelemetry/sdk/MetricRecordBenchmark.java) | 측정 도구 타입 + 집계, 집계 시간성, 카디널리티, 동시 스레드 |
| [`LogRecordBenchmark`](https://github.com/open-telemetry/opentelemetry-java/blob/main/sdk/all/src/jmh/java/io/opentelemetry/sdk/LogRecordBenchmark.java) | 로그 레코드 크기, 동시 스레드 |

:::note
**내보내기 경로**(배치 프로세서 flush, 익스포터 I/O 등) 벤치마크는 계획되어 있지만, 내보내기는 핫 패스 밖에서 일어나므로 우선순위가 낮다.
:::

### 테스트

`io.opentelemetry:opentelemetry-sdk-testing` 아티팩트는 데이터를 백엔드로 내보내지 않고 코드가 생성한 텔레메트리를 검증하는 유틸리티를 제공한다.

다음 컴포넌트를 사용할 수 있다.

| 클래스 | 설명 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [OpenTelemetryExtension](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/junit5/OpenTelemetryExtension.html) | 인메모리 익스포터와 W3C 트레이스 컨텍스트 전파를 갖춘 `OpenTelemetrySdk`를 설정하고 `GlobalOpenTelemetry`로 등록하며, 각 테스트 전에 수집한 텔레메트리를 모두 초기화하는 JUnit 5 확장이다. |
| [OpenTelemetryRule](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/junit4/OpenTelemetryRule.html) | `OpenTelemetryExtension`의 JUnit 4 버전이다. `@ClassRule`로 사용할 수 없다. |
| [OpenTelemetryAssertions](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/assertj/OpenTelemetryAssertions.html) | AssertJ를 확장해 `SpanData`, `MetricData`, `LogRecordData`, `Attributes`, `EventData`를 위한 OTel 대응 `assertThat()` 오버로드를 제공한다. `import static ...OpenTelemetryAssertions.assertThat`으로 사용한다. |
| [InMemorySpanExporter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/exporter/InMemorySpanExporter.html) | 내보낸 스팬을 메모리에 수집한다. |
| [InMemoryMetricReader](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/exporter/InMemoryMetricReader.html) | 집계된 메트릭을 메모리에서 읽는다. |
| [InMemoryLogRecordExporter](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/exporter/InMemoryLogRecordExporter.html) | 내보낸 로그 레코드를 메모리에 수집한다. |
| [TestClock](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/time/TestClock.html) | 테스트에서 시간을 제어하는 변경 가능한 `Clock`이다. `SdkTracerProvider.builder().setClock(...)`에 전달한다. |
| [TestSpanData](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/trace/TestSpanData.html) | 실제 계측을 실행하지 않고 테스트에서 `SpanData` 인스턴스를 만드는 불변 빌더이다. |
| [TestLogRecordData](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/logs/TestLogRecordData.html) | 테스트에서 `LogRecordData` 인스턴스를 만드는 불변 빌더이다. |
| [SettableContextStorageProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-testing/latest/io/opentelemetry/sdk/testing/context/SettableContextStorageProvider.html) | 런타임에 `ContextStorage`를 교체할 수 있는 `ContextStorageProvider`이다. 컨텍스트 전파 동작을 테스트할 때 유용하다. |

#### JUnit 5

JUnit 5에서는 `OpenTelemetryExtension`으로 시작하기를 권장한다.

```java
class CoolTest {
  @RegisterExtension
  static final OpenTelemetryExtension otelTesting = OpenTelemetryExtension.create();

  private final Tracer tracer = otelTesting.getOpenTelemetry().getTracer("test");

  @Test
  void test() {
    tracer.spanBuilder("name").startSpan().end();
    assertThat(otelTesting.getSpans())
        .satisfiesExactly(span -> assertThat(span).hasName("name"));
  }
}
```

`getSpans()`, `getMetrics()`, `getLogRecords()`로 원시 텔레메트리에 접근한다. `TracesAssert`를 이용한 플루언트 방식의 트레이스 수준 검증에는 `assertTraces()`를 사용한다. 텔레메트리는 각 테스트 전에 자동으로 초기화되며, 테스트 도중에 초기화하려면 `clearSpans()`, `clearMetrics()`, `clearLogRecords()`를 사용한다.

#### JUnit 4

`OpenTelemetryRule`은 JUnit 4에서 같은 API를 제공한다.

```java
public class CoolTest {
  @Rule public OpenTelemetryRule otelTesting = OpenTelemetryRule.create();

  private Tracer tracer;

  @Before
  public void setUp() {
    tracer = otelTesting.getOpenTelemetry().getTracer("test");
  }

  @Test
  public void test() {
    tracer.spanBuilder("name").startSpan().end();
    assertThat(otelTesting.getSpans())
        .satisfiesExactly(span -> assertThat(span).hasName("name"));
  }
}
```
