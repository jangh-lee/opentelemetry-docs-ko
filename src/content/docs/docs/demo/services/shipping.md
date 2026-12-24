---
title: Shipping 서비스
sidebar:
  label: Shipping
---

이 서비스는 Checkout 서비스의 요청을 받아 가격과 추적 정보를 포함한 배송 정보를 제공한다.

Shipping 서비스는 [Actix Web](https://actix.rs/), 로그용 [Tracing](https://tracing.rs/), OpenTelemetry 라이브러리로 빌드한다. 그 밖의 모든 하위 의존성은 `Cargo.toml`에 포함되어 있다.

사용하는 프레임워크와 런타임에 따라 [Rust 문서](/docs/languages/rust/)를 함께 참고할 수 있다. 비동기 스팬 예시는 견적 요청에서, 동기 스팬 예시는 추적 ID에서 볼 수 있다.

[Shipping 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/shipping/)

## 계측

OpenTelemetry SDK는 `telemetry_conf` 파일에서 구성한다.

`get_resource()` 함수는 기본 리소스 감지기에 `OS`와 `Process` 감지기를 더해 Resource를 생성하도록 구현되어 있다.

```rust
fn get_resource() -> Resource {
    let detectors: Vec<Box<dyn ResourceDetector>> = vec![
        Box::new(OsResourceDetector),
        Box::new(ProcessResourceDetector),
    ];

    Resource::builder().with_detectors(&detectors).build()
}
```

`get_resource()`가 있으면 모든 프로바이더 초기화에서 이 함수를 여러 번 호출할 수 있다.

### Tracer Provider 초기화하기

```rust
fn init_tracer_provider() {
    global::set_text_map_propagator(TraceContextPropagator::new());

    let tracer_provider = opentelemetry_sdk::trace::SdkTracerProvider::builder()
        .with_resource(get_resource())
        .with_batch_exporter(
            opentelemetry_otlp::SpanExporter::builder()
                .with_tonic()
                .build()
                .expect("Failed to initialize tracing provider"),
        )
        .build();

    global::set_tracer_provider(tracer_provider);
}
```

### Meter Provider 초기화하기

```rust
fn init_meter_provider() -> opentelemetry_sdk::metrics::SdkMeterProvider {
    let meter_provider = opentelemetry_sdk::metrics::SdkMeterProvider::builder()
        .with_resource(get_resource())
        .with_periodic_exporter(
            opentelemetry_otlp::MetricExporter::builder()
                .with_temporality(opentelemetry_sdk::metrics::Temporality::Delta)
                .with_tonic()
                .build()
                .expect("Failed to initialize metric exporter"),
        )
        .build();
    global::set_meter_provider(meter_provider.clone());

    meter_provider
}
```

<a id="initializing-logger-provider"></a>

### Logger Provider 초기화하기

로그의 경우 Shipping 서비스는 Tracing을 사용하므로, `OpenTelemetryTracingBridge`로 tracing crate의 로그를 OpenTelemetry로 연결한다.

```rust
fn init_logger_provider() {
    let logger_provider = opentelemetry_sdk::logs::SdkLoggerProvider::builder()
        .with_resource(get_resource())
        .with_batch_exporter(
            opentelemetry_otlp::LogExporter::builder()
                .with_tonic()
                .build()
                .expect("Failed to initialize logger provider"),
        )
        .build();

    let otel_layer = OpenTelemetryTracingBridge::new(&logger_provider);
    let filter_otel = EnvFilter::new("info");
    let otel_layer = otel_layer.with_filter(filter_otel);

    tracing_subscriber::registry().with(otel_layer).init();
}
```

### 계측 초기화

트레이스, 메트릭, 로그의 프로바이더를 초기화하는 함수를 정의한 뒤 공개 함수 `init_otel()`을 만든다.

```rust
pub fn init_otel() -> Result<()> {
    init_logger_provider();
    init_tracer_provider();
    init_meter_provider();
    Ok(())
}
```

이 함수는 모든 초기화 함수를 호출하고, 모두 정상적으로 시작하면 `OK(())`를 반환한다.

그런 다음 `main`에서 `init_otel()` 함수를 호출한다.

```rust
#[actix_web::main]
async fn main() -> std::io::Result<()> {
    match init_otel() {
        Ok(_) => {
            info!("Successfully configured OTel");
        }
        Err(err) => {
            panic!("Couldn't start OTel: {0}", err);
        }
    };

    [...]

}
```

### 계측 구성

프로바이더를 구성하고 초기화했으므로, Shipping은 [`opentelemetry-instrumentation-actix-web` crate](https://crates.io/crates/opentelemetry-instrumentation-actix-web)를 사용해 서버 측과 클라이언트 측 구성에서 애플리케이션을 계측한다.

#### 서버 측

요청을 받을 때 트레이스와 메트릭이 자동으로 생성되도록 서버를 `RequestTracing`과 `RequestMetrics`로 감싼다.

```rust
HttpServer::new(|| {
    App::new()
        .wrap(RequestTracing::new())
        .wrap(RequestMetrics::default())
        .service(get_quote)
        .service(ship_order)
})
```

#### 클라이언트 측

다른 서비스에 요청을 보낼 때는 호출에 `trace_request()`를 추가한다.

```rust
let mut response = client
    .post(quote_service_addr)
    .trace_request()
    .send_json(&reqbody)
    .await
    .map_err(|err| anyhow::anyhow!("Failed to call quote service: {err}"))?;
```

### 수동 계측

`opentelemetry-instrumentation-actix-web` crate를 사용하면 앞 섹션에서 설명한 명령을 추가해 서버 측과 클라이언트 측을 계측할 수 있다.

데모에서는 자동 생성된 스팬을 직접 보강하는 방법과 애플리케이션에서 수동 메트릭을 만드는 방법도 보여 준다.

#### 수동 스팬

다음 코드 조각에서는 현재 활성 스팬에 스팬 이벤트와 스팬 속성을 추가해 보강한다.

```rust
Ok(get_active_span(|span| {
    let q = create_quote_from_float(f);
    span.add_event(
        "Received Quote".to_string(),
        vec![KeyValue::new("app.shipping.cost.total", format!("{}", q))],
    );
    span.set_attribute(KeyValue::new("app.shipping.cost.total", format!("{}", q)));
    q
}))
```

#### 수동 메트릭

배송 요청에 담긴 품목 수를 세는 사용자 정의 메트릭 카운터를 생성한다.

```rust
let meter = global::meter("otel_demo.shipping.quote");
let counter = meter.u64_counter("app.shipping.items_count").build();
counter.add(count as u64, &[]);
```

### 로그

Shipping 서비스는 Tracing을 로그 인터페이스로 사용하므로, `opentelemetry-appender-tracing` crate로 Tracing 로그를 OpenTelemetry 로그로 연결한다.

이 appender는 [로거 프로바이더 초기화](#initializing-logger-provider) 과정에서 다음 두 줄로 이미 구성했다.

```rust
let otel_layer = OpenTelemetryTracingBridge::new(&logger_provider);
tracing_subscriber::registry().with(otel_layer).init();
```

이렇게 구성하면 다음과 같이 평소처럼 Tracing을 사용할 수 있다.

```rust
info!(
    name = "SendingQuoteValue",
    quote.dollars = quote.dollars,
    quote.cents = quote.cents,
    message = "Sending Quote"
);
```

`opentelemetry-appender-tracing` crate가 로그 항목에 OpenTelemetry 컨텍스트를 추가하며, 최종적으로 내보내는 로그에는 구성한 모든 리소스 속성과 `TraceContext` 정보가 담긴다.
