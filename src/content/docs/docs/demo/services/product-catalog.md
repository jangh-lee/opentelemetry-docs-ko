---
title: Product Catalog 서비스
sidebar:
  label: Product Catalog
---

이 서비스는 상품 정보를 반환한다. 모든 상품 조회, 특정 상품 검색, 개별 상품의 상세 정보 반환에 사용할 수 있다.

이 서비스는 아래에서 설명하는 대로 OpenTelemetry SDK를 직접 설정한다. 데모의 또 다른 Go 서비스는 [Checkout 서비스](/docs/demo/services/checkout/)다. Checkout 서비스는 대신 [`otelc`](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation)로 컴파일 시점에 계측하므로, 두 서비스를 합치면 Go의 두 계측 방식인 수동 SDK 초기화와 `otelc`를 모두 볼 수 있다.

[Product Catalog 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/product-catalog/)

## OpenTelemetry SDK 초기화

OpenTelemetry SDK는 `otel.go` 파일에서 코드로 직접 구성한다. `initOpenTelemetry` 함수는 전역 전파자(propagator)를 설정하고, 공유 리소스를 만들고, 트레이서, 미터, 로거 프로바이더를 초기화한다. 모든 프로바이더를 셧다운하는 함수 하나를 반환한다.

```go
func initOpenTelemetry(ctx context.Context) (func(context.Context) error, error) {
    var shutdownFuncs []func(context.Context) error
    shutdown := func(ctx context.Context) error {
        var err error
        for _, fn := range shutdownFuncs {
            err = errors.Join(err, fn(ctx))
        }
        return err
    }

    otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
        propagation.TraceContext{},
        propagation.Baggage{},
    ))

    res := initResource(ctx)

    tp, err := initTracerProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, tp.Shutdown)

    mp, err := initMeterProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, mp.Shutdown)

    lp, err := initLoggerProvider(ctx, res)
    if err != nil {
        return shutdown, err
    }
    shutdownFuncs = append(shutdownFuncs, lp.Shutdown)

    return shutdown, nil
}
```

모든 익스포터는 HTTP 기반 OTLP를 사용하며 표준 `OTEL_EXPORTER_OTLP_*` 환경 변수로 구성하므로, 서비스에는 엔드포인트나 프로토콜이 하드코딩되어 있지 않다.

### 리소스

리소스는 `OTEL_RESOURCE_ATTRIBUTES`와 `OTEL_SERVICE_NAME` 환경 변수, 그리고 텔레메트리 SDK, 컨테이너, 호스트, OS, 프로세스 리소스 감지기로 만든다. 모든 프로바이더가 같은 리소스를 공유한다.

```go
func initResource(ctx context.Context) *resource.Resource {
    res, err := resource.New(ctx,
        resource.WithFromEnv(),
        resource.WithTelemetrySDK(),
        resource.WithContainer(),
        resource.WithHost(),
        resource.WithOS(),
        resource.WithProcess(),
    )
    if err != nil {
        logger.Warn("Built partial OpenTelemetry resource", slog.Any("error", err))
    }
    if res == nil {
        res = resource.Default()
    }
    return res
}
```

### 셧다운

모든 텔레메트리가 내보내지도록 서비스를 종료할 때 프로바이더를 셧다운해야 한다. 이 서비스는 `initOpenTelemetry`가 반환한 셧다운 함수를 `main`의 지연 함수에서 호출한다.

```go
shutdownOTel, err := initOpenTelemetry(ctx)
if err != nil {
    logger.Error(fmt.Sprintf("Failed to initialize OpenTelemetry SDK: %v", err))
    os.Exit(1)
}
defer func() {
    if err := shutdownOTel(ctx); err != nil {
        logger.Error(fmt.Sprintf("Error shutting down OpenTelemetry SDK: %v", err))
    }
    logger.Info("Shutdown OpenTelemetry SDK")
}()
```

## 트레이스

### 트레이싱 초기화하기

트레이서 프로바이더는 `initTracerProvider` 함수가 생성하며, 배치 스팬 프로세서를 갖춘 OTLP/HTTP 트레이스 익스포터를 사용한다.

```go
func initTracerProvider(ctx context.Context, res *resource.Resource) (*sdktrace.TracerProvider, error) {
    exporter, err := otlptracehttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP trace exporter: %w", err)
    }
    tp := sdktrace.NewTracerProvider(
        sdktrace.WithBatcher(exporter),
        sdktrace.WithResource(res),
    )
    otel.SetTracerProvider(tp)
    return tp, nil
}
```

### gRPC 자동 계측 추가하기

이 서비스는 gRPC 요청을 받으며, 이 요청은 main 함수에서 gRPC 서버를 생성할 때 계측한다. 헬스 체크 요청은 스팬을 생성하지 않도록 필터링한다.

```go
srv := grpc.NewServer(
    grpc.StatsHandler(otelgrpc.NewServerHandler(
        otelgrpc.WithFilter(filters.Not(filters.HealthCheck())),
    )),
)
```

### 자동 계측된 스팬에 속성 추가하기

