---
title: 계측
description: OpenTelemetry C++ 계측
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

:::note
OpenTelemetry C++는 계측하려는 라이브러리의 소스 코드를 구할 수 없는 경우의 자동
계측을 지원하지 않는다.
:::

## 준비

[시작하기 가이드](/docs/languages/cpp/getting-started/)의 안내에 따라
OpenTelemetry C++를 빌드한다.

## 트레이스

### 트레이싱 초기화

```cpp
auto provider = opentelemetry::trace::Provider::GetTracerProvider();
auto tracer = provider->GetTracer("foo_library", "1.0.0");
```

첫 번째 단계에서 얻는 `TracerProvider`는 보통 OpenTelemetry C++ SDK가 제공하는
싱글턴 객체다. API 인터페이스의 구체적인 구현을 제공하는 데 사용된다. SDK를
사용하지 않으면 API가 아무 작업도 하지 않는(no-op) `TracerProvider` 기본 구현을
제공한다.

두 번째 단계에서 얻는 `Tracer`는 스팬을 만들고 시작하는 데 필요하다.

### 스팬 시작

```cpp
auto span = tracer->StartSpan("HandleRequest");
```

이 코드는 스팬을 만들고 이름을 `"HandleRequest"`로 설정하며 시작 시각을 현재
시각으로 설정한다. 스팬에 데이터를 더 담는 데 사용할 수 있는 다른 연산은 API
문서를 참고한다.

### 스팬을 활성으로 표시

```cpp
auto scope = tracer->WithActiveSpan(span);
```

이 코드는 스팬을 활성으로 표시하고 `Scope` 객체를 반환한다. scope 객체는 스팬이
얼마 동안 활성 상태인지 제어한다. 스팬은 scope 객체의 수명 동안 활성 상태를
유지한다.

활성 스팬 개념은 중요하다. 부모를 명시하지 않고 만드는 스팬은 현재 활성 스팬이
부모가 되기 때문이다. 부모가 없는 스팬을 루트 스팬이라고 한다.

### 중첩 스팬 만들기

```cpp
auto outer_span = tracer->StartSpan("Outer operation");
auto outer_scope = tracer->WithActiveSpan(outer_span);
{
    auto inner_span = tracer->StartSpan("Inner operation");
    auto inner_scope = tracer->WithActiveSpan(inner_span);
    // ... 내부 작업 수행
    inner_span->End();
}
// ... 외부 작업 수행
outer_span->End();
```

스팬은 중첩할 수 있으며 다른 스팬과 부모-자식 관계를 가진다. 어떤 스팬이 활성일
때 새로 만든 스팬은 활성 스팬의 trace ID와 다른 컨텍스트 속성을 상속받는다.

<a id="context-propagation"></a>

### 컨텍스트 전파

```cpp
// 전역 전파자를 설정한다
opentelemetry::context::propagation::GlobalTextMapPropagator::SetGlobalPropagator(
    nostd::shared_ptr<opentelemetry::context::propagation::TextMapPropagator>(
        new opentelemetry::trace::propagation::HttpTraceContext()));

// 전역 전파자 가져오기
HttpTextMapCarrier<opentelemetry::ext::http::client::Headers> carrier;
auto propagator =
    opentelemetry::context::propagation::GlobalTextMapPropagator::GetGlobalPropagator();

//inject context to headers
auto current_ctx = opentelemetry::context::RuntimeContext::GetCurrent();
propagator->Inject(carrier, current_ctx);

//Extract headers to context
auto current_ctx = opentelemetry::context::RuntimeContext::GetCurrent();
auto new_context = propagator->Extract(carrier, current_ctx);
auto remote_span = opentelemetry::trace::propagation::GetSpan(new_context);
```

`Context`에는 Span ID, Trace ID, 플래그를 포함한 현재 활성 스팬의 메타데이터가
담긴다. 컨텍스트 전파는 분산 트레이싱에서 이 Context를 서비스 경계 너머로, 흔히
HTTP 헤더를 통해 전달하는 중요한 메커니즘이다. OpenTelemetry는 W3C Trace Context
HTTP 헤더를 사용해 원격 서비스로 컨텍스트를 전파하는 텍스트 기반 방식을 제공한다.

### 더 읽을거리

