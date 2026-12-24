---
title: 시작하기
---

이 페이지에서는 Rust에서 OpenTelemetry를 시작하는 방법을 설명한다.

간단한 Rust 애플리케이션을 계측해 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 콘솔로 내보내는 방법을 배운다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Rust](https://www.rust-lang.org/)
- [Cargo](https://doc.rust-lang.org/cargo/)

## 예제 애플리케이션

다음 예시는 기본적인 [hyper](https://hyper.rs/) 애플리케이션을 사용한다. hyper를 쓰지 않아도 괜찮다. OpenTelemetry Rust는 Actix Web, Tide 같은 다른 HTTP 구현과도 함께 쓸 수 있다. 지원하는 프레임워크용 라이브러리 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=rust)를 참고한다.

더 정교한 예시는 [예시](https://github.com/open-telemetry/opentelemetry-rust/tree/main/examples)를 참고한다.

### 의존성

먼저 새 디렉터리에서 `cargo new dice_server`로 실행 파일 프로젝트를 만들고 `Cargo.toml` 파일에 다음 내용을 추가한다.

```toml
[package]
name = "dice_server"
version = "0.1.0"
edition = "2021"

[dependencies]
hyper = { version = "1", features = ["full"] }
tokio = { version = "1", features = ["full"] }
http-body-util = "0.1"
hyper-util = { version = "0.1", features = ["full"] }
rand = "0.9.0"
```

### HTTP 서버 만들고 실행하기

`main.rs`를 다음과 같이 수정한다.

```rust
use std::convert::Infallible;
use std::net::SocketAddr;

use http_body_util::Full;
use hyper::body::Bytes;
use hyper::server::conn::http1;
use hyper::service::service_fn;
use hyper::Method;
use hyper::{Request, Response};
use hyper_util::rt::TokioIo;
use rand::Rng;
use tokio::net::TcpListener;

async fn roll_dice(_: Request<hyper::body::Incoming>) -> Result<Response<Full<Bytes>>, Infallible> {
    let random_number = rand::rng().random_range(1..=6);
    Ok(Response::new(Full::new(Bytes::from(
        random_number.to_string(),
    ))))
}

async fn handle(req: Request<hyper::body::Incoming>) -> Result<Response<Full<Bytes>>, Infallible> {
    match (req.method(), req.uri().path()) {
        (&Method::GET, "/rolldice") => roll_dice(req).await,
        _ => Ok(Response::builder()
            .status(404)
            .body(Full::new(Bytes::from("Not Found")))
            .unwrap()),
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));

    let listener = TcpListener::bind(addr).await?;

    loop {
        let (stream, _) = listener.accept().await?;

        let io = TokioIo::new(stream);

        tokio::task::spawn(async move {
            if let Err(err) = http1::Builder::new()
                .serve_connection(io, service_fn(handle))
                .await
            {
                eprintln!("Error serving connection: {:?}", err);
            }
        });
    }
}
```

다음 명령으로 애플리케이션을 빌드하고 실행한 다음, 웹 브라우저에서
<http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

```console
$ cargo run
...
Listening on 127.0.0.1:8080
```

## 계측

이제 샘플 앱에 OpenTelemetry 계측을 추가하는 방법을 살펴본다. 자신의 애플리케이션을 사용해도 따라 할 수 있지만 코드가 조금 다를 수 있다.

### 의존성 추가

`Cargo.toml`에 OpenTelemetry Rust SDK [`opentelemetry`](https://crates.io/crates/opentelemetry), OpenTelemetry Stdout 익스포터 [`opentelemetry-stdout`](https://crates.io/crates/opentelemetry-stdout), 로그용 [`opentelemetry-appender-tracing`](https://crates.io/crates/opentelemetry-appender-tracing) 브리지 의존성을 추가한다.

```toml
opentelemetry = { version = "0.28.0", features = ["metrics"] }
opentelemetry_sdk = { version = "0.28.0", features = ["trace", "metrics", "logs"] }
opentelemetry-stdout = { version = "0.28.0", features = ["trace", "metrics", "logs"] }
opentelemetry-appender-tracing = "0.28.0"
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["registry", "env-filter"] }
```

### 계측을 마친 전체 애플리케이션

`main.rs`를 다음의 전체 계측 버전으로 바꾼다. 아래 절에서는 각 시그널이 무엇을 추가하는지 설명한다.

```rust
use std::convert::Infallible;
use std::net::SocketAddr;
use std::sync::OnceLock;

use http_body_util::Full;
use hyper::body::Bytes;
use hyper::server::conn::http1;
use hyper::service::service_fn;
use hyper::Method;
use hyper::{Request, Response};
use hyper_util::rt::TokioIo;
use opentelemetry::global::{self, BoxedTracer};
use opentelemetry::trace::{Span, SpanKind, Status, Tracer};
use opentelemetry::KeyValue;
use opentelemetry_appender_tracing::layer::OpenTelemetryTracingBridge;
use opentelemetry_sdk::logs::SdkLoggerProvider;
use opentelemetry_sdk::metrics::SdkMeterProvider;
use opentelemetry_sdk::trace::SdkTracerProvider;
use opentelemetry_stdout::{LogExporter, MetricExporter, SpanExporter};
use rand::Rng;
use tokio::net::TcpListener;
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::util::SubscriberInitExt;

// --- 메트릭: 요청 간에 재사용하도록 카운터를 한 번만 저장한다 ---
static ROLL_COUNTER: OnceLock<opentelemetry::metrics::Counter<u64>> = OnceLock::new();

fn get_roll_counter() -> &'static opentelemetry::metrics::Counter<u64> {
    ROLL_COUNTER.get_or_init(|| {
        global::meter("dice_server")
            .u64_counter("dice.rolls")
            .with_description("The number of rolls by roll value")
            .build()
    })
}

// --- Application handlers ---
async fn roll_dice(_: Request<hyper::body::Incoming>) -> Result<Response<Full<Bytes>>, Infallible> {
    let random_number = rand::rng().random_range(1..=6);

    // 메트릭: 주사위를 굴릴 때마다 기록한다
    get_roll_counter().add(1, &[KeyValue::new("roll.value", random_number as i64)]);

    // 로그: tracing 브리지로 구조화된 로그 이벤트를 내보낸다
    tracing::info!(name: "roll_dice", roll.value = random_number, message = "Player rolled the dice");

    Ok(Response::new(Full::new(Bytes::from(
        random_number.to_string(),
    ))))
}

async fn handle(req: Request<hyper::body::Incoming>) -> Result<Response<Full<Bytes>>, Infallible> {
    // 트레이스: 들어오는 요청마다 서버 스팬을 만든다
    let tracer = get_tracer();
    let mut span = tracer
        .span_builder(format!("{} {}", req.method(), req.uri().path()))
        .with_kind(SpanKind::Server)
        .start(tracer);

    match (req.method(), req.uri().path()) {
        (&Method::GET, "/rolldice") => roll_dice(req).await,
        _ => {
            span.set_status(Status::Ok);
            Ok(Response::builder()
                .status(404)
                .body(Full::new(Bytes::from("Not Found")))
                .unwrap())
        }
    }
}

// --- 트레이스: 전역 트레이서 접근자 ---
fn get_tracer() -> &'static BoxedTracer {
    static TRACER: OnceLock<BoxedTracer> = OnceLock::new();
    TRACER.get_or_init(|| global::tracer("dice_server"))
}

// --- Provider initialization ---
fn init_tracer_provider() -> SdkTracerProvider {
    let provider = SdkTracerProvider::builder()
        .with_simple_exporter(SpanExporter::default())
        .build();
    global::set_tracer_provider(provider.clone());
    provider
}

fn init_meter_provider() -> SdkMeterProvider {
    let provider = SdkMeterProvider::builder()
        .with_periodic_exporter(MetricExporter::default())
        .build();
    global::set_meter_provider(provider.clone());
    provider
}

fn init_logger_provider() -> SdkLoggerProvider {
    SdkLoggerProvider::builder()
        .with_simple_exporter(LogExporter::default())
        .build()
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let addr = SocketAddr::from(([127, 0, 0, 1], 8080));

    // 프로바이더를 초기화하고 종료할 때를 위해 보관한다
    let tracer_provider = init_tracer_provider();
    let meter_provider = init_meter_provider();
    let logger_provider = init_logger_provider();

    // 로그: tracing::info! 등이 OTel로 가도록 tracing 브리지를 연결한다
    let otel_layer = OpenTelemetryTracingBridge::new(&logger_provider);
    tracing_subscriber::registry()
        .with(otel_layer)
        .init();

    let listener = TcpListener::bind(addr).await?;
    tracing::info!("Listening on {addr}");

    loop {
        tokio::select! {
            Ok((stream, _)) = listener.accept() => {
                let io = TokioIo::new(stream);
                tokio::task::spawn(async move {
                    if let Err(err) = http1::Builder::new()
                        .serve_connection(io, service_fn(handle))
                        .await
                    {
                        eprintln!("Error serving connection: {:?}", err);
                    }
                });
            }
            _ = tokio::signal::ctrl_c() => {
                break;
            }
        }
    }

    // 종료하기 전에 모든 프로바이더를 플러시하고 종료한다
    if let Err(err) = tracer_provider.shutdown() {
        eprintln!("Error shutting down tracer provider: {err:?}");
    }
    if let Err(err) = meter_provider.shutdown() {
        eprintln!("Error shutting down meter provider: {err:?}");
    }
    if let Err(err) = logger_provider.shutdown() {
        eprintln!("Error shutting down logger provider: {err:?}");
    }

    Ok(())
}
```

서버를 시작한다.

```sh
$ cargo run
...
Listening on 127.0.0.1:8080
```

### 트레이스

트레이싱은 `handle()`에 추가한다. 들어오는 HTTP 요청마다 전역 프로바이더에서 가져온 `Tracer`로 **서버 스팬**을 만든다.

```rust
let mut span = tracer
    .span_builder(format!("{} {}", req.method(), req.uri().path()))
    .with_kind(SpanKind::Server)
    .start(tracer);
```

`init_tracer_provider()`는 stdout 익스포터를 사용하는 `SdkTracerProvider`를 만들어 전역으로 설정한 뒤 반환한다. 그러면 `main()`이 종료할 때 `.shutdown()`을 호출할 수 있다.

<http://localhost:8080/rolldice>에 요청을 보내면 콘솔에 출력된 스팬을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```text
Spans
Resource
         ->  telemetry.sdk.version=String(Static("0.28.0"))
         ->  service.name=String(Static("unknown_service"))
         ->  telemetry.sdk.language=String(Static("rust"))
         ->  telemetry.sdk.name=String(Static("opentelemetry"))
Span #0
        Instrumentation Scope
                Name         : "dice_server"

        Name        : GET /rolldice
        TraceId     : 9f03de7cf14780bd54b95d7095332107
        SpanId      : 9faed88b3f9ed699
        TraceFlags  : TraceFlags(1)
        ParentSpanId: 0000000000000000
        Kind        : Server
        Start time: 2025-03-11 00:47:26.687497
        End time: 2025-03-11 00:47:26.687653
        Status: Unset
```

</details>

### 메트릭

`dice.rolls`라는 `u64_counter`는 (`OnceLock`으로) 한 번만 생성하고 `roll_dice()`에서 증가시킨다.

```rust
get_roll_counter().add(1, &[KeyValue::new("roll.value", random_number as i64)]);
```

`init_meter_provider()`는 주기적 stdout 익스포터를 사용하는 `SdkMeterProvider`를 만든다. 잠시 후 카운터가 내보내지는 것을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```text
Metrics
Resource
         ->  service.name=String(Static("unknown_service"))
         ->  telemetry.sdk.language=String(Static("rust"))
         ->  telemetry.sdk.name=String(Static("opentelemetry"))
         ->  telemetry.sdk.version=String(Static("0.28.0"))
Metric #0
        Instrumentation Scope
                Name         : "dice_server"

        Name        : dice.rolls
        Description : The number of rolls by roll value
        Unit        :
        Type        : Sum
              Value: 1
              Attributes:
                   ->  roll.value: Int(3)
              Value: 2
              Attributes:
                   ->  roll.value: Int(5)
```

</details>

### 로그

OpenTelemetry Rust는 최종 사용자용 로깅 API를 따로 제공하지 않는다. 대신 기존 Rust 로깅 프레임워크를 OpenTelemetry 데이터 모델에 연결(bridge)한다. 권장하는 방식은 [`tracing`](https://crates.io/crates/tracing) 크레이트를 [`opentelemetry-appender-tracing`](https://crates.io/crates/opentelemetry-appender-tracing) 브리지와 함께 사용하는 것이다.

`init_logger_provider()`는 stdout 익스포터를 사용하는 `SdkLoggerProvider`를 만든다. `main()`에서는 `OpenTelemetryTracingBridge`를 `tracing_subscriber` 스택에 연결해, 모든 `tracing::info!`(또는 다른 레벨) 호출이 OTel 로그 파이프라인으로 전달되게 한다.

```rust
let otel_layer = OpenTelemetryTracingBridge::new(&logger_provider);
tracing_subscriber::registry()
    .with(otel_layer)
    .init();
```

`roll_dice()`에서는 구조화된 로그 이벤트를 내보낸다.

```rust
tracing::info!(name: "roll_dice", roll.value = random_number, message = "Player rolled the dice");
```

이제 스팬, 메트릭과 함께 로그 레코드도 콘솔에 보인다.

<details>
<summary>예시 출력 보기</summary>

```text
Logs
Resource
         ->  service.name=String(Static("unknown_service"))
         ->  telemetry.sdk.language=String(Static("rust"))
         ->  telemetry.sdk.name=String(Static("opentelemetry"))
         ->  telemetry.sdk.version=String(Static("0.28.0"))
Log #0
        Instrumentation Scope
                Name         : "dice_server"

        Timestamp   : 2025-03-11 00:47:26.687497
        Severity    : Info
        Body        : Player rolled the dice
        Attributes:
             ->  roll.value: Int(3)
```

</details>

## 다음 단계

더 알아보려면 다음을 참고한다.

- [API & SDK](https://docs.rs/opentelemetry) 레퍼런스를 참고한다
- 다른 [예시](https://github.com/open-telemetry/opentelemetry-rust/tree/main/examples)를 실행해 본다.
