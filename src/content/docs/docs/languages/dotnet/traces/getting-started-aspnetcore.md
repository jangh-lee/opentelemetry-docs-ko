---
title: 트레이스 시작하기 - ASP.NET Core
description: ASP.NET Core 애플리케이션에서 OpenTelemetry 트레이스를 사용하는 방법을 알아본다
sidebar:
  label: ASP.NET Core
---

이 가이드는 ASP.NET Core 애플리케이션에서 OpenTelemetry .NET 트레이스를 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## ASP.NET Core 애플리케이션 만들기

새 ASP.NET Core 웹 애플리케이션을 만든다.

```shell
dotnet new web -o aspnetcoreapp
cd aspnetcoreapp
```

## OpenTelemetry 트레이스 추가하기

필요한 OpenTelemetry 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package OpenTelemetry.Instrumentation.AspNetCore
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using System.Diagnostics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);

// 트레이싱과 자동 시작을 포함해 OpenTelemetry를 구성한다.
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource
        .AddService(serviceName: builder.Environment.ApplicationName))
    .WithTracing(tracing => tracing
        .AddAspNetCoreInstrumentation()
        .AddConsoleExporter());

var app = builder.Build();

app.MapGet("/", () => $"Hello World! OpenTelemetry Trace: {Activity.Current?.Id}");

app.Run();
```

## 애플리케이션 실행하기

애플리케이션을 실행한다.

```shell
dotnet run
```

콘솔에 표시된 URL(예: `http://localhost:5000`)로 접속한다.

콘솔에 다음과 비슷한 트레이스 출력이 표시된다.

```text
Activity.TraceId:            c28f7b480d5c7dfc30cfbd80ad29028d
Activity.SpanId:             27e478bbf9fdec10
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: Microsoft.AspNetCore
Activity.DisplayName:        GET /
Activity.Kind:               Server
Activity.StartTime:          2024-07-04T13:03:37.3318740Z
Activity.Duration:           00:00:00.3693734
Activity.Tags:
    server.address: localhost
    server.port: 5154
    http.request.method: GET
    url.scheme: https
    url.path: /
    network.protocol.version: 2
    user_agent.original: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36
    http.route: /
    http.response.status_code: 200
Resource associated with Activity:
    service.name: getting-started-aspnetcore
    service.instance.id: a388466b-4969-4bb0-ad96-8f39527fa66b
    telemetry.sdk.name: opentelemetry
    telemetry.sdk.language: dotnet
    telemetry.sdk.version: 1.9.0
```

축하한다! 이제 ASP.NET Core 애플리케이션에서 OpenTelemetry로 트레이스를 수집하고 있다.

## 동작 방식

### OpenTelemetry 등록

애플리케이션은 ASP.NET Core가 제공하는 의존성 주입 컨테이너를 사용해 OpenTelemetry 서비스를 등록한다.

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource
        .AddService(serviceName: builder.Environment.ApplicationName))
    .WithTracing(tracing => tracing
        .AddAspNetCoreInstrumentation()
        .AddConsoleExporter());
```

이 코드는 다음을 수행한다.

1. `AddOpenTelemetry()`로 서비스 컬렉션에 OpenTelemetry를 추가한다
2. `ConfigureResource()`로 서비스 정보를 담은 리소스를 구성한다
3. `WithTracing()`으로 트레이스 수집을 설정한다
4. `AddAspNetCoreInstrumentation()`으로 ASP.NET Core 자동 계측을
   추가한다
5. 트레이스를 콘솔에 출력하도록 콘솔 익스포터를 구성한다

### ASP.NET Core 계측

`AddAspNetCoreInstrumentation()` 메서드는 다음을 포함한 HTTP 요청 트레이스를 자동으로 생성한다.

- 요청 처리 시간
- HTTP 메서드, 경로, 상태 코드
- 네트워크 정보
- 사용자 에이전트

컨트롤러나 미들웨어에 코드를 추가하지 않아도 이 트레이스가 수집된다.

### 현재 액티비티에 접근하기

OpenTelemetry .NET에서 `Activity` 클래스는 OpenTelemetry 명세의 "Span"을 나타낸다. 예시에서는 응답에 ID를 포함하기 위해 현재 Activity에 접근한다.

```csharp
app.MapGet("/", () => $"Hello World! OpenTelemetry Trace: {Activity.Current?.Id}");
```

이렇게 하면 브라우저에서 트레이스 ID를 확인하고 모니터링 시스템의 트레이스와 연관 지을 수 있다.

## 더 알아보기

- [콘솔로 시작하기](/docs/languages/dotnet/traces/getting-started-console/)
- [Jaeger로 시작하기](/docs/languages/dotnet/traces/jaeger/)
- [OpenTelemetry .NET 트레이싱 API 소개](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/src/OpenTelemetry.Api#introduction-to-opentelemetry-net-tracing-api)
