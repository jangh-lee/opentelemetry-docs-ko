---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [Rust용 익스포터 목록](/ecosystem/registry/?component=exporter&language=rust)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry Rust 익스포터와 설정 방법을 다룬다.

## OTLP 엔드포인트

트레이스 데이터를 OTLP 엔드포인트([컬렉터](/docs/collector/)나 Jaeger 등)로 보내려면 [opentelemetry-otlp](https://crates.io/crates/opentelemetry-otlp) 같은 익스포터 크레이트를 사용한다.

예를 들어 새 의존성을 추가해 [시작하기](/docs/languages/rust/getting-started/)의 주사위 서버를 수정할 수 있다.

```toml
[dependencies]
opentelemetry-otlp = { version = "0.28.0", features = ["grpc-tonic"] }
```

다음으로 `dice_server.rs`의 `init_tracer_provider`를 수정해 익스포터가 OTLP 엔드포인트를 가리키도록 구성한다.

```rust
use std::convert::Infallible;
use std::net::SocketAddr;
use std::sync::OnceLock;

use http_body_util::Full;
use hyper::{Method, Request, Response, body::Bytes, server::conn::http1, service::service_fn};
use hyper_util::rt::TokioIo;
use opentelemetry::global::{self, BoxedTracer};
use opentelemetry::trace::{Span, SpanKind, Status, Tracer};
use opentelemetry_otlp::SpanExporter;
use opentelemetry_sdk::{Resource, propagation::TraceContextPropagator, trace::SdkTracerProvider};
use rand::Rng;
use tokio::net::TcpListener;

// ...

fn init_tracer_provider() -> SdkTracerProvider {
    let exporter = SpanExporter::builder()
        .with_tonic()
        .build()
        .expect("Failed to create span exporter");
    let provider = SdkTracerProvider::builder()
        .with_resource(Resource::builder().with_service_name("dice_server").build())
        .with_batch_exporter(exporter)
        .build();
    global::set_text_map_propagator(TraceContextPropagator::new());
    global::set_tracer_provider(provider.clone());
    provider
}
```

OTLP 익스포터를 빠르게 시험해 보려면 도커 컨테이너에서 Jaeger를 실행한다. Jaeger는 OTLP를 네이티브로 지원하므로 웹 UI(`16686`)와 OTLP gRPC 엔드포인트(`4317`)만 노출하면 된다.

```shell
docker run -d --rm --name jaeger \
  -p 16686:16686 \
  -p 4317:4317 \
  jaegertracing/jaeger:latest
```

기본적으로 OTLP 익스포터는 `http://localhost:4317`로 데이터를 보낸다. 이는 위에서 Jaeger가 노출한 OTLP gRPC 엔드포인트와 일치하므로 엔드포인트를 추가로 구성할 필요가 없다.

[http://localhost:8080/rolldice](http://localhost:8080/rolldice)에 요청을 보낸 다음 Jaeger에서 트레이스를 확인한다.

1. [http://localhost:16686](http://localhost:16686)을 열고 새로 고친다.
2. **Service** 드롭다운에서 `dice_server`를 선택한다.
3. **Find Traces**를 클릭한다.

트레이스를 클릭하면 트레이스 상세 보기가 열리며, 스팬 계층 구조와 타이밍이 간트 차트로 표시된다.

다 마쳤으면 Jaeger 컨테이너를 중지한다.

```shell
docker stop jaeger
```
