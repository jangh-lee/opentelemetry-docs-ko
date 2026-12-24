---
title: Checkout 서비스
sidebar:
  label: Checkout
---

이 서비스는 사용자의 결제 주문을 처리한다. checkout 서비스는 주문을 처리하려고 다른 여러 서비스를 호출한다. OpenTelemetry Go 컴파일 타임 계측 도구인 `otelc`로 컴파일 시점에 계측한다.

[Checkout 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/checkout/)

## 계측 방식

이 서비스는 OpenTelemetry Go 컴파일 타임 계측 도구인 [`otelc`](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation)로 Go 애플리케이션을 컴파일 시점에 계측하는 방법을 보여 준다. 데모의 또 다른 Go 서비스는 [Product Catalog 서비스](/docs/demo/services/product-catalog/)다. 이 서비스는 OpenTelemetry SDK를 직접 설정하므로, 두 서비스를 합치면 Go의 두 계측 방식인 `otelc`와 수동 SDK 초기화를 모두 볼 수 있다.

Checkout 서비스의 Dockerfile은 `go build` 대신 `go tool otelc go build`로 바이너리를 빌드한다. 컴파일 시점에 `otelc`는 다음을 수행한다.

- OpenTelemetry SDK를 초기화하고 프로세스가 종료될 때 셧다운한다. 서비스에는 `initTracerProvider`, `initMeterProvider`, `initLoggerProvider`나 리소스 설정 코드가 없고, 지연 호출하는 `Shutdown()`도 없다.
- gRPC 서버와 클라이언트, `net/http` 클라이언트를 계측한다.
- Go 런타임 메트릭을 등록한다.
- `log/slog` 출력에 트레이스 ID와 스팬 ID를 추가한다.

`otelc`는 서비스의 `go.mod`에 `tool` 의존성으로 선언되어 있다. 계측은 `OTEL_EXPORTER_OTLP_ENDPOINT` 같은 표준 `OTEL_*` 환경 변수로 구성한다.

