---
title: 로그 시작하기 - ASP.NET Core
description: ASP.NET Core 애플리케이션에서 OpenTelemetry 로그를 사용하는 방법을 알아본다
sidebar:
  label: ASP.NET Core
---

이 가이드는 ASP.NET Core 애플리케이션에서 OpenTelemetry .NET 로그를 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## ASP.NET Core 애플리케이션 만들기

새 ASP.NET Core 웹 애플리케이션을 만든다.

```shell
dotnet new web -o aspnetcoreapp
cd aspnetcoreapp
```

## OpenTelemetry 로그 추가하기

필요한 OpenTelemetry 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
dotnet add package OpenTelemetry.Extensions.Hosting
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;

var builder = WebApplication.CreateBuilder(args);

// 설명을 위해서만 .NET 기본 로깅 프로바이더를 비활성화한다.
// 이 데모에서는 상세한 OpenTelemetry 콘솔 익스포터를 대신 쓰려고
// 콘솔 로깅 프로바이더를 제거한다. 대부분의 개발·운영 환경에서는
// 기본 콘솔 프로바이더가 잘 동작하므로 이 프로바이더들을
// 제거할 필요가 없다.
builder.Logging.ClearProviders();

// WithLogging 확장을 호출해 OpenTelemetry 로깅 프로바이더를 추가한다.
builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService(builder.Environment.ApplicationName))
    .WithLogging(logging => logging
        /* Note: ConsoleExporter is used for demo purpose only. In production
           environment, ConsoleExporter should be replaced with other exporters
           (for example, OTLP Exporter). */
        .AddConsoleExporter());

var app = builder.Build();

app.MapGet("/", (ILogger<Program> logger) =>
{
    logger.FoodPriceChanged("artichoke", 9.99);

    return "Hello from OpenTelemetry Logs!";
});

app.Logger.StartingApp();

app.Run();

internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Information, "Starting the app...")]
    public static partial void StartingApp(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Food `{name}` price changed to `{price}`.")]
    public static partial void FoodPriceChanged(this ILogger logger, string name, double price);
}
```

## 애플리케이션 실행하기

애플리케이션을 실행한다.

```shell
dotnet run
```

콘솔에 표시된 URL(예: `http://localhost:5000`)로 접속한다.

콘솔에 다음과 비슷한 로그 출력이 표시된다.

```text
LogRecord.Timestamp:               2023-09-06T22:59:17.9787564Z
LogRecord.CategoryName:            getting-started-aspnetcore
LogRecord.Severity:                Info
LogRecord.SeverityText:            Information
LogRecord.Body:                    Starting the app...
LogRecord.Attributes (Key:Value):
    OriginalFormat (a.k.a Body): Starting the app...
LogRecord.EventId:                 225744744
LogRecord.EventName:               StartingApp

...

LogRecord.Timestamp:               2023-09-06T23:00:46.1639248Z
LogRecord.TraceId:                 3507087d60ae4b1d2f10e68f4e40784a
LogRecord.SpanId:                  c51be9f19c598b69
LogRecord.TraceFlags:              None
LogRecord.CategoryName:            Program
LogRecord.Severity:                Info
LogRecord.SeverityText:            Information
LogRecord.Body:                    Food `{name}` price changed to `{price}`.
LogRecord.Attributes (Key:Value):
    name: artichoke
    price: 9.99
    OriginalFormat (a.k.a Body): Food `{name}` price changed to `{price}`.
LogRecord.EventId:                 344095174
LogRecord.EventName:               FoodPriceChanged
```

축하한다! 이제 ASP.NET Core 애플리케이션에서 OpenTelemetry로 로그를 수집하고 있다.

## 동작 방식

### 기본 로깅 프로바이더 교체

샘플은 데모 목적으로 OpenTelemetry 콘솔 출력을 잘 보여주기 위해 .NET 기본 로깅 프로바이더를 제거한다.

```csharp
// 설명을 위해서만 .NET 기본 로깅 프로바이더를 비활성화한다.
// 이 데모에서는 상세한 OpenTelemetry 콘솔 익스포터를 대신 쓰려고
// 콘솔 로깅 프로바이더를 제거한다. 대부분의 개발·운영 환경에서는
// 기본 콘솔 프로바이더가 잘 동작하므로 이 프로바이더들을
// 제거할 필요가 없다.
builder.Logging.ClearProviders();
```

실제 애플리케이션에서는 보통 기본 프로바이더를 유지하고 OpenTelemetry를 함께 추가한다.

### OpenTelemetry 로깅 추가

애플리케이션은 `AddOpenTelemetry()` 확장 메서드로 OpenTelemetry를 구성한다.

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService(builder.Environment.ApplicationName))
    .WithLogging(logging => logging
        .AddConsoleExporter());
```

이 코드는 다음을 수행한다.

1. 서비스 컬렉션에 OpenTelemetry를 추가한다
2. 리소스 정보(서비스 이름 등)를 구성한다
3. `WithLogging()` 확장으로 로깅을 설정한다
4. 로그를 콘솔에 출력하는 콘솔 익스포터를 추가한다

### 로깅에 의존성 주입 사용하기

ASP.NET Core는 로깅용 의존성 주입을 기본 제공한다. 샘플은 이를 사용해 요청 핸들러에 로거를 주입한다.

```csharp
app.MapGet("/", (ILogger<Program> logger) =>
{
    logger.FoodPriceChanged("artichoke", 9.99);

    return "Hello from OpenTelemetry Logs!";
});
```

`ILogger<Program>` 파라미터는 프레임워크가 자동으로 주입하며, 로그에는 카테고리 이름 "Program"이 포함된다.

### LoggerMessage 소스 생성 사용하기

샘플은 고성능 구조화 로깅을 위해 [컴파일 타임 로깅 소스 생성](https://docs.microsoft.com/dotnet/core/extensions/logger-message-generator)을 사용한다.

```csharp
internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Information, "Starting the app...")]
    public static partial void StartingApp(this ILogger logger);

    [LoggerMessage(LogLevel.Information, "Food `{name}` price changed to `{price}`.")]
    public static partial void FoodPriceChanged(this ILogger logger, string name, double price);
}
```

이 방식은 다음과 같다.

- 문자열 보간보다 성능이 좋다.
- 로그 파라미터의 타입 안전성을 보장한다.
- 이름 있는 파라미터를 가진 구조화 로그를 생성한다.
- `LogRecord`에 `EventName`을 자동으로 생성한다.
-

## 더 알아보기

- [콘솔로 시작하기](/docs/languages/dotnet/logs/getting-started-console/)
- [로그 상관관계](/docs/languages/dotnet/logs/correlation/)
- [ASP.NET Core의 로깅](https://learn.microsoft.com/aspnet/core/fundamentals/logging/)
