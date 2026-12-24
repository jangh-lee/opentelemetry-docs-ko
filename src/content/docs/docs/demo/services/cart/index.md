---
title: Cart 서비스
sidebar:
  label: Cart
---

이 서비스는 사용자가 장바구니에 담은 품목을 관리한다. 장바구니 데이터에 빠르게 접근하려고 Valkey 캐싱 서비스와 상호작용한다.

[Cart 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/cart/)

> **Note** OpenTelemetry for .NET은 트레이스와 메트릭에 표준 OpenTelemetry API 대신 `System.Diagnostic.DiagnosticSource` 라이브러리를 API로 사용한다. 로그에는 `Microsoft.Extensions.Logging.Abstractions` 라이브러리를 사용한다.

## 트레이스

### 트레이싱 초기화하기

Cart 서비스는 `AddOpenTelemetry()`를 사용해 .NET 의존성 주입 컨테이너에서 계측과 익스포터를 구성한다. 익스포터를 구성하고 추가 리소스 속성을 제공할 때는 환경 변수를 사용한다.

```cs
var serviceInstanceId = Guid.NewGuid().ToString();

Action<ResourceBuilder> appResourceBuilder =
    resource => resource
        .AddService(builder.Environment.ApplicationName, serviceInstanceId: serviceInstanceId)
        .AddContainerDetector()
        .AddHostDetector();

builder.Services.AddOpenTelemetry()
    .ConfigureResource(appResourceBuilder)
    .WithTracing(tracerBuilder => tracerBuilder
        .AddSource("Microsoft.AspNetCore")
        .AddSource("OpenTelemetry.Demo.Cart")
        .AddRedisInstrumentation(
            options => options.SetVerboseDatabaseStatements = true)
        .AddGrpcClientInstrumentation()
        .AddHttpClientInstrumentation()
        .AddOtlpExporter());
```

### 자동 계측된 스팬에 속성 추가하기

자동 계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬(activity)을 가져올 수 있다.

```cs
var activity = Activity.Current;
```

스팬(activity)에 속성(.NET에서는 tags)을 추가하려면 activity 객체의 `SetTag`를 사용한다. `services/CartService.cs`의 `AddItem` 함수에서는 자동 계측된 스팬에 여러 속성을 추가한다.

```cs
activity?.SetTag("app.user.id", request.UserId);
activity?.SetTag("app.product.quantity", request.Item.Quantity);
activity?.SetTag("app.product.id", request.Item.ProductId);
```

### 스팬 이벤트 추가하기

스팬(activity) 이벤트를 추가하려면 activity 객체의 `AddEvent`를 사용한다. `services/CartService.cs`의 `GetCart` 함수에서 스팬 이벤트를 추가한다.

```cs
activity?.AddEvent(new("Fetch cart"));
```

## 메트릭

### 메트릭 초기화하기

OpenTelemetry 트레이스를 구성할 때와 마찬가지로, .NET 의존성 주입 컨테이너에서 `AddOpenTelemetry()`를 호출해야 한다.

```cs
var serviceInstanceId = Guid.NewGuid().ToString();

Action<ResourceBuilder> appResourceBuilder =
    resource => resource
        .AddService(builder.Environment.ApplicationName, serviceInstanceId: serviceInstanceId)
        .AddContainerDetector()
        .AddHostDetector();

builder.Services.AddOpenTelemetry()
    .ConfigureResource(appResourceBuilder)
    .WithMetrics(meterBuilder => meterBuilder
        .AddMeter("Microsoft.AspNetCore.*")
        .AddMeter("OpenTelemetry.Demo.Cart")
        .AddMeter("OpenFeature")
        .AddProcessInstrumentation()
        .AddRuntimeInstrumentation()
        .SetExemplarFilter(ExemplarFilterType.TraceBased)
        .AddOtlpExporter());
```

### 이그젬플러

Cart 서비스에는 트레이스 기반 이그젬플러 필터로 [이그젬플러(exemplar)](/docs/specs/otel/metrics/data-model/#exemplars)가 구성되어 있어, OpenTelemetry SDK가 메트릭에 이그젬플러를 첨부할 수 있다.

먼저 `CartActivitySource`, `Meter`, 두 개의 `Histograms`를 생성한다. 히스토그램은 `AddItem`과 `GetCart` 메서드의 지연 시간을 추적한다. 이 두 메서드가 Cart 서비스에서 중요한 메서드이기 때문이다.

사용자는 장바구니에 품목을 담거나 결제 과정으로 넘어가기 전에 장바구니를 볼 때 너무 오래 기다려서는 안 되므로, 이 두 메서드는 Cart 서비스에서 핵심적이다.

```cs
private static readonly ActivitySource CartActivitySource = new("OpenTelemetry.Demo.Cart");
private static readonly Meter CartMeter = new Meter("OpenTelemetry.Demo.Cart");
private static readonly Histogram<long> addItemHistogram = CartMeter.CreateHistogram<long>(
    "app.cart.add_item.latency",
    advice: new InstrumentAdvice<long>
    {
        HistogramBucketBoundaries = [ 500000, 600000, 700000, 800000, 900000, 1000000, 1100000 ]
    });
private static readonly Histogram<long> getCartHistogram = CartMeter.CreateHistogram<long>(
    "app.cart.get_cart.latency",
    advice: new InstrumentAdvice<long>
    {
        HistogramBucketBoundaries = [ 300000, 400000, 500000, 600000, 700000, 800000, 900000 ]
    });
```

기본값은 Cart 서비스의 마이크로초 단위 결과에 맞지 않으므로 사용자 정의 버킷 경계도 정의한다.

변수를 정의하고 나면 다음과 같이 `StopWatch`로 각 메서드 실행의 지연 시간을 추적한다.

```cs
var stopwatch = Stopwatch.StartNew();

(method logic)

addItemHistogram.Record(stopwatch.ElapsedTicks);
```

이 모두를 연결하려면 트레이스 파이프라인에 생성한 소스를 추가해야 한다. (위 코드 조각에 이미 있지만 참고용으로 여기에 다시 넣었다.)

```cs
.AddSource("OpenTelemetry.Demo.Cart")
```

그리고 메트릭 파이프라인에는 `Meter`와 `ExemplarFilter`를 추가한다.

```cs
.AddMeter("OpenTelemetry.Demo.Cart")
.SetExemplarFilter(ExemplarFilterType.TraceBased)
```

이그젬플러를 시각화하려면 Grafana <http://localhost:8080/grafana> > Dashboards > Demo > Cart Service Exemplars로 이동한다.

이그젬플러는 95번째 백분위수 차트에서는 특별한 "마름모 모양 점"으로, 히트맵 차트에서는 작은 사각형으로 나타난다. 이그젬플러를 선택하면 측정 시각, 원시 값, 기록 시점의 트레이스 컨텍스트를 포함한 데이터를 볼 수 있다. `trace_id`를 사용해 트레이싱 백엔드(여기서는 Jaeger)로 이동할 수 있다.

![Cart 서비스 이그젬플러](../../../../../../assets/docs/demo/services/cart/exemplars.png)

## 로그

로그는 .NET 의존성 주입 컨테이너의 `LoggingBuilder` 수준에서 `AddOpenTelemetry()`를 호출해 구성한다. 이 빌더는 원하는 옵션, 익스포터 등을 구성한다.

```cs
builder.Logging
    .AddOpenTelemetry(options => options.AddOtlpExporter());
```
