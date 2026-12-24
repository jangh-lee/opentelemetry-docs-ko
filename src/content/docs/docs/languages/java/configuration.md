---
title: SDK 구성하기
---

<?code-excerpt path-base="content-modules/opentelemetry-java-examples/doc-snippets/configuration"?>

[SDK](/docs/languages/java/sdk/)는 [API](/docs/languages/java/api/)의 내장 참조 구현으로, 계측의 API 호출이 생성한 텔레메트리를 처리하고 내보낸다. SDK가 알맞게 처리하고 내보내도록 구성하는 일은 애플리케이션에 OpenTelemetry를 통합하는 데 필수 단계이다.

모든 SDK 컴포넌트에는 [프로그래밍 방식 구성 API](#programmatic-configuration)가 있다. SDK를 구성하는 가장 유연하고 표현력이 높은 방법이다. 하지만 구성을 바꾸려면 코드를 수정하고 애플리케이션을 다시 컴파일해야 하며, API가 java로 작성되어 있어 언어 간 상호 운용성이 없다.

[제로 코드 SDK autoconfigure](#zero-code-sdk-autoconfigure) 모듈은 시스템 속성이나 환경 변수로 SDK 컴포넌트를 구성하며, 속성만으로 부족한 경우를 위한 다양한 확장 지점을 제공한다.

:::note[**참고**]
- [제로 코드 SDK autoconfigure](#zero-code-sdk-autoconfigure) 모듈 사용을 권장한다. 상용구 코드가 줄고, 코드를 다시 작성하거나 애플리케이션을 다시 컴파일하지 않고도 구성을 바꿀 수 있으며, 언어 간 상호 운용성이 있다.
- [Java 에이전트](/docs/zero-code/java/agent/)와 [Spring 스타터](/docs/zero-code/java/spring-boot-starter/)는 제로 코드 SDK autoconfigure 모듈로 SDK를 자동 구성하고, 이 SDK로 계측을 설치한다. autoconfigure의 모든 내용은 Java 에이전트와 Spring 스타터 사용자에게도 적용된다.
:::

<a id="programmatic-configuration"></a>

## 프로그래밍 방식 구성

프로그래밍 방식 구성 인터페이스는 [SDK](/docs/languages/java/sdk/) 컴포넌트를 구성하는 API 모음이다. 모든 SDK 컴포넌트에는 프로그래밍 방식 구성 API가 있으며, 다른 모든 구성 메커니즘은 이 API를 기반으로 한다. 예를 들어 [autoconfigure 환경 변수와 시스템 속성](#environment-variables-and-system-properties) 구성 인터페이스는 잘 알려진 환경 변수와 시스템 속성을 해석해 프로그래밍 방식 구성 API 호출로 바꾼다.

다른 구성 메커니즘이 더 편리하기는 하지만, 필요한 구성을 정확히 코드로 표현할 수 있는 유연성은 어느 것도 따라오지 못한다. 상위 수준 구성 메커니즘이 특정 기능을 지원하지 않으면 프로그래밍 방식 구성을 사용하는 수밖에 없을 수 있다.

[SDK 컴포넌트](/docs/languages/java/sdk/#sdk-components) 절에서는 SDK의 주요 사용자 대상 영역에 대한 간단한 프로그래밍 방식 구성 API를 보여준다. 전체 API 레퍼런스는 코드를 참고한다.

<a id="zero-code-sdk-autoconfigure"></a>

## 제로 코드 SDK autoconfigure

autoconfigure 모듈(아티팩트 `io.opentelemetry:opentelemetry-sdk-extension-autoconfigure:1.69.1`)은 [프로그래밍 방식 구성 인터페이스](#programmatic-configuration)를 기반으로 만든 구성 인터페이스로, 코드 없이 [SDK 컴포넌트](/docs/languages/java/sdk/#sdk-components)를 구성한다. autoconfigure 작업 흐름은 두 가지이다.

- [환경 변수와 시스템 속성](#environment-variables-and-system-properties): 환경 변수와 시스템 속성을 해석해 SDK 컴포넌트를 생성한다. 프로그래밍 방식 구성을 덧입힐 수 있는 다양한 사용자 정의 지점이 있다.
- [선언적 구성](#declarative-configuration)(**현재 개발 중**): 구성 모델을 해석해 SDK 컴포넌트를 생성한다. 이 모델은 보통 YAML 구성 파일로 작성한다.

다음과 같이 autoconfigure로 SDK 컴포넌트를 자동 구성한다.

<?code-excerpt "src/main/java/otel/AutoConfiguredSdk.java"?>
```java
package otel;

import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.autoconfigure.AutoConfiguredOpenTelemetrySdk;

public class AutoConfiguredSdk {
  public static OpenTelemetrySdk autoconfiguredSdk() {
    return AutoConfiguredOpenTelemetrySdk.initialize().getOpenTelemetrySdk();
  }
}
```

:::note[**참고**]
- [Java 에이전트](/docs/zero-code/java/agent/)와 [Spring 스타터](/docs/zero-code/java/spring-boot-starter/)는 제로 코드 SDK autoconfigure 모듈로 SDK를 자동 구성하고, 이 SDK로 계측을 설치한다. autoconfigure의 모든 내용은 Java 에이전트와 Spring 스타터 사용자에게도 적용된다.
- autoconfigure 모듈은 적절한 시점에 SDK를 종료하도록 Java 종료 훅(hook)을 등록한다. OpenTelemetry Java는 [내부 로깅에 `java.util.logging`을 사용](/docs/languages/java/sdk/#internal-logging)하므로 종료 훅 실행 중에는 일부 로그가 출력되지 않을 수 있다. 이는 JDK 자체의 버그이며 OpenTelemetry Java가 제어할 수 없다. 종료 훅에서 로그가 필요하면 로깅 프레임워크 대신 `System.out` 사용을 검토한다. 로깅 프레임워크는 종료 훅에서 스스로 종료되어 로그 메시지가 출력되지 않을 수 있다. 자세한 내용은 이 [JDK 버그](https://bugs.openjdk.org/browse/JDK-8161253)를 참고한다.
:::

<a id="environment-variables-and-system-properties"></a>

### 환경 변수와 시스템 속성

autoconfigure 모듈은 [환경 변수 구성 명세](/docs/specs/otel/configuration/sdk-environment-variables/)에 나열된 속성을 지원하며, 간혹 실험적 속성과 Java 전용 속성이 추가된다.

아래 속성은 시스템 속성으로 나열되어 있지만 환경 변수로도 설정할 수 있다. 시스템 속성을 환경 변수로 바꾸려면 다음 단계를 따른다.

- 이름을 대문자로 바꾼다.
- 모든 `.`과 `-` 문자를 `_`로 바꾼다.

예를 들어 `otel.sdk.disabled` 시스템 속성은 `OTEL_SDK_DISABLED` 환경 변수와 같다.

속성이 시스템 속성과 환경 변수에 모두 정의되어 있으면 시스템 속성이 우선한다.

#### 속성: 일반

[SDK](/docs/languages/java/sdk/#opentelemetrysdk)를 비활성화하는 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------- | ------------------------------------------------- | ------- |
| `otel.sdk.disabled` | `true`이면 OpenTelemetry SDK를 비활성화한다. **[1]** | `false` |

**[1]**: 비활성화하면 `AutoConfiguredOpenTelemetrySdk#getOpenTelemetrySdk()`는 최소한으로 구성한 인스턴스(예: `OpenTelemetrySdk.builder().build()`)를 반환한다.

SDK 자체 모니터링 텔레메트리 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ | -------- |
| `otel.experimental.sdk.telemetry.version` | 자체 모니터링 텔레메트리 스키마를 선택한다. 유효한 값은 `legacy`와 `latest`이다. **[1]** 참고 | `legacy` |

**[1]**: 익스포터뿐 아니라 SDK의 모든 자체 모니터링 텔레메트리 스키마를 선택한다. 배치 스팬 프로세서와 로그 레코드 프로세서에서는 메트릭 이름을 선택하고, 트레이서·로거 프로바이더와 주기적 메트릭 리더에서는 자체 모니터링 메트릭을 기록할지 여부를 결정한다. 구성 방법과 컴포넌트별로 내보내는 메트릭 이름은 [SDK 자체 모니터링 메트릭](/docs/languages/java/sdk/#sdk-self-monitoring-metrics)을 참고한다.

속성 제한 관련 속성은 다음과 같다([스팬 제한](/docs/languages/java/sdk/#spanlimits), [로그 제한](/docs/languages/java/sdk/#loglimits) 참고).

| 시스템 속성 | 설명 | 기본값 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `otel.attribute.value.length.limit` | 속성 값의 최대 길이이다. 스팬과 로그에 적용된다. `otel.span.attribute.value.length.limit`, `otel.span.attribute.count.limit`이 이 값을 재정의한다. | 제한 없음 |
| `otel.attribute.count.limit` | 속성의 최대 개수이다. 스팬, 스팬 이벤트, 스팬 링크, 로그에 적용된다. | `128` |

[컨텍스트 전파](/docs/languages/java/sdk/#textmappropagator) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `otel.propagators` | 전파자를 쉼표로 구분한 목록이다. 알려진 값은 `tracecontext`, `baggage`, `b3`, `b3multi`, `jaeger`, `ottrace`, `xray`, `xray-lambda` 등이다. **[1]** | `tracecontext,baggage`(W3C) |

**[1]**: 알려진 전파자와 아티팩트는 다음과 같다(아티팩트 좌표는 [텍스트 맵 전파자](/docs/languages/java/sdk/#textmappropagator) 참고).

- `tracecontext`는 `W3CTraceContextPropagator`를 구성한다.
- `baggage`는 `W3CBaggagePropagator`를 구성한다.
- `b3`, `b3multi`는 `B3Propagator`를 구성한다.
- `jaeger`는 `JaegerPropagator`를 구성한다.
- `ottrace`는 `OtTracePropagator`를 구성한다.
- `xray`는 `AwsXrayPropagator`를 구성한다.
- `xray-lambda`는 `AwsXrayLambdaPropagator`를 구성한다.

#### 속성: 리소스

[리소스](/docs/languages/java/sdk/#resource)를 구성하는 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `otel.service.name` | 논리적 서비스 이름을 지정한다. `otel.resource.attributes`로 정의한 `service.name`보다 우선한다. | `unknown_service:java` |
| `otel.resource.attributes` | 리소스 속성을 `key1=val1,key2=val2,key3=val3` 형식으로 지정한다. | |
| `otel.resource.disabled.keys` | 걸러낼 리소스 속성 키를 지정한다. | |
| `otel.java.enabled.resource.providers` | 활성화할 `ResourceProvider`의 정규화된 클래스 이름을 쉼표로 구분한 목록이다. **[1]** 설정하지 않으면 모든 리소스 프로바이더가 활성화된다. | |
| `otel.java.disabled.resource.providers` | 비활성화할 `ResourceProvider`의 정규화된 클래스 이름을 쉼표로 구분한 목록이다. **[1]** | |

**[1]**: 예를 들어 [OS 리소스 프로바이더](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/instrumentation/resources/library/src/main/java/io/opentelemetry/instrumentation/resources/OsResourceProvider.java)를 비활성화하려면 `-Dotel.java.disabled.resource.providers=io.opentelemetry.instrumentation.resources.OsResourceProvider`를 설정한다.

**참고**: `otel.service.name`과 `otel.resource.attributes` 시스템 속성 / 환경 변수는 `io.opentelemetry.sdk.autoconfigure.EnvironmentResourceProvider` 리소스 프로바이더가 해석한다. `otel.java.enabled.resource-providers`로 리소스 프로바이더를 직접 지정한다면, 예상치 못한 결과를 피하도록 이 프로바이더도 포함하는 것이 좋다. 리소스 프로바이더 아티팩트 좌표는 [ResourceProvider](#resourceprovider)를 참고한다.

#### 속성: 트레이스

`otel.traces.exporter`로 지정한 익스포터와 짝을 이루는 [배치 스팬 프로세서](/docs/languages/java/sdk/#spanprocessor) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| -------------------------------- | --------------------------------------------------------------- | ------- |
| `otel.bsp.schedule.delay` | 연속한 두 번의 내보내기 사이 간격이다(밀리초). | `5000` |
| `otel.bsp.max.queue.size` | 배치 처리 전에 큐에 담을 수 있는 최대 스팬 수이다. | `2048` |
| `otel.bsp.max.export.batch.size` | 배치 하나로 내보내는 최대 스팬 수이다. | `512` |
| `otel.bsp.export.timeout` | 데이터 내보내기에 허용하는 최대 시간이다(밀리초). | `30000` |

[샘플러](/docs/languages/java/sdk/#sampler) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `otel.traces.sampler` | 사용할 샘플러이다. 알려진 값은 `always_on`, `always_off`, `traceidratio`, `parentbased_always_on`, `parentbased_always_off`, `parentbased_traceidratio`, `jaeger_remote` 등이다. **[1]** | `parentbased_always_on` |
| `otel.traces.sampler.arg` | 구성한 트레이서가 지원하는 경우 전달하는 인자이다. 예를 들면 비율이 있다. | |

**[1]**: 알려진 샘플러와 아티팩트는 다음과 같다(아티팩트 좌표는 [샘플러](/docs/languages/java/sdk/#sampler) 참고).

- `always_on`은 `AlwaysOnSampler`를 구성한다.
- `always_off`는 `AlwaysOffSampler`를 구성한다.
- `traceidratio`는 `TraceIdRatioBased`를 구성한다. `otel.traces.sampler.arg`로 비율을 설정한다.
- `parentbased_always_on`은 `ParentBased(root=AlwaysOnSampler)`를 구성한다.
- `parentbased_always_off`는 `ParentBased(root=AlwaysOffSampler)`를 구성한다.
- `parentbased_traceidratio`는 `ParentBased(root=TraceIdRatioBased)`를 구성한다. `otel.traces.sampler.arg`로 비율을 설정한다.
- `jaeger_remote`는 `JaegerRemoteSampler`를 구성한다. `otel.traces.sampler.arg`는 [명세](/docs/specs/otel/configuration/sdk-environment-variables/#general-sdk-configuration)에 설명한 인자를 쉼표로 구분한 목록이다.

[스팬 제한](/docs/languages/java/sdk/#spanlimits) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------- |
| `otel.span.attribute.value.length.limit` | 스팬 속성 값의 최대 길이이다. `otel.attribute.value.length.limit`보다 우선한다. | 제한 없음 |
| `otel.span.attribute.count.limit` | 스팬당 최대 속성 수이다. `otel.attribute.count.limit`보다 우선한다. | `128` |
| `otel.span.event.count.limit` | 스팬당 최대 이벤트 수이다. | `128` |
| `otel.span.link.count.limit` | 스팬당 최대 링크 수이다. | `128` |

#### 속성: 메트릭

[주기적 메트릭 리더](/docs/languages/java/sdk/#metricreader) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ----------------------------- | ------------------------------------------------------------------------ | ------- |
| `otel.metric.export.interval` | 두 번의 내보내기 시도 시작 사이의 간격이다(밀리초). | `60000` |

이그젬플러(exemplar) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------------------ | ------------------------------------------------------------------------------------ | ------------- |
| `otel.metrics.exemplar.filter` | 이그젬플러 샘플링 필터이다. `ALWAYS_OFF`, `ALWAYS_ON`, `TRACE_BASED` 중 하나이다. | `TRACE_BASED` |

카디널리티 제한 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------- |
| `otel.java.metrics.cardinality.limit` | 설정하면 카디널리티 제한을 구성한다. 값은 메트릭당 서로 다른 데이터 포인트의 최대 수를 정한다. | `2000` |

#### 속성: 로그

`otel.logs.exporter`로 지정한 익스포터와 짝을 이루는 [로그 레코드 프로세서](/docs/languages/java/sdk/#logrecordprocessor) 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| --------------------------------- | --------------------------------------------------------------------- | ------- |
| `otel.blrp.schedule.delay` | 연속한 두 번의 내보내기 사이 간격이다(밀리초). | `1000` |
| `otel.blrp.max.queue.size` | 배치 처리 전에 큐에 담을 수 있는 최대 로그 레코드 수이다. | `2048` |
| `otel.blrp.max.export.batch.size` | 배치 하나로 내보내는 최대 로그 레코드 수이다. | `512` |
| `otel.blrp.export.timeout` | 데이터 내보내기에 허용하는 최대 시간이다(밀리초). | `30000` |

<a id="properties-exporters"></a>

#### 속성: 익스포터

익스포터를 설정하는 속성은 다음과 같다.

| 시스템 속성 | 용도 | 기본값 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `otel.traces.exporter` | 스팬 익스포터를 쉼표로 구분한 목록이다. 알려진 값은 `otlp`, `zipkin`, `console`, `logging-otlp`, `none` 등이다. **[1]** | `otlp` |
| `otel.metrics.exporter` | 메트릭 익스포터를 쉼표로 구분한 목록이다. 알려진 값은 `otlp`, `prometheus`, `console`, `none` 등이다. **[1]** | `otlp` |
| `otel.logs.exporter` | 로그 레코드 익스포터를 쉼표로 구분한 목록이다. 알려진 값은 `otlp`, `console`, `logging-otlp`, `none` 등이다. **[1]** | `otlp` |
| `otel.java.exporter.memory_mode` | `reusable_data`이면 (지원하는 익스포터에서) 재사용 메모리 모드를 활성화해 메모리 할당을 줄인다. 알려진 값은 `reusable_data`, `immutable_data` 등이다. **[2]** | `reusable_data` |

**[1]**: 알려진 익스포터와 아티팩트는 다음과 같다(익스포터 아티팩트 좌표는 [스팬 익스포터](/docs/languages/java/sdk/#spanexporter), [메트릭 익스포터](/docs/languages/java/sdk/#metricexporter), [로그 익스포터](/docs/languages/java/sdk/#logrecordexporter) 참고).

- `otlp`는 `OtlpHttp{Signal}Exporter` / `OtlpGrpc{Signal}Exporter`를 구성한다.
- `zipkin`은 `ZipkinSpanExporter`를 구성한다.
- `console`은 `LoggingSpanExporter`, `LoggingMetricExporter`, `SystemOutLogRecordExporter`를 구성한다.
- `logging-otlp`는 `OtlpJsonLogging{Signal}Exporter`를 구성한다.
- `experimental-otlp/stdout`은 `OtlpStdout{Signal}Exporter`를 구성한다(이 옵션은 실험적이며 변경되거나 제거될 수 있다).

**[2]**: `otel.java.exporter.memory_mode=reusable_data`를 따르는 익스포터는 `OtlpGrpc{Signal}Exporter`, `OtlpHttp{Signal}Exporter`, `OtlpStdout{Signal}Exporter`, `PrometheusHttpServer`이다.

`otlp` 스팬, 메트릭, 로그 익스포터 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `otel.{signal}.exporter=otlp` | {signal}에 OpenTelemetry 익스포터를 선택한다. | |
| `otel.exporter.otlp.protocol` | OTLP 트레이스, 메트릭, 로그 요청에 사용할 전송 프로토콜이다. 옵션은 `grpc`, `http/protobuf` 등이다. | `grpc` **[1]** |
| `otel.exporter.otlp.{signal}.protocol` | OTLP {signal} 요청에 사용할 전송 프로토콜이다. 옵션은 `grpc`, `http/protobuf` 등이다. | `grpc` **[1]** |
| `otel.exporter.otlp.endpoint` | 모든 OTLP 트레이스, 메트릭, 로그를 보낼 엔드포인트이다. 보통 OpenTelemetry 컬렉터(Collector)의 주소이다. TLS 사용 여부에 따라 스킴이 `http` 또는 `https`인 URL이어야 한다. | 프로토콜이 `grpc`이면 `http://localhost:4317`, 프로토콜이 `http/protobuf`이면 `http://localhost:4318`이다. |
| `otel.exporter.otlp.{signal}.endpoint` | OTLP {signal}을 보낼 엔드포인트이다. 보통 OpenTelemetry 컬렉터의 주소이다. TLS 사용 여부에 따라 스킴이 `http` 또는 `https`인 URL이어야 한다. 프로토콜이 `http/protobuf`이면 경로에 버전과 시그널을 붙여야 한다(예: `v1/traces`, `v1/metrics`, `v1/logs`). | 프로토콜이 `grpc`이면 `http://localhost:4317`, 프로토콜이 `http/protobuf`이면 `http://localhost:4318/v1/{signal}`이다. |
| `otel.exporter.otlp.certificate` | OTLP 트레이스, 메트릭, 로그 서버의 TLS 자격 증명을 검증할 때 사용할 신뢰할 수 있는 인증서 파일의 경로이다. 파일에는 PEM 형식의 X.509 인증서가 하나 이상 있어야 한다. | 호스트 플랫폼의 신뢰할 수 있는 루트 인증서를 사용한다. |
| `otel.exporter.otlp.{signal}.certificate` | OTLP {signal} 서버의 TLS 자격 증명을 검증할 때 사용할 신뢰할 수 있는 인증서 파일의 경로이다. 파일에는 PEM 형식의 X.509 인증서가 하나 이상 있어야 한다. | 호스트 플랫폼의 신뢰할 수 있는 루트 인증서를 사용한다 |
| `otel.exporter.otlp.client.key` | OTLP 트레이스, 메트릭, 로그 클라이언트의 TLS 자격 증명을 검증할 때 사용할 클라이언트 개인 키 파일의 경로이다. 파일에는 PKCS8 PEM 형식의 개인 키 하나가 있어야 한다. | 클라이언트 키 파일을 사용하지 않는다. |
| `otel.exporter.otlp.{signal}.client.key` | OTLP {signal} 클라이언트의 TLS 자격 증명을 검증할 때 사용할 클라이언트 개인 키 파일의 경로이다. 파일에는 PKCS8 PEM 형식의 개인 키 하나가 있어야 한다. | 클라이언트 키 파일을 사용하지 않는다. |
| `otel.exporter.otlp.client.certificate` | OTLP 트레이스, 메트릭, 로그 클라이언트의 TLS 자격 증명을 검증할 때 사용할 신뢰할 수 있는 인증서 파일의 경로이다. 파일에는 PEM 형식의 X.509 인증서가 하나 이상 있어야 한다. | 체인 파일을 사용하지 않는다. |
| `otel.exporter.otlp.{signal}.client.certificate` | OTLP {signal} 서버의 TLS 자격 증명을 검증할 때 사용할 신뢰할 수 있는 인증서 파일의 경로이다. 파일에는 PEM 형식의 X.509 인증서가 하나 이상 있어야 한다. | 체인 파일을 사용하지 않는다. |
| `otel.exporter.otlp.headers` | OTLP 트레이스, 메트릭, 로그 요청에 요청 헤더로 전달할 키-값 쌍이며 쉼표로 구분한다. | |
| `otel.exporter.otlp.{signal}.headers` | OTLP {signal} 요청에 요청 헤더로 전달할 키-값 쌍이며 쉼표로 구분한다. | |
| `otel.exporter.otlp.compression` | OTLP 트레이스, 메트릭, 로그 요청에 사용할 압축 방식이다. 옵션은 `gzip` 등이다. | 압축을 사용하지 않는다. |
| `otel.exporter.otlp.{signal}.compression` | OTLP {signal} 요청에 사용할 압축 방식이다. 옵션은 `gzip` 등이다. | 압축을 사용하지 않는다. |
| `otel.exporter.otlp.timeout` | 각 OTLP 트레이스, 메트릭, 로그 배치를 보낼 때 허용하는 최대 대기 시간이다(밀리초). | `10000` |
| `otel.exporter.otlp.{signal}.timeout` | 각 OTLP {signal} 배치를 보낼 때 허용하는 최대 대기 시간이다(밀리초). | `10000` |
| `otel.exporter.otlp.metrics.temporality.preference` | 선호하는 출력 집계 시간성(temporality)이다. 옵션은 `DELTA`, `LOWMEMORY`, `CUMULATIVE` 등이다. `CUMULATIVE`이면 모든 측정 도구가 누적 시간성을 사용한다. `DELTA`이면 카운터(동기·비동기)와 히스토그램은 델타, up down counter(동기·비동기)는 누적이 된다. `LOWMEMORY`이면 동기 카운터와 히스토그램은 델타, 비동기 카운터와 up down counter(동기·비동기)는 누적이 된다. | `CUMULATIVE` |
| `otel.exporter.otlp.metrics.default.histogram.aggregation` | 선호하는 기본 히스토그램 집계이다. 옵션은 `BASE2_EXPONENTIAL_BUCKET_HISTOGRAM`, `EXPLICIT_BUCKET_HISTOGRAM` 등이다. | `EXPLICIT_BUCKET_HISTOGRAM` |
| `otel.java.exporter.otlp.retry.disabled` | `false`이면 일시적 오류가 발생할 때 재시도한다. **[2]** | `false` |

**참고:** 텍스트 자리표시자 `{signal}`은 지원하는 [OpenTelemetry 시그널](/docs/concepts/signals/)을 가리킨다. 유효한 값은 `traces`, `metrics`, `logs` 등이다. 시그널별 구성이 일반 구성보다 우선한다. 예를 들어 `otel.exporter.otlp.endpoint`와 `otel.exporter.otlp.traces.endpoint`를 모두 설정하면 후자가 우선한다.

**[1]**: OpenTelemetry Java 에이전트 2.x와 OpenTelemetry Spring Boot 스타터는 기본적으로 `http/protobuf`를 사용한다.

**[2]**: [OTLP](/docs/specs/otlp/#otlpgrpc-response)는 [일시적](/docs/specs/otel/protocol/exporter/#retry) 오류를 재시도 전략으로 처리하도록 요구한다. 재시도를 활성화하면 재시도 가능한 gRPC 상태 코드는 지터를 적용한 지수 백오프 알고리즘으로 재시도한다. `RetryPolicy`의 세부 옵션은 [프로그래밍 방식 사용자 정의](#programmatic-customization)로만 바꿀 수 있다.

`zipkin` 스팬 익스포터 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ------------------------------- | ---------------------------------------------------------- | ------------------------------------ |
| `otel.traces.exporter=zipkin` | Zipkin 익스포터를 선택한다 | |
| `otel.exporter.zipkin.endpoint` | 접속할 Zipkin 엔드포인트이다. HTTP만 지원한다. | `http://localhost:9411/api/v2/spans` |

`prometheus` 메트릭 익스포터 속성은 다음과 같다.

| 시스템 속성 | 설명 | 기본값 |
| ---------------------------------- | ------------------------------------------------------------ | --------- |
| `otel.metrics.exporter=prometheus` | Prometheus 익스포터를 선택한다 | |
| `otel.exporter.prometheus.port` | prometheus 메트릭 서버를 바인딩할 로컬 포트이다. | `9464` |
| `otel.exporter.prometheus.host` | prometheus 메트릭 서버를 바인딩할 로컬 주소이다. | `0.0.0.0` |

<a id="programmatic-customization"></a>

#### 프로그래밍 방식 사용자 정의

프로그래밍 방식 사용자 정의는 [프로그래밍 방식 구성](#programmatic-configuration)으로 [지원하는 속성](#environment-variables-and-system-properties)을 보완하는 훅(hook)을 제공한다.

[Spring 스타터](/docs/zero-code/java/spring-boot-starter/)를 사용한다면 [Spring 스타터 프로그래밍 방식 구성](/docs/zero-code/java/spring-boot-starter/sdk-configuration/#programmatic-configuration)도 참고한다.

<?code-excerpt "src/main/java/otel/CustomizedAutoConfiguredSdk.java"?>
```java
package otel;

import io.opentelemetry.sdk.OpenTelemetrySdk;
import io.opentelemetry.sdk.autoconfigure.AutoConfiguredOpenTelemetrySdk;
import java.util.Collections;

public class CustomizedAutoConfiguredSdk {
  public static OpenTelemetrySdk autoconfiguredSdk() {
    return AutoConfiguredOpenTelemetrySdk.builder()
        // 선택적으로 TextMapPropagator를 사용자 정의한다.
        .addPropagatorCustomizer((textMapPropagator, configProperties) -> textMapPropagator)
        // 선택적으로 Resource를 사용자 정의한다.
        .addResourceCustomizer((resource, configProperties) -> resource)
        // 선택적으로 Sampler를 사용자 정의한다.
        .addSamplerCustomizer((sampler, configProperties) -> sampler)
        // 선택적으로 SpanExporter를 사용자 정의한다.
        .addSpanExporterCustomizer((spanExporter, configProperties) -> spanExporter)
        // 선택적으로 SpanProcessor를 사용자 정의한다.
        .addSpanProcessorCustomizer((spanProcessor, configProperties) -> spanProcessor)
        // 선택적으로 추가 속성을 제공한다.
        .addPropertiesSupplier(Collections::emptyMap)
        // 선택적으로 ConfigProperties를 사용자 정의한다.
        .addPropertiesCustomizer(configProperties -> Collections.emptyMap())
        // 선택적으로 SdkTracerProviderBuilder를 사용자 정의한다.
        .addTracerProviderCustomizer((builder, configProperties) -> builder)
        // 선택적으로 SdkMeterProviderBuilder를 사용자 정의한다.
        .addMeterProviderCustomizer((builder, configProperties) -> builder)
        // 선택적으로 MetricExporter를 사용자 정의한다.
        .addMetricExporterCustomizer((metricExporter, configProperties) -> metricExporter)
        // 선택적으로 MetricReader를 사용자 정의한다.
        .addMetricReaderCustomizer((metricReader, configProperties) -> metricReader)
        // 선택적으로 SdkLoggerProviderBuilder를 사용자 정의한다.
        .addLoggerProviderCustomizer((builder, configProperties) -> builder)
        // 선택적으로 LogRecordExporter를 사용자 정의한다.
        .addLogRecordExporterCustomizer((logRecordExporter, configProperties) -> logRecordExporter)
        // 선택적으로 LogRecordProcessor를 사용자 정의한다.
        .addLogRecordProcessorCustomizer((processor, configProperties) -> processor)
        .build()
        .getOpenTelemetrySdk();
  }
}
```

<a id="spi-service-provider-interface"></a>

#### SPI (Service provider interface)

[SPI](https://docs.oracle.com/javase/tutorial/sound/SPI-intro.html)(아티팩트 `io.opentelemetry:opentelemetry-sdk-extension-autoconfigure-spi:1.69.1`)는 SDK 자동 구성을 SDK에 내장된 컴포넌트 너머로 확장한다.

다음 절에서는 사용할 수 있는 SPI를 설명한다. SPI별 절은 다음 내용을 담는다.

- 간단한 설명과 Javadoc 타입 레퍼런스 링크.
- 사용할 수 있는 내장 구현과 `opentelemetry-java-contrib` 구현의 표.
- 사용자 정의 구현의 간단한 예제.

<a id="resourceprovider"></a>

##### ResourceProvider

[ResourceProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/ResourceProvider.html)는 자동 구성되는 [리소스](/docs/languages/java/sdk/#resource)에 정보를 추가한다.

SDK에 내장되어 있거나 `opentelemetry-java-contrib`에서 커뮤니티가 관리하는 `ResourceProvider`는 다음과 같다.

| 클래스 | 아티팩트 | 설명 |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `io.opentelemetry.sdk.autoconfigure.internal.EnvironmentResourceProvider` | `io.opentelemetry:opentelemetry-sdk-extension-autoconfigure:1.69.1` | `OTEL_SERVICE_NAME`과 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수를 바탕으로 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.ContainerResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | 컨테이너 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.HostResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | 호스트 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.HostIdResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | 호스트 ID 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.ManifestResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | jar 매니페스트를 바탕으로 서비스 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.OsResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | OS 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.ProcessResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | 프로세스 리소스 속성을 제공한다. |
| `io.opentelemetry.instrumentation.resources.ProcessRuntimeResourceProvider` | `io.opentelemetry.instrumentation:opentelemetry-resources:2.34.0-alpha` | 프로세스 런타임 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.gcp.resource.GCPResourceProvider` | `io.opentelemetry.contrib:opentelemetry-gcp-resources:1.63.0-alpha` | GCP 런타임 환경 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.aws.resource.BeanstalkResourceProvider` | `io.opentelemetry.contrib:opentelemetry-aws-resources:1.63.0-alpha` | AWS beanstalk 런타임 환경 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.aws.resource.Ec2ResourceProvider` | `io.opentelemetry.contrib:opentelemetry-aws-resources:1.63.0-alpha` | AWS ec2 런타임 환경 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.aws.resource.EcsResourceProvider` | `io.opentelemetry.contrib:opentelemetry-aws-resources:1.63.0-alpha` | AWS ecs 런타임 환경 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.aws.resource.EksResourceProvider` | `io.opentelemetry.contrib:opentelemetry-aws-resources:1.63.0-alpha` | AWS eks 런타임 환경 리소스 속성을 제공한다. |
| `io.opentelemetry.contrib.aws.resource.LambdaResourceProvider` | `io.opentelemetry.contrib:opentelemetry-aws-resources:1.63.0-alpha` | AWS lambda 런타임 환경 리소스 속성을 제공한다. |

리소스 자동 구성에 참여하려면 `ResourceProvider` 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomResourceProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.ResourceProvider;
import io.opentelemetry.sdk.resources.Resource;

public class CustomResourceProvider implements ResourceProvider {

  @Override
  public Resource createResource(ConfigProperties config) {
    // 리소스에 정보를 추가하기 위해 호출되는 콜백이다.
    return Resource.builder().put("my.custom.resource.attribute", "abc123").build();
  }

  @Override
  public int order() {
    // 선택적으로 호출 순서에 영향을 준다.
    return 0;
  }
}
```

##### AutoConfigurationCustomizerProvider

자동 구성되는 다양한 SDK 컴포넌트를 사용자 정의하려면 [AutoConfigurationCustomizerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/AutoConfigurationCustomizerProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomizerProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.AutoConfigurationCustomizer;
import io.opentelemetry.sdk.autoconfigure.spi.AutoConfigurationCustomizerProvider;
import java.util.Collections;

public class CustomizerProvider implements AutoConfigurationCustomizerProvider {

  @Override
  public void customize(AutoConfigurationCustomizer customizer) {
    // 선택적으로 TextMapPropagator를 사용자 정의한다.
    customizer.addPropagatorCustomizer((textMapPropagator, configProperties) -> textMapPropagator);
    // 선택적으로 Resource를 사용자 정의한다.
    customizer.addResourceCustomizer((resource, configProperties) -> resource);
    // 선택적으로 Sampler를 사용자 정의한다.
    customizer.addSamplerCustomizer((sampler, configProperties) -> sampler);
    // 선택적으로 SpanExporter를 사용자 정의한다.
    customizer.addSpanExporterCustomizer((spanExporter, configProperties) -> spanExporter);
    // 선택적으로 SpanProcessor를 사용자 정의한다.
    customizer.addSpanProcessorCustomizer((spanProcessor, configProperties) -> spanProcessor);
    // 선택적으로 추가 속성을 제공한다.
    customizer.addPropertiesSupplier(Collections::emptyMap);
    // 선택적으로 ConfigProperties를 사용자 정의한다.
    customizer.addPropertiesCustomizer(configProperties -> Collections.emptyMap());
    // 선택적으로 SdkTracerProviderBuilder를 사용자 정의한다.
    customizer.addTracerProviderCustomizer((builder, configProperties) -> builder);
    // 선택적으로 SdkMeterProviderBuilder를 사용자 정의한다.
    customizer.addMeterProviderCustomizer((builder, configProperties) -> builder);
    // 선택적으로 MetricExporter를 사용자 정의한다.
    customizer.addMetricExporterCustomizer((metricExporter, configProperties) -> metricExporter);
    // 선택적으로 MetricReader를 사용자 정의한다.
    customizer.addMetricReaderCustomizer((metricReader, configProperties) -> metricReader);
    // 선택적으로 SdkLoggerProviderBuilder를 사용자 정의한다.
    customizer.addLoggerProviderCustomizer((builder, configProperties) -> builder);
    // 선택적으로 LogRecordExporter를 사용자 정의한다.
    customizer.addLogRecordExporterCustomizer((exporter, configProperties) -> exporter);
    // 선택적으로 LogRecordProcessor를 사용자 정의한다.
    customizer.addLogRecordProcessorCustomizer((processor, configProperties) -> processor);
  }

  @Override
  public int order() {
    // 선택적으로 호출 순서에 영향을 준다.
    return 0;
  }
}
```

##### ConfigurableSpanExporterProvider

사용자 정의 스팬 익스포터가 자동 구성에 참여하게 하려면 [ConfigurableSpanExporterProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/traces/ConfigurableSpanExporterProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomSpanExporterProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.traces.ConfigurableSpanExporterProvider;
import io.opentelemetry.sdk.trace.export.SpanExporter;

public class CustomSpanExporterProvider implements ConfigurableSpanExporterProvider {

  @Override
  public SpanExporter createExporter(ConfigProperties config) {
    // OTEL_TRACES_EXPORTER에 getName() 값이 포함되면 호출되는 콜백이다.
    return new CustomSpanExporter();
  }

  @Override
  public String getName() {
    return "custom-exporter";
  }
}
```

##### ConfigurableMetricExporterProvider

사용자 정의 메트릭 익스포터가 자동 구성에 참여하게 하려면 [ConfigurableMetricExporterProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/metrics/ConfigurableMetricExporterProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomMetricExporterProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.metrics.ConfigurableMetricExporterProvider;
import io.opentelemetry.sdk.metrics.export.MetricExporter;

public class CustomMetricExporterProvider implements ConfigurableMetricExporterProvider {

  @Override
  public MetricExporter createExporter(ConfigProperties config) {
    // OTEL_METRICS_EXPORTER에 getName() 값이 포함되면 호출되는 콜백이다.
    return new CustomMetricExporter();
  }

  @Override
  public String getName() {
    return "custom-exporter";
  }
}
```

##### ConfigurableLogRecordExporterProvider

사용자 정의 로그 레코드 익스포터가 자동 구성에 참여하게 하려면 [ConfigurableLogRecordExporterProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/logs/ConfigurableLogRecordExporterProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomLogRecordExporterProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.logs.ConfigurableLogRecordExporterProvider;
import io.opentelemetry.sdk.logs.export.LogRecordExporter;

public class CustomLogRecordExporterProvider implements ConfigurableLogRecordExporterProvider {

  @Override
  public LogRecordExporter createExporter(ConfigProperties config) {
    // OTEL_LOGS_EXPORTER에 getName() 값이 포함되면 호출되는 콜백이다.
    return new CustomLogRecordExporter();
  }

  @Override
  public String getName() {
    return "custom-exporter";
  }
}
```

##### ConfigurableSamplerProvider

사용자 정의 샘플러가 자동 구성에 참여하게 하려면 [ConfigurableSamplerProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/traces/ConfigurableSamplerProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomSamplerProvider.java"?>
```java
package otel;

import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.traces.ConfigurableSamplerProvider;
import io.opentelemetry.sdk.trace.samplers.Sampler;

public class CustomSamplerProvider implements ConfigurableSamplerProvider {

  @Override
  public Sampler createSampler(ConfigProperties config) {
    // OTEL_TRACES_SAMPLER가 getName() 값으로 설정되면 호출되는 콜백이다.
    return new CustomSampler();
  }

  @Override
  public String getName() {
    return "custom-sampler";
  }
}
```

##### ConfigurablePropagatorProvider

사용자 정의 전파자가 자동 구성에 참여하게 하려면 [ConfigurablePropagatorProvider](https://www.javadoc.io/doc/io.opentelemetry/opentelemetry-sdk-extension-autoconfigure-spi/latest/io/opentelemetry/sdk/autoconfigure/spi/ConfigurablePropagatorProvider.html) 인터페이스를 구현한다. 예를 들면 다음과 같다.

<?code-excerpt "src/main/java/otel/CustomTextMapPropagatorProvider.java"?>
```java
package otel;

import io.opentelemetry.context.propagation.TextMapPropagator;
import io.opentelemetry.sdk.autoconfigure.spi.ConfigProperties;
import io.opentelemetry.sdk.autoconfigure.spi.ConfigurablePropagatorProvider;

public class CustomTextMapPropagatorProvider implements ConfigurablePropagatorProvider {
  @Override
  public TextMapPropagator getPropagator(ConfigProperties config) {
    // OTEL_PROPAGATORS에 getName() 값이 포함되면 호출되는 콜백이다.
    return new CustomTextMapPropagator();
  }

  @Override
  public String getName() {
    return "custom-propagator";
  }
}
```

<a id="declarative-configuration"></a>

### 선언적 구성

선언적 구성은 현재 개발 중이다. [opentelemetry-configuration](https://github.com/open-telemetry/opentelemetry-configuration)과 [선언적 구성](/docs/specs/otel/configuration/#declarative-configuration)에 설명한 대로 YAML 파일 기반 구성을 지원한다.

사용하려면 `io.opentelemetry:opentelemetry-sdk-extension-incubator:1.69.1-alpha`를 포함하고, 아래 표에 설명한 대로 구성 파일 경로를 지정한다.

| 시스템 속성 | 용도 | 기본값 |
| ------------------------------- | --------------------------------------- | ------- |
| `otel.experimental.config.file` | SDK 구성 파일의 경로이다. | 설정 안 됨 |

:::caution
구성 파일을 지정하면 [환경 변수와 시스템 속성](#environment-variables-and-system-properties)은 무시되고, [프로그래밍 방식 사용자 정의](#programmatic-customization)와 [SPI](#spi-service-provider-interface)는 건너뛴다. SDK 구성은 파일 내용만으로 결정된다.
:::

자세한 내용은 다음 자료를 참고한다.

- [사용 문서](https://github.com/open-telemetry/opentelemetry-java/tree/main/sdk-extensions/declarative-config)
- [Java 에이전트를 사용하는 예제](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/javaagent-declarative-configuration)
- [Java 에이전트를 사용하지 않는 예제](https://github.com/open-telemetry/opentelemetry-java-examples/tree/main/declarative-configuration)
