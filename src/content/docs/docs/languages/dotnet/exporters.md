---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에 [.NET용 익스포터 목록](/ecosystem/registry/?component=exporter&language=dotnet)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry .NET 익스포터와 설정 방법을 다룬다.

:::note
[제로 코드 계측](/docs/zero-code/dotnet/)을 사용한다면
[구성 가이드](/docs/zero-code/dotnet/configuration/)를 따라 익스포터 설정 방법을
알아볼 수 있다.
:::

<a id="otlp"></a>

## OTLP

<a id="collector-setup"></a>

### 컬렉터 설정

:::note
이미 OTLP 컬렉터나 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[OTLP 익스포터 의존성을 설정](#otlp-dependencies)해도 된다.
:::

OTLP 익스포터를 시험하고 검증하려면, 텔레메트리를 콘솔에 바로 출력하는 컬렉터를
도커 컨테이너로 실행할 수 있다.

빈 디렉터리에 다음 내용으로 `collector-config.yaml` 파일을 만든다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
exporters:
  debug:
    verbosity: detailed
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
    logs:
      receivers: [otlp]
      exporters: [debug]
```

이제 컬렉터를 도커 컨테이너로 실행한다.

```shell
docker run -p 4317:4317 -p 4318:4318 --rm -v $(pwd)/collector-config.yaml:/etc/otelcol/config.yaml otel/opentelemetry-collector
```

이제 이 컬렉터는 OTLP로 텔레메트리를 받을 수 있다. 나중에 텔레메트리를
옵저버빌리티 백엔드로 보내도록
[컬렉터를 구성](/docs/collector/configuration/)할 수도 있다.

<a id="otlp-dependencies"></a>

## 의존성

텔레메트리 데이터를 OTLP 엔드포인트([OpenTelemetry 컬렉터](#collector-setup),
[Jaeger](#jaeger), [Prometheus](#prometheus) 등)로 보내려면 데이터를 전송할
프로토콜을 두 가지 중에서 선택할 수 있다.

- HTTP/protobuf
- gRPC

먼저
[`OpenTelemetry.Exporter.OpenTelemetryProtocol`](https://www.nuget.org/packages/OpenTelemetry.Exporter.OpenTelemetryProtocol/)
패키지를 프로젝트 의존성으로 설치한다.

```sh
dotnet add package OpenTelemetry.Exporter.OpenTelemetryProtocol
```

ASP.NET Core를 사용한다면
[`OpenTelemetry.Extensions.Hosting`](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)
패키지도 설치한다.

```sh
dotnet add package OpenTelemetry.Extensions.Hosting
```

## 사용법

<a id="aspnet-core"></a>

### ASP.NET Core

ASP.NET Core 서비스에서 익스포터를 구성한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        // 나머지 설정 코드는 여기에 작성한다
        .AddOtlpExporter())
    .WithMetrics(metrics => metrics
        // 나머지 설정 코드는 여기에 작성한다
        .AddOtlpExporter());

builder.Logging.AddOpenTelemetry(logging => {
    // 나머지 설정 코드는 여기에 작성한다
    logging.AddOtlpExporter();
});
```

기본적으로는 gRPC를 사용해 <http://localhost:4317>로 텔레메트리를 보낸다. HTTP와
protobuf 형식을 사용하도록 바꾸려면 다음과 같이 옵션을 추가할 수 있다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        // 나머지 설정 코드는 여기에 작성한다
        .AddOtlpExporter(options =>
        {
            options.Endpoint = new Uri("your-endpoint-here/v1/traces");
            options.Protocol = OtlpExportProtocol.HttpProtobuf;
        }))
    .WithMetrics(metrics => metrics
        // 나머지 설정 코드는 여기에 작성한다
        .AddOtlpExporter(options =>
        {
            options.Endpoint = new Uri("your-endpoint-here/v1/metrics");
            options.Protocol = OtlpExportProtocol.HttpProtobuf;
        }));

builder.Logging.AddOpenTelemetry(logging => {
    // 나머지 설정 코드는 여기에 작성한다
    logging.AddOtlpExporter(options =>
    {
        options.Endpoint = new Uri("your-endpoint-here/v1/logs");
        options.Protocol = OtlpExportProtocol.HttpProtobuf;
    });
});
```

### ASP.NET Core가 아닌 경우

`TracerProvider`, `MeterProvider`, `LoggerFactory`를 만들 때 익스포터를 구성한다.

```csharp
var tracerProvider = Sdk.CreateTracerProviderBuilder()
    // 리소스 설정 같은 다른 설정 코드도 여기에 작성한다
    .AddOtlpExporter(options =>
    {
        options.Endpoint = new Uri("your-endpoint-here/v1/traces");
        options.Protocol = OtlpExportProtocol.HttpProtobuf;
    })
    .Build();