자동 계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬을 가져올 수 있다.

```go
span := trace.SpanFromContext(ctx)
```

스팬에 속성을 추가하려면 스팬 객체의 `SetAttributes`를 사용한다. `GetProduct` 함수에서는 상품 ID 속성을 스팬에 추가한다.

```go
span.SetAttributes(
    attribute.String("demo.product.id", req.Id),
)
```

### 스팬 상태 설정하기

이 서비스는 기능 플래그에 따라 오류 상황을 잡아 처리할 수 있다. 오류 상황에서는 스팬 객체의 `SetStatus`로 스팬 상태를 그에 맞게 설정한다. `GetProduct` 함수에서 이를 볼 수 있다.

```go
msg := fmt.Sprintf("failed to query product: %v", dbErr)
span.SetStatus(otelcodes.Error, msg)
```

### 스팬 이벤트 추가하기

스팬 이벤트를 추가하려면 스팬 객체의 `AddEvent`를 사용한다. `GetProduct` 함수에서는 오류 상황을 처리할 때나 상품을 정상적으로 찾았을 때 스팬 이벤트를 추가한다.

```go
span.AddEvent(msg)
```

## 메트릭

### 메트릭 초기화하기

미터 프로바이더는 `initMeterProvider` 함수가 생성하며, 주기적 리더를 갖춘 OTLP/HTTP 메트릭 익스포터를 사용한다.

```go
func initMeterProvider(ctx context.Context, res *resource.Resource) (*sdkmetric.MeterProvider, error) {
    exporter, err := otlpmetrichttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP metric exporter: %w", err)
    }
    mp := sdkmetric.NewMeterProvider(
        sdkmetric.WithReader(sdkmetric.NewPeriodicReader(exporter)),
        sdkmetric.WithResource(res),
    )
    otel.SetMeterProvider(mp)
    return mp, nil
}
```

메트릭 집계 시간성(temporality)과 기본 히스토그램 집계는 `OTEL_EXPORTER_OTLP_METRICS_TEMPORALITY_PREFERENCE`와 `OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION` 환경 변수로 설정할 수 있다.

### golang 런타임 자동 계측 추가하기

Golang 런타임은 main 함수에서 계측한다.

```go
err = runtime.Start(runtime.WithMinimumReadMemStatsInterval(time.Second))
if err != nil {
    logger.Error(err.Error())
}
```

## 로그

로그를 OpenTelemetry 컬렉터로 보내는 방법은 두 가지다.

- 컬렉터로 직접 보내기
- 파일이나 `stdout`을 거쳐 보내기

두 방식의 사용법은 [수동 계측](/docs/languages/go/instrumentation/) 문서의 [로그](/docs/languages/go/instrumentation/#logs) 섹션에서 설명한다.

Product Catalog 서비스는 로그를 컬렉터로 직접 보낸다. 로그 브리지를 사용해 로그를 전송하며, 이 브리지는 구조화된 로그를 출력하는 `slog` 로깅 패키지와 연결된다.

### LoggerProvider 초기화

로거 프로바이더는 `initLoggerProvider` 함수가 생성하며, 배치 로그 레코드 프로세서를 갖춘 OTLP/HTTP 로그 익스포터를 사용한다.

```go
func initLoggerProvider(ctx context.Context, res *resource.Resource) (*sdklog.LoggerProvider, error) {
    exporter, err := otlploghttp.New(ctx)
    if err != nil {
        return nil, fmt.Errorf("creating OTLP log exporter: %w", err)
    }
    lp := sdklog.NewLoggerProvider(
        sdklog.WithProcessor(sdklog.NewBatchProcessor(exporter)),
        sdklog.WithResource(res),
    )
    global.SetLoggerProvider(lp)
    return lp, nil
}
```

### 로깅 기능

이 서비스는 `slog` 패키지용 로그 브리지를 사용해 로그를 컬렉터로 보낸다. 로그는 구조화된 형식으로 출력한다.

먼저 로거를 초기화한다.

```go
var logger *slog.Logger

func init() {
    logger = otelslog.NewLogger("product-catalog")
}
```

로거로 보내기 전에 `fmt.Sprintf`로 출력 형식을 만드는 점에 유의한다.

```go
logger.Info(fmt.Sprintf("Product Catalog gRPC server started on port: %s", port))
logger.Error(fmt.Sprintf("Error shutting down OpenTelemetry SDK: %v", err))
```

`slog`를 사용하면 출력에 추가 속성을 붙일 수 있다는 장점이 있다. 다음 예시는 `demo.product.name`과 `demo.product.id` 속성을 붙인다. 이렇게 하면 로그 출력의 일부로 이 값들을 보고 파싱할 수 있으며, Grafana에서 별도 열로 보기도 쉬워진다.

```go
logger.LogAttrs(
    ctx,
    slog.LevelInfo, fmt.Sprintf("Product found: %s (%s) in %d ms", found.Name, req.Id, elapsed.Milliseconds()),
    slog.String("demo.product.name", found.Name),
    slog.String("demo.product.id", req.Id),
)
```
