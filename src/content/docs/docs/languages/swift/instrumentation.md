---
title: 계측
description: OpenTelemetry Swift의 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

## 준비

[OpenTelemetry Swift](https://github.com/open-telemetry/opentelemetry-swift/blob/cc8fff2d3e72171d559f1d9a4a13d87b0f55427f/Sources/OpenTelemetryApi/OpenTelemetry.swift)는 기본 구성에서는 제한된 기능만 제공한다. 더 유용하게 사용하려면 몇 가지 구성이 필요하다.

기본으로 등록된 `TracerProvider`와 `MetricProvider`에는 익스포터가 구성되어 있지 않다. 필요에 따라 사용할 수 있는 [익스포터](https://github.com/open-telemetry/opentelemetry-swift/tree/main/Sources/Exporters)가 여러 개 있다. 아래에서는 [컬렉터](/docs/collector/)로 데이터를 보낼 때 사용할 수 있는 OTLP 익스포터의 구성을 살펴본다.

```swift
import GRPC
import OpenTelemetryApi
import OpenTelemetrySdk
import OpenTelemetryProtocolExporter


// OtlpTraceExporter를 초기화한다
let otlpConfiguration = OtlpConfiguration(timeout: OtlpConfiguration.DefaultTimeoutInterval)

let grpcChannel = ClientConnection.usingPlatformAppropriateTLS(for: MultiThreadedEventLoopGroup(numberOfThreads:1))
                                                  .connect(host: <collector host>, port: <collector port>)

let traceExporter = OtlpTraceExporter(channel: grpcChannel,
                                      config: otlpConfiguration)

// 만든 otlp 트레이스 익스포터로 Tracer Provider를 만들어 등록한다
OpenTelemetry.registerTracerProvider(tracerProvider: TracerProviderBuilder()
                                                      .add(spanProcessor:SimpleSpanProcessor(spanExporter: traceExporter))
                                                      .with(resource: Resource())
                                                      .build())
```

OtlpMetricExporter도 비슷한 패턴을 사용한다.

```swift
// otlpConfiguration과 grpcChannel은 재사용할 수 있다
OpenTelemetry.registerMeterProvider(meterProvider: MeterProviderBuilder()
            .with(processor: MetricProcessorSdk())
            .with(exporter: OtlpMetricExporter(channel: channel, config: otlpConfiguration))
            .with(resource: Resource())
            .build())
```

MeterProvider와 TracerProvider를 구성한 뒤에 초기화하는 모든 계측은 이 OTLP 익스포터로 내보낸다.

## 트레이스

### 트레이서 얻기

트레이싱을 하려면 트레이서가 필요하다. 트레이서는 트레이서 프로바이더에서 가져오며 스팬 생성을 담당한다. 트레이서 프로바이더는 위에서 정의하고 등록한 대로 OpenTelemetry가 관리한다. 트레이서를 만들려면 계측 이름이 필요하고, 버전은 선택 사항이다.

```swift
let  tracer = OpenTelemetry.instance.tracerProvider.get(instrumentationName: "instrumentation-library-name", instrumentationVersion: "1.0.0")
```

### 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)은 작업 또는 연산의 단위를 나타낸다. 스팬은 트레이스를 구성하는 기본 요소다. 스팬을 만들려면 트레이서에 연결된 스팬 빌더를 사용한다.

```swift
let span = tracer.spanBuilder(spanName: "\(name)").startSpan()
...
span.end()
```

스팬을 끝내려면 반드시 `end()`를 호출해야 한다.

### 중첩 스팬 만들기

스팬은 작업 간의 관계를 구성하는 데 사용한다. 아래는 스팬 간의 관계를 직접 구성하는 예시다.

아래에서는 `parent()`가 `child()`를 호출하며, 두 메서드의 스팬을 직접 연결하는 방법을 보여준다.

```swift
func parent() {
  let parentSpan = someTracer.spanBuilder(spanName: "parent span").startSpan()
  child(span: parentSpan)
  parentSpan.end()
}

func child(parentSpan: Span) {
let childSpan = someTracer.spanBuilder(spanName: "child span")
                             .setParent(parentSpan)
                             .startSpan()
  // do work
  childSpan.end()
}
```

`activeSpan`을 사용하면 부모-자식 관계가 자동으로 연결된다.

```swift
func parent() {
  let parentSpan = someTracer.spanBuilder(spanName: "parent span")
                      .setActive(true) // automatically sets context
                      .startSpan()
  child()
  parentSpan.end()
}

func child() {
  let childSpan = someTracer.spanBuilder(spanName: "child span")
                             .startSpan() //automatically captures `active span` as parent
  // do work
  childSpan.end()
}
```

### 현재 스팬 가져오기

현재(활성) 스팬으로 무언가를 하면 유용할 때가 있다. 코드의 임의 지점에서 현재 스팬에 접근하는 방법은 다음과 같다.

```swift
let currentSpan = OpenTelemetry.instance.contextProvider.activeSpan
```

### 스팬 속성

스팬에 추가 속성을 붙일 수도 있다. 모든 스팬에는 트레이서 프로바이더에 연결된 `Resource` 속성이 자동으로 붙는다. Opentelemetry-swift SDK는 `SDKResourceExtension` 계측에서 이미 공통 속성의 계측을 제공한다. 이 예시에서는 네트워크 요청에 대한 스팬이 기존 [시맨틱 컨벤션](/docs/specs/semconv/general/trace/)을 사용해 요청의 세부 정보를 담는다.

```swift
let span = tracer.spanBuilder("/resource/path").startSpan()
span.setAttribute("http.method", "GET");
span.setAttribute("http.url", url.toString());
```

### 스팬 이벤트 만들기

스팬 이벤트는 스팬에 있는 구조화된 로그 메시지(또는 어노테이션)라고 생각할 수 있으며, 보통 스팬이 지속되는 동안의 의미 있는 특정 시점을 나타내는 데 사용한다.

```swift
let attributes = [
    "key" : AttributeValue.string("value"),
    "result" : AttributeValue.int(100)
]
span.addEvent(name: "computation complete", attributes: attributes)
```

### 스팬 상태 설정

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```swift
func myFunction() {
  let span = someTracer.spanBuilder(spanName: "my span").startSpan()
  defer {
    span.end()
  }
  guard let criticalData = get() else {
      span.status = .error(description: "something bad happened")
      return
  }
  // do something
}
```

### 스팬에 예외 기록

시맨틱 컨벤션은 예외를 기록하는 이벤트를 위한 특별한 구분을 제공한다.

```swift
let span = someTracer.spanBuilder(spanName: "my span").startSpan()
do {
  try throwingFunction()
} catch {
  span.addEvent(name: SemanticAttributes.exception.rawValue,
    attributes: [SemanticAttributes.exceptionType.rawValue: AttributeValue.string(String(describing: type(of: error))),
                 SemanticAttributes.exceptionEscaped.rawValue: AttributeValue.bool(false),
                 SemanticAttributes.exceptionMessage.rawValue: AttributeValue.string(error.localizedDescription)])
  })
  span.status = .error(description: error.localizedDescription)
}
span.end()
```

## 메트릭

메트릭 API와 SDK 문서는 아직 없다. [이 페이지를 편집](https://github.com/open-telemetry/opentelemetry.io/edit/main/content/en/docs/languages/swift/instrumentation.md)해 문서를 채우는 데 도움을 줄 수 있다.

## 로그

로그 API와 SDK는 현재 개발 중이다.

## SDK 구성

### 프로세서

OpenTelemetry-swift는 여러 가지 스팬 프로세서를 제공한다. `SimpleSpanProcessor`는 종료된 스팬을 즉시 익스포터로 전달하고, `BatchSpanProcessor`는 스팬을 배치로 묶어 한꺼번에 보낸다. `MultiSpanProcessor`를 사용하면 여러 스팬 프로세서를 동시에 활성화하도록 구성할 수 있다. 예를 들어 로거로 내보내는 `SimpleSpanProcessor`와 OpenTelemetry 컬렉터로 내보내는 `BatchSpanProcessor`를 만들 수 있다.

```swift
let otlpConfiguration = OtlpConfiguration(timeout: OtlpConfiguration.DefaultTimeoutInterval)

let grpcChannel = ClientConnection.usingPlatformAppropriateTLS(for: MultiThreadedEventLoopGroup(numberOfThreads:1))
                                                  .connect(host: <collector host>, port: <collector port>)

let traceExporter = OtlpTraceExporter(channel: grpcChannel
                                      config: otlpConfiguration)

// 만든 otlp 트레이스 익스포터로 Tracer Provider를 만들어 등록한다
OpenTelemetry.registerTracerProvider(tracerProvider: TracerProviderBuilder()
                                                      .add(spanProcessor:BatchSpanProcessor(spanExporter: traceExporter))
                                                      .add(spanProcessor:SimpleSpanProcessor(spanExporter: StdoutExporter))
                                                      .with(resource: Resource())
                                                      .build())
```

배치 스팬 프로세서는 다음을 비롯한 다양한 파라미터로 맞춤 설정할 수 있다.

### 익스포터

OpenTelemetry-Swift는 다음 익스포터를 제공한다.

- `InMemoryExporter`: 스팬 데이터를 메모리에 보관한다. 테스트와 디버깅에
  유용하다.
- `DatadogExporter`: OpenTelemetry 스팬 데이터를 Datadog 트레이스로, 스팬
  이벤트를 Datadog 로그로 변환한다.
- `JaegerExporter`: OpenTelemetry 스팬 데이터를 Jaeger 형식으로 변환해
  Jaeger 엔드포인트로 내보낸다.
- Persistence 익스포터: 기존 메트릭·트레이스 익스포터에 데이터 영속성을
  더하는 익스포터 데코레이터다.
- `PrometheusExporter`: 메트릭 데이터를 Prometheus 형식으로 변환해 Prometheus
  엔드포인트로 내보낸다.
- `StdoutExporter`: 스팬 데이터를 Stdout으로 내보낸다. 디버깅에 유용하다.
- `ZipkinTraceExporter`: 스팬 데이터를 Zipkin 형식으로 Zipkin 엔드포인트에
  내보낸다.