var meterProvider = Sdk.CreateMeterProviderBuilder()
    // 리소스 설정 같은 다른 설정 코드도 여기에 작성한다
    .AddOtlpExporter(options =>
    {
        options.Endpoint = new Uri("your-endpoint-here/v1/metrics");
        options.Protocol = OtlpExportProtocol.HttpProtobuf;
    })
    .Build();

var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(logging =>
    {
        logging.AddOtlpExporter(options =>
        {
            options.Endpoint = new Uri("your-endpoint-here/v1/logs");
            options.Protocol = OtlpExportProtocol.HttpProtobuf;
        })
    });
});
```

프로덕션에서는 환경 변수를 사용해 헤더와 엔드포인트 URL 같은 값을 설정한다.

데이터가 엔드포인트에 도달하지 않으면
[자체 진단](/docs/languages/dotnet/troubleshooting/)을 켜서 내보내기 오류를
확인한다.

## 콘솔

## 의존성

콘솔 익스포터는 개발과 디버깅 작업에 유용하며 설정이 가장 간단하다. 먼저
[`OpenTelemetry.Exporter.Console`](https://www.nuget.org/packages/OpenTelemetry.Exporter.Console/)
패키지를 프로젝트 의존성으로 설치한다.

```sh
dotnet add package OpenTelemetry.Exporter.Console
```

ASP.NET Core를 사용한다면
[`OpenTelemetry.Extensions.Hosting`](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)
패키지도 설치한다.

```sh
dotnet add package OpenTelemetry.Extensions.Hosting
```

<a id="console-usage"></a>

## 사용법

<a id="console-usage-asp-net-core"></a>

### ASP.NET Core

ASP.NET Core 서비스에서 익스포터를 구성한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        // 나머지 설정 코드는 여기에 작성한다
        .AddConsoleExporter()
    )
    .WithMetrics(metrics => metrics
        // 나머지 설정 코드는 여기에 작성한다
        .AddConsoleExporter()
    );

builder.Logging.AddOpenTelemetry(logging => {
    // 나머지 설정 코드는 여기에 작성한다
    logging.AddConsoleExporter();
});
```

<a id="console-usage-non-asp-net-core"></a>

### ASP.NET Core가 아닌 경우

`TracerProvider`, `MeterProvider`, `LoggerFactory`를 만들 때 익스포터를 구성한다.

```csharp
var tracerProvider = Sdk.CreateTracerProviderBuilder()
    // 나머지 설정 코드는 여기에 작성한다
    .AddConsoleExporter()
    .Build();

var meterProvider = Sdk.CreateMeterProviderBuilder()
    // 나머지 설정 코드는 여기에 작성한다
    .AddConsoleExporter()
    .Build();

var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(logging =>
    {
        logging.AddConsoleExporter();
    });
});
```

<a id="jaeger"></a>

## Jaeger

<a id="jaeger-backend-setup"></a>

### 백엔드 설정