`otelc`가 대신하지 않는 코드는 서비스에 남아 있다. 사용자 정의 스팬을 만들고 속성과 이벤트를 추가하는 OpenTelemetry API 호출과 [로그](#logs)에서 설명하는 로그 브리지다.

## 트레이스

### gRPC와 HTTP 계측하기

gRPC 서버, 나가는 gRPC 클라이언트, 나가는 HTTP 클라이언트에는 계측 코드가 필요 없다. `otelc`가 컴파일 시점에 계측하므로, 서버와 클라이언트는 OpenTelemetry 옵션이나 래퍼 없이 생성한다.

```go
srv := grpc.NewServer()
```

```go
svc.httpClient = &http.Client{}
```

### OpenTelemetry API로 스팬 생성하기

`otelc`로 계측해도 직접 스팬을 만들 수 있다. 서비스는 전역 트레이서 프로바이더에서 트레이서를 가져오며, 이 프로바이더는 `otelc`가 프로세스 시작 시 설정한다.

```go
tracer = otel.Tracer("checkout")
```

그런 다음 `tracer.Start`로 스팬을 생성한다. 서비스는 이 방식으로 `prepareOrderItemsAndShippingQuoteFromCart` 스팬과 Kafka 프로듀서 스팬을 만든다.

```go
ctx, span := tracer.Start(ctx, "prepareOrderItemsAndShippingQuoteFromCart")
defer span.End()
```

Kafka 프로듀서는 `otelc`가 계측하지 않는다. 서비스는 프로듀서 스팬을 직접 만들고, 전역 전파자(propagator)를 사용해 Kafka 메시지 헤더에 트레이스 컨텍스트를 직접 주입한다.

### 스팬에 속성 추가하기

계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬을 가져올 수 있다.

```go
span := trace.SpanFromContext(ctx)
```

스팬에 속성을 추가하려면 스팬 객체의 `SetAttributes`를 사용한다. `PlaceOrder` 함수에서는 스팬에 여러 속성을 추가한다.

```go
span.SetAttributes(
    attribute.String("demo.order.id", orderID.String()),
    attribute.Float64("demo.shipping.amount", shippingCostFloat),
    attribute.Float64("demo.order.amount", totalPriceFloat),
    attribute.Int("demo.order.items.count", len(prep.orderItems)),
    shippingTrackingAttribute,
)
```

### 스팬 이벤트 추가하기

스팬 이벤트를 추가하려면 스팬 객체의 `AddEvent`를 사용한다. `PlaceOrder` 함수에서는 여러 스팬 이벤트를 추가한다. 일부 이벤트에는 추가 속성이 있고, 일부에는 없다.

속성 없이 스팬 이벤트를 추가하는 예시는 다음과 같다.

```go
span.AddEvent("prepared")
```

추가 속성과 함께 스팬 이벤트를 추가하는 예시는 다음과 같다.

```go
span.AddEvent("charged",
    trace.WithAttributes(attribute.String("demo.payment.transaction.id", txID)))
```

## 메트릭

서비스에는 메트릭 설정 코드가 없다. `otelc`가 컴파일 시점에 미터 프로바이더를 초기화하고 Go 런타임 메트릭을 등록하므로, 서비스는 `runtime.Start()`나 `MeterProvider.Shutdown()`을 호출하지 않는다.

<a id="logs"></a>

## 로그

로그를 OpenTelemetry 컬렉터로 보내는 방법은 두 가지다.

- 컬렉터로 직접 보내기
- 파일이나 `stdout`을 거쳐 보내기

두 방식의 사용법은 [수동 계측](/docs/languages/go/instrumentation/) 문서의 [로그](/docs/languages/go/instrumentation/#logs) 섹션에서 설명한다.

Checkout 서비스는 로그를 컬렉터로 직접 보낸다. 로그 브리지를 사용해 로그를 전송하며, 이 브리지는 구조화된 로그를 출력하는 `slog` 로깅 패키지와 연결된다.

`otelc`를 사용해도 로그 브리지는 여전히 필요하다. `otelc`의 `log/slog` 계측은 로그 출력에 트레이스 ID와 스팬 ID를 추가할 뿐, 로그를 OTLP로 내보내지 않는다. [opentelemetry-go-compile-instrumentation#1414](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation/issues/1414)를 참고한다.

### 로깅 기능

로그는 `slog` 패키지를 사용해 구조화된 형식으로 출력한다.

먼저 로거를 초기화한다.

```go
logger *slog.Logger
logger = otelslog.NewLogger("checkout")
slog.SetDefault(logger)
```

로거로 보내기 전에 `fmt.Sprintf`로 출력 형식을 만드는 점에 유의한다.

```go
logger.Info(fmt.Sprintf("starting to listen on tcp: %q", lis.Addr().String()))
logger.Error(fmt.Sprintf("Failed to write message: %+v", err))
```

`slog`를 사용하면 출력에 추가 속성을 붙일 수 있다는 장점이 있다. 다음 예시는 주문 ID, 배송비, 총액, 사용자 ID 같은 몇 가지 속성을 붙인다. 이렇게 하면 로그 출력의 일부로 이 값들을 보고 파싱할 수 있으며, Grafana에서 별도 열로 보기도 쉬워진다.

```go
logger.LogAttrs(
    ctx,
    slog.LevelInfo,
    fmt.Sprintf(
        "Order placed: %s, %d distinct items, total %.2f %s in %d ms",
        orderID.String(),
        len(prep.orderItems),
        totalPriceFloat,
        req.UserCurrency,
        time.Since(start).Milliseconds(),
    ),
    slog.String("demo.order.id", orderID.String()),
    slog.Float64("demo.shipping.amount", shippingCostFloat),
    slog.Float64("demo.order.amount", totalPriceFloat),
    slog.Int("demo.order.items.count", len(prep.orderItems)),
    slog.String("demo.shipping.tracking.id", shippingTrackingID),
    slog.String("user.id", req.UserId),
)
```

## 구성

Checkout 서비스는 호출하는 서비스의 주소 외에, flagd와 Kafka에 연결하기 위해 다음 환경 변수를 읽는다.

### flagd

| 변수 | 기본값 | 설명 |
| ------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------ |
| `FLAGD_PROTOCOL` | `grpc` | 기능 플래그 평가에 사용하는 프로토콜: `grpc`는 flagd gRPC 프로바이더를, `ofrep`은 flagd의 OFREP 엔드포인트를 사용한다. |
| `FLAGD_HOST` | `localhost` | flagd의 호스트 이름이며 두 프로토콜에서 모두 사용한다. Docker Compose는 `flagd`로 설정한다. |
| `FLAGD_PORT` | `8013` | `FLAGD_HOST`의 flagd gRPC 엔드포인트 포트. `FLAGD_PROTOCOL`이 `grpc`일 때 사용한다. |
| `FLAGD_OFREP_PORT` | `8016` | `FLAGD_HOST`의 flagd OFREP 엔드포인트 포트. `FLAGD_PROTOCOL`이 `ofrep`일 때 사용한다. |

지원하지 않는 `FLAGD_PROTOCOL` 값을 지정하면 서비스가 시작에 실패한다.

### Kafka

| 변수 | 기본값 | 설명 |
| ------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `KAFKA_ADDR` | | Kafka 브로커 주소. 설정하지 않으면 주문을 Kafka에 발행하지 않는다. |
| `KAFKA_TOPIC` | `orders` | 주문 메시지를 발행하는 토픽. |
| `KAFKA_SECURITY_PROTOCOL` | `PLAINTEXT` | `PLAINTEXT`, `SSL`, `SASL_PLAINTEXT`, `SASL_SSL` 중 하나. `SSL`과 `SASL_SSL`은 TLS를, `SASL_PLAINTEXT`와 `SASL_SSL`은 SASL을 활성화한다. |
| `KAFKA_SASL_MECHANISM` | `PLAIN` | `PLAIN`, `SCRAM-SHA-256`, `SCRAM-SHA-512` 중 하나. `SASL_PLAINTEXT` 또는 `SASL_SSL`에서만 사용한다. |
| `KAFKA_SASL_USERNAME` | | SASL 사용자 이름. `SASL_PLAINTEXT` 또는 `SASL_SSL`에서 필수다. |
| `KAFKA_SASL_PASSWORD` | | SASL 비밀번호. `SASL_PLAINTEXT` 또는 `SASL_SSL`에서 필수다. |

Docker Compose는 전체 배포에서만 `compose.full.yaml` 파일을 통해 이 변수들을 Checkout 서비스에 전달한다. 최소 배포에서는 `KAFKA_ADDR`가 설정되지 않으므로 서비스가 주문을 Kafka에 발행하지 않는다.

Kafka 설정은 `KAFKA_ADDR`가 설정되어 서비스가 시작할 때 Kafka 프로듀서를 생성하는 경우에만 검증한다.

- 지원하지 않는 `KAFKA_SECURITY_PROTOCOL` 값을 지정하면 서비스가 시작에 실패한다.
- `SASL_PLAINTEXT` 또는 `SASL_SSL`에서 지원하지 않는 `KAFKA_SASL_MECHANISM` 값을 지정하거나 사용자 이름 또는 비밀번호가 없어도 서비스가 시작에 실패한다.
- `PLAINTEXT` 또는 `SSL`에서는 `KAFKA_SASL_*` 변수를 무시한다.

`SSL`과 `SASL_SSL`에서 서비스는 시스템 신뢰 저장소를 기준으로 브로커 인증서를 검증한다. 사설 인증 기관(CA)이 발급한 인증서를 쓰는 브로커에 연결하려면 해당 CA를 Checkout 서비스 컨테이너의 신뢰 저장소에 추가한다.