- [트레이스 API](https://opentelemetry-cpp.readthedocs.io/en/latest/otel_docs/namespace_opentelemetry__trace.html)
- [트레이스 SDK](https://opentelemetry-cpp.readthedocs.io/en/latest/otel_docs/namespace_opentelemetry__sdk__trace.html)
- [간단한 메트릭 예제](https://github.com/open-telemetry/opentelemetry-cpp/tree/main/examples/metrics_simple)

## 메트릭

### 익스포터와 리더 초기화

익스포터와 리더를 초기화한다. 여기서는 기본적으로 stdout에 출력하는 OStream
익스포터를 초기화한다. 리더는 Aggregation Store에서 주기적으로 메트릭을 수집해
내보낸다.

```cpp
std::unique_ptr<opentelemetry::sdk::metrics::MetricExporter> exporter{new opentelemetry::exporters::OStreamMetricExporter};
std::unique_ptr<opentelemetry::sdk::metrics::MetricReader> reader{
    new opentelemetry::sdk::metrics::PeriodicExportingMetricReader(std::move(exporter), options)};
```

### 미터 프로바이더 초기화

MeterProvider를 초기화하고 리더를 추가한다. 이후 이를 사용해 Meter 객체를 얻는다.

```cpp
auto provider = std::shared_ptr<opentelemetry::metrics::MeterProvider>(new opentelemetry::sdk::metrics::MeterProvider());
auto p = std::static_pointer_cast<opentelemetry::sdk::metrics::MeterProvider>(provider);
p->AddMetricReader(std::move(reader));
```

### 카운터 만들기

Meter에서 Counter 측정 도구를 만들고 측정값을 기록한다. MeterProvider가 반환하는
모든 Meter 포인터는 같은 Meter를 가리킨다. 즉, Meter를 라이브러리 곳곳에 계속
넘기지 않아도 Meter가 서로 다른 함수에서 수집한 메트릭을 합칠 수 있다.

```cpp
auto meter = provider->GetMeter(name, "1.2.0");
auto double_counter = meter->CreateDoubleCounter(counter_name);
// 메트릭 값에 주석을 다는 레이블 집합 생성
std::map<std::string, std::string> labels = {{"key", "value"}};
auto labelkv = common::KeyValueIterableView<decltype(labels)>{labels};
double_counter->Add(val, labelkv);
```

### 히스토그램 만들기

미터에서 히스토그램 측정 도구를 만들고 측정값을 기록한다.

```cpp
auto meter = provider->GetMeter(name, "1.2.0");
auto histogram_counter = meter->CreateDoubleHistogram("histogram_name");
histogram_counter->Record(val, labelkv);
```

### 관찰 가능 카운터 만들기

미터에서 관찰 가능(observable) 카운터 측정 도구를 만들고 콜백을 추가한다. 콜백은
메트릭을 수집할 때 측정값을 기록하는 데 사용된다. 수집하는 동안에는 Instrument
객체를 유지해야 한다.

```cpp
auto meter = provider->GetMeter(name, "1.2.0");
auto counter = meter->CreateDoubleObservableCounter(counter_name);
counter->AddCallback(MeasurementFetcher::Fetcher, nullptr);
```

### 뷰 만들기

#### 카운터 측정 도구를 sum 집계에 매핑

Counter 측정 도구를 Sum 집계에 매핑하는 뷰를 만든다. 이 뷰를 프로바이더에
추가한다. 사용자 정의 집계 구성과 속성 프로세서를 추가하려는 것이 아니라면 뷰
생성은 선택 사항이다. Metrics SDK는 뷰가 없으면 측정 도구와 집계 사이의 기본
매핑으로 뷰를 만든다.

```cpp
std::unique_ptr<opentelemetry::sdk::metrics::InstrumentSelector> instrument_selector{
    new opentelemetry::sdk::metrics::InstrumentSelector(opentelemetry::sdk::metrics::InstrumentType::kCounter, "counter_name")};
std::unique_ptr<opentelemetry::sdk::metrics::MeterSelector> meter_selector{
    new opentelemetry::sdk::metrics::MeterSelector(name, version, schema)};
std::unique_ptr<opentelemetry::sdk::metrics::View> sum_view{
    new opentelemetry::sdk::metrics::View{name, "description", opentelemetry::sdk::metrics::AggregationType::kSum}};
p->AddView(std::move(instrument_selector), std::move(meter_selector), std::move(sum_view));
```

#### 히스토그램 측정 도구를 histogram 집계에 매핑

```cpp
std::unique_ptr<opentelemetry::sdk::metrics::InstrumentSelector> histogram_instrument_selector{
    new opentelemetry::sdk::metrics::InstrumentSelector(opentelemetry::sdk::metrics::InstrumentType::kHistogram, "histogram_name")};
std::unique_ptr<opentelemetry::sdk::metrics::MeterSelector> histogram_meter_selector{
    new opentelemetry::sdk::metrics::MeterSelector(name, version, schema)};
std::unique_ptr<opentelemetry::sdk::metrics::View> histogram_view{
    new opentelemetry::sdk::metrics::View{name, "description", opentelemetry::sdk::metrics::AggregationType::kHistogram}};
p->AddView(std::move(histogram_instrument_selector), std::move(histogram_meter_selector),
    std::move(histogram_view));
```

#### 관찰 가능 카운터 측정 도구를 sum 집계에 매핑

```cpp
std::unique_ptr<opentelemetry::sdk::metrics::InstrumentSelector> observable_instrument_selector{
    new opentelemetry::sdk::metrics::InstrumentSelector(opentelemetry::sdk::metrics::InstrumentType::kObservableCounter,
                                     "observable_counter_name")};
std::unique_ptr<opentelemetry::sdk::metrics::MeterSelector> observable_meter_selector{
  new opentelemetry::sdk::metrics::MeterSelector(name, version, schema)};
std::unique_ptr<opentelemetry::sdk::metrics::View> observable_sum_view{
  new opentelemetry::sdk::metrics::View{name, "description", opentelemetry::sdk::metrics::AggregationType::kSum}};
p->AddView(std::move(observable_instrument_selector), std::move(observable_meter_selector),
         std::move(observable_sum_view));
```

### 더 읽을거리

- [메트릭 API](https://opentelemetry-cpp.readthedocs.io/en/latest/otel_docs/namespace_opentelemetry__metrics.html#)
- [메트릭 SDK](https://opentelemetry-cpp.readthedocs.io/en/latest/otel_docs/namespace_opentelemetry__sdk__metrics.html)
- [간단한 메트릭 예제](https://github.com/open-telemetry/opentelemetry-cpp/tree/main/examples/metrics_simple)

## 로그

### 익스포터와 프로세서 초기화

익스포터와 프로세서를 초기화한다. 여기서는 기본적으로 로그 레코드를 stdout에
출력하는 OStream 익스포터를 초기화한다. 프로세서는 LogRecord가 익스포터에 도달하기
전에 내보낼 수 있는 표현으로 변환하는 일을 맡는다.

```cpp
auto exporter = opentelemetry::exporter::logs::OStreamLogRecordExporterFactory::Create();
auto processor =
    opentelemetry::sdk::logs::SimpleLogRecordProcessorFactory::Create(std::move(exporter));
```

### 로거 프로바이더 등록

`LoggerProviderFactory`로 `LoggerProvider`를 만들고 전역 프로바이더로 등록한다.
팩토리는 `unique_ptr`를 반환하지만 `SetLoggerProvider`는 `shared_ptr`를 받는다는
점에 유의한다. 프로바이더를 사용해 `Logger` 객체를 얻는다. 로그를 내보내는
컴포넌트를 식별할 수 있도록 로거에 이름을 지정할 수 있다.

```cpp
// LoggerProviderFactory::Create returns a unique_ptr;
// SetLoggerProvider에 넘기기 위해 shared_ptr로 감싼다
std::shared_ptr<opentelemetry::logs::LoggerProvider> provider(
    opentelemetry::sdk::logs::LoggerProviderFactory::Create(std::move(processor)));
opentelemetry::logs::Provider::SetLoggerProvider(provider);
auto logger = provider->GetLogger(name, "1.0.0");
```

### 로그 레코드 내보내기

얻은 로거를 사용해 구조화된 로그 레코드를 내보낸다. 지원하는 심각도 값은
`kTrace`, `kDebug`, `kInfo`, `kWarn`, `kError`, `kFatal`이다.

선택적으로 로그 레코드에 트레이스 컨텍스트를 덧붙일 수 있다. 스팬을 scope에
추가하고 그 scope 안에서 로그를 남기는 **암시적** 방법이나, trace ID, span ID,
플래그를 직접 전달하는 **명시적** 방법을 사용한다.

#### 활성 스팬 scope 사용

스팬을 scope에 추가해 현재 활성 런타임 컨텍스트를 설정하면, 그 scope 안에서
내보내는 로그 레코드에는 스팬 컨텍스트 메타데이터가 자동으로 붙는다.

```cpp
{
  auto span = get_tracer()->StartSpan("HandleRequest");
  auto scope = opentelemetry::trace::Scope{span};
  // 이 로그 레코드는 활성 scope에서
  // trace_id, span_id, trace_flags 등을 받는다
  logger->Info("Handling request");
}
```

#### 명시적 트레이스 컨텍스트 사용

트레이스 컨텍스트를 명시적으로 전달할 수도 있다.

```cpp
auto span = get_tracer()->StartSpan("HandleRequest");
auto ctx = span->GetContext();
logger->Info("Handling request", ctx.trace_id(), ctx.span_id(), ctx.trace_flags());
```

### 더 읽을거리

- [로그 API](/docs/specs/otel/logs/api/)
- [로그 SDK](/docs/specs/otel/logs/sdk/)
- [로그 샘플 예제](https://github.com/open-telemetry/opentelemetry-cpp/tree/main/examples/logs_simple)

## 다음 단계

[텔레메트리 데이터를 내보낼](/docs/languages/cpp/exporters/) 수 있도록 적절한
익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