[Jaeger](https://www.jaegertracing.io/)는 트레이스 데이터를 받는 OTLP를
네이티브로 지원한다. 16686 포트에서 UI에 접속할 수 있고 4317, 4318 포트에서 OTLP가
활성화된 Jaeger를 도커 컨테이너로 실행할 수 있다.

```shell
docker run --rm \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

<a id="jaeger-usage"></a>

### 사용법

이제 안내에 따라 [OTLP 익스포터](#otlp-dependencies)를 설정한다.

<a id="prometheus"></a>

## 프로메테우스

메트릭 데이터를 [Prometheus](https://prometheus.io/)로 보내려면 다음 중 하나를
선택할 수 있다.

- [Prometheus의 OTLP 리시버를 활성화](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)하고
  [OTLP 익스포터](#otlp)를 사용한다(모범 사례). 또는
- Prometheus 익스포터를 사용한다. 이는 HTTP 서버를 시작해 메트릭을 수집하고 요청
  시 Prometheus 텍스트 형식으로 직렬화하는 `MetricReader`다.

<a id="prometheus-setup"></a>

### 백엔드 설정

Prometheus 서버 백엔드를 실행하고 메트릭 스크레이프를 시작하려면
[Prometheus 시작하기 가이드](https://prometheus.io/docs/prometheus/latest/getting_started/)를
참고한다.

OTLP 리시버를 활성화하려면
[OTLP 리시버 활성화를 위한 Prometheus 가이드](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)를
참고한다.

다음 절에서는 Prometheus 익스포터를 구성하는 .NET 전용 상세 안내를 제공한다.

메트릭을 Prometheus로 내보내는 방법은 두 가지다.

1. **OTLP 익스포터 사용(Push)**: OTLP 프로토콜로 메트릭을 Prometheus에 푸시한다.
   이를 위해서는
   [Prometheus의 OTLP 리시버](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver)를
   활성화해야 한다. 이그젬플러(exemplar)를 지원하고 안정적이므로 프로덕션 환경에
   권장하는 방식이다.

2. **Prometheus 익스포터 사용(Pull/Scrape)**: 애플리케이션에 Prometheus가
   스크레이프할 수 있는 엔드포인트를 노출한다. 전통적인 Prometheus 방식이다.

<a id="prometheus-otlp"></a>

#### OTLP 익스포터 사용(Push)

이 방식은 OTLP 익스포터를 사용해 Prometheus의 OTLP 리시버 엔드포인트로 메트릭을
직접 푸시한다. 이그젬플러를 지원하고 안정 상태의 OTLP 프로토콜을 사용하므로
프로덕션 환경에 권장한다.

<a id="prometheus-otlp-dependencies"></a>

##### 의존성

[`OpenTelemetry.Exporter.OpenTelemetryProtocol`](https://www.nuget.org/packages/OpenTelemetry.Exporter.OpenTelemetryProtocol/)
패키지를 프로젝트 의존성으로 설치한다.

```sh
dotnet add package OpenTelemetry.Exporter.OpenTelemetryProtocol
```

ASP.NET Core를 사용한다면
[`OpenTelemetry.Extensions.Hosting`](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)
패키지도 설치한다.

```sh
dotnet add package OpenTelemetry.Extensions.Hosting
```

<a id="prometheus-otlp-usage"></a>

##### 사용법

<a id="prometheus-otlp-asp-net-core-usage"></a>

###### ASP.NET Core

Prometheus OTLP 리시버로 메트릭을 보내도록 OTLP 익스포터를 구성한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithMetrics(metrics => metrics
        // 나머지 설정 코드는 여기에 작성한다
        .AddOtlpExporter(options =>
        {
            options.Endpoint = new Uri("http://localhost:9090/api/v1/otlp/v1/metrics");
            options.Protocol = OtlpExportProtocol.HttpProtobuf;
        }));
```

<a id="prometheus-otlp-non-asp-net-core-usage"></a>

###### ASP.NET Core가 아닌 경우

`MeterProvider`를 만들 때 익스포터를 구성한다.

```csharp
var meterProvider = Sdk.CreateMeterProviderBuilder()
    // 리소스 설정 같은 다른 설정 코드도 여기에 작성한다
    .AddOtlpExporter(options =>
    {
        options.Endpoint = new Uri("http://localhost:9090/api/v1/otlp/v1/metrics");
        options.Protocol = OtlpExportProtocol.HttpProtobuf;
    })
    .Build();
```

:::note
Prometheus를 OTLP 리시버를 활성화한 상태로 시작했는지 확인한다.

```sh
./prometheus --web.enable-otlp-receiver
```

또는 도커를 사용할 때는 다음과 같다.

```sh
docker run -p 9090:9090 prom/prometheus --web.enable-otlp-receiver
```
:::

<a id="prometheus-exporter"></a>

#### Prometheus 익스포터 사용(Pull/Scrape)

이 방식은 애플리케이션에 메트릭 엔드포인트(예: `/metrics`)를 노출하고, Prometheus가
이를 일정한 간격으로 스크레이프한다.

:::caution
이 익스포터는 아직 개발 중이며 이그젬플러를 지원하지 않는다. 프로덕션 환경에서는
대신 [OTLP 익스포터 방식](#prometheus-otlp)을 검토한다.
:::

<a id="prometheus-dependencies"></a>

##### 의존성

[익스포터 패키지](https://www.nuget.org/packages/OpenTelemetry.Exporter.Prometheus.AspNetCore)를
애플리케이션 의존성으로 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Prometheus.AspNetCore --version 1.17.0-beta.1
```

ASP.NET Core를 사용한다면
[`OpenTelemetry.Extensions.Hosting`](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)
패키지도 설치한다.

```sh
dotnet add package OpenTelemetry.Extensions.Hosting
```

<a id="prometheus-exporter-usage"></a>

##### 사용법

<a id="prometheus-exporter-asp-net-core-usage"></a>

###### ASP.NET Core

ASP.NET Core 서비스에서 익스포터를 구성한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithMetrics(metrics => metrics.AddPrometheusExporter());
```

그런 다음 Prometheus가 애플리케이션을 스크레이프할 수 있도록 Prometheus 스크레이프
미들웨어를 등록해야 한다. `IApplicationBuilder`의
`UseOpenTelemetryPrometheusScrapingEndpoint` 확장 메서드를 사용한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

// ... Setup

var app = builder.Build();

app.UseOpenTelemetryPrometheusScrapingEndpoint();

await app.RunAsync();
```

기본적으로 `/metrics`에 메트릭 엔드포인트를 노출한다. 엔드포인트 경로를 사용자
정의하거나, 더 고급 구성을 위해 조건자(predicate) 함수를 사용할 수 있다.

```csharp
app.UseOpenTelemetryPrometheusScrapingEndpoint(
    context => context.Request.Path == "/internal/metrics"
        && context.Connection.LocalPort == 5067);
```

<a id="prometheus-exporter-non-asp-net-core-usage"></a>

###### ASP.NET Core가 아닌 경우

:::caution
이 컴포넌트는 개발 중의 내부 반복 작업(dev inner-loop)용이며, 프로덕션용으로 만들
계획은 없다. 프로덕션 환경에서는
[`OpenTelemetry.Exporter.Prometheus.AspNetCore`](#prometheus-exporter-asp-net-core-usage)를
사용하거나,
[`OpenTelemetry.Exporter.OpenTelemetryProtocol`](#aspnet-core)과
[OpenTelemetry 컬렉터](/docs/collector/)를 조합해 사용해야 한다.
:::

ASP.NET Core를 사용하지 않는 애플리케이션에는 `HttpListener` 버전을 사용할 수
있으며, 이는
[별도의 패키지](https://www.nuget.org/packages/OpenTelemetry.Exporter.Prometheus.HttpListener)로
제공된다.

```shell
dotnet add package OpenTelemetry.Exporter.Prometheus.HttpListener --version 1.17.0-beta.1
```

그런 다음 `MeterProviderBuilder`에 직접 설정한다.

```csharp
var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter(MyMeter.Name)
    .AddPrometheusHttpListener(
        options => options.UriPrefixes = new string[] { "http://localhost:9464/" })
    .Build();
```

##### Prometheus 구성(Scrape)

Prometheus 익스포터(pull/scrape 방식)를 사용할 때는 Prometheus가 애플리케이션을
스크레이프하도록 구성해야 한다. `prometheus.yml`에 다음을 추가한다.

```yaml
scrape_configs:
  - job_name: 'your-app-name'
    scrape_interval: 5s
    static_configs:
      - targets: ['localhost:5000'] # Your application's host:port
```

Prometheus 익스포터 구성에 대한 자세한 내용은
[OpenTelemetry.Exporter.Prometheus.AspNetCore](https://github.com/open-telemetry/opentelemetry-dotnet/blob/main/src/OpenTelemetry.Exporter.Prometheus.AspNetCore/README.md)를
참고한다.

## Zipkin

<a id="zipkin-setup"></a>

### 백엔드 설정

:::note
이미 Zipkin이나 Zipkin 호환 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[Zipkin 익스포터 의존성](#zipkin-dependencies)을 설정해도 된다.
:::

다음 명령을 실행해 도커 컨테이너에서 [Zipkin](https://zipkin.io/)을 실행할 수
있다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

<a id="zipkin-dependencies"></a>

## 의존성

트레이스 데이터를 [Zipkin](https://zipkin.io/)으로 보내려면
[익스포터 패키지](https://www.nuget.org/packages/OpenTelemetry.Exporter.Zipkin)를
애플리케이션 의존성으로 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Zipkin
```

ASP.NET Core를 사용한다면
[`OpenTelemetry.Extensions.Hosting`](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)
패키지도 설치한다.

```sh
dotnet add package OpenTelemetry.Extensions.Hosting
```

<a id="zipkin-usage"></a>

## 사용법

<a id="zipkin-asp-net-core-usage"></a>

### ASP.NET Core

ASP.NET Core 서비스에서 익스포터를 구성한다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        // 나머지 설정 코드는 여기에 작성한다
        .AddZipkinExporter(options =>
        {
            options.Endpoint = new Uri("your-zipkin-uri-here");
        }));
```

<a id="zipkin-non-asp-net-core-usage"></a>

### ASP.NET Core가 아닌 경우

tracer provider를 만들 때 익스포터를 구성한다.

```csharp
var tracerProvider = Sdk.CreateTracerProviderBuilder()
    // 나머지 설정 코드는 여기에 작성한다
    .AddZipkinExporter(options =>
    {
        options.Endpoint = new Uri("your-zipkin-uri-here");
    })
    .Build();
```
