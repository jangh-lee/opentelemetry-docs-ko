---
title: 메트릭 시작하기 - ASP.NET Core
description: ASP.NET Core 애플리케이션에서 OpenTelemetry 메트릭을 사용하는 방법을 알아본다
sidebar:
  label: ASP.NET Core
---

이 가이드는 ASP.NET Core 애플리케이션에서 몇 분 만에 OpenTelemetry .NET 메트릭을 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## ASP.NET Core 애플리케이션 만들기

새 ASP.NET Core 웹 애플리케이션을 만든다.

```shell
dotnet new web -o aspnetcoreapp
cd aspnetcoreapp
```

## OpenTelemetry 메트릭 추가하기

필요한 OpenTelemetry 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package OpenTelemetry.Instrumentation.AspNetCore
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;

var builder = WebApplication.CreateBuilder(args);

// 메트릭과 자동 시작을 포함해 OpenTelemetry를 구성한다.
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource
        .AddService(serviceName: builder.Environment.ApplicationName))
    .WithMetrics(metrics => metrics
        .AddAspNetCoreInstrumentation()
        .AddConsoleExporter((exporterOptions, metricReaderOptions) =>
        {
            metricReaderOptions.PeriodicExportingMetricReaderOptions.ExportIntervalMilliseconds = 1000;
        }));

var app = builder.Build();

app.MapGet("/", () => $"Hello from OpenTelemetry Metrics!");

app.Run();
```

## 애플리케이션 실행하기

애플리케이션을 실행한다.

```shell
dotnet run
```

콘솔에 표시된 URL(예: `http://localhost:5000`)로 접속한다.

콘솔에 다음과 비슷한 메트릭 출력이 표시된다.

```text
Export http.server.duration, Measures the duration of inbound HTTP requests., Unit: ms, Meter: OpenTelemetry.Instrumentation.AspNetCore/1.0.0.0
(2023-04-11T21:49:43.6915232Z, 2023-04-11T21:50:50.6564690Z) http.flavor: 1.1 http.method: GET http.route: / http.scheme: http http.status_code: 200 net.host.name: localhost net.host.port: 5000 Histogram
Value: Sum: 3.5967 Count: 11 Min: 0.073 Max: 2.5539
(-Infinity,0]:0
(0,5]:11
(5,10]:0
(10,25]:0
(25,50]:0
(50,75]:0
(75,100]:0
(100,250]:0
(250,500]:0
(500,750]:0
(750,1000]:0
(1000,2500]:0
(2500,5000]:0
(5000,7500]:0
(7500,10000]:0
(10000,+Infinity]:0
```

축하한다! 이제 OpenTelemetry로 ASP.NET Core 애플리케이션에서 메트릭을 수집하고 있다.

## 동작 방식

### OpenTelemetry 등록

애플리케이션은 ASP.NET Core가 제공하는 의존성 주입 컨테이너를 사용해 OpenTelemetry 서비스를 등록한다.

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource
        .AddService(serviceName: builder.Environment.ApplicationName))
    .WithMetrics(metrics => metrics
        .AddAspNetCoreInstrumentation()
        .AddConsoleExporter((exporterOptions, metricReaderOptions) =>
        {
            metricReaderOptions.PeriodicExportingMetricReaderOptions.ExportIntervalMilliseconds = 1000;
        }));
```

이 코드는 다음을 수행한다.

1. `AddOpenTelemetry()`로 서비스 컬렉션에 OpenTelemetry를 추가한다
2. `ConfigureResource()`로 서비스 정보를 담은 리소스를 구성한다
3. `WithMetrics()`로 메트릭 수집을 설정한다
4. `AddAspNetCoreInstrumentation()`으로 ASP.NET Core 자동 계측을
   추가한다
5. 1초마다 메트릭을 내보내도록 콘솔 익스포터를 구성한다

### ASP.NET Core 계측

`AddAspNetCoreInstrumentation()` 메서드는 다음을 포함한 HTTP 요청 메트릭을 자동으로 수집한다.

- 요청 처리 시간
- HTTP 메서드, 경로, 상태 코드
- 네트워크 정보

컨트롤러나 미들웨어에 코드를 추가하지 않아도 이 메트릭이 수집된다.

## 더 알아보기

- [콘솔로 시작하기](/docs/languages/dotnet/metrics/getting-started-console/)
- [프로메테우스와 Grafana로 시작하기](/docs/languages/dotnet/metrics/getting-started-prometheus-grafana/)
- [측정 도구 더 알아보기](/docs/languages/dotnet/metrics/instruments/)
