---
title: 로그 시작하기 - 콘솔
description: .NET 콘솔 애플리케이션에서 OpenTelemetry 로그를 사용하는 방법을 알아본다
sidebar:
  label: 콘솔
---

이 가이드는 콘솔 애플리케이션에서 몇 분 만에 OpenTelemetry .NET 로그를 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## 콘솔 애플리케이션 만들기

새 콘솔 애플리케이션을 만들고 실행한다.

```shell
dotnet new console --output getting-started
cd getting-started
dotnet run
```

다음 출력이 표시된다.

```text
Hello World!
```

## OpenTelemetry 로그 추가하기

OpenTelemetry Console Exporter 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Logs;

// OpenTelemetry를 사용하는 로거 팩토리 생성
using var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(options =>
    {
        options.AddConsoleExporter();
    });
});

// 로거 인스턴스 가져오기
var logger = loggerFactory.CreateLogger<Program>();

// 간단한 메시지 기록
logger.LogInformation("Hello from OpenTelemetry .NET Logs!");

// 구조화된 데이터와 함께 기록
logger.FoodPriceChanged("artichoke", 9.99);

// 더 복잡한 예시 기록
logger.FoodRecallNotice(
    "Food & Beverages",
    "Contoso",
    "Salads",
    "Contoso Fresh Vegetables, Inc.",
    "due to a possible health risk from Listeria monocytogenes");

// 구조화 로깅용 확장 메서드 정의
internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Information, "Food `{name}` price changed to `{price}`.")]
    public static partial void FoodPriceChanged(this ILogger logger, string name, double price);

    [LoggerMessage(LogLevel.Critical, "A `{productType}` recall notice was published for `{brandName} {productDescription}` produced by `{companyName}` ({recallReasonDescription}).")]
    public static partial void FoodRecallNotice(
        this ILogger logger,
        string productType,
        string brandName,
        string productDescription,
        string companyName,
        string recallReasonDescription);
}
```

애플리케이션을 다시 실행하면(`dotnet run` 사용) 콘솔에 로그 출력이 표시된다.

```text
LogRecord.Timestamp:               2023-09-15T06:07:03.5502083Z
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

...

LogRecord.Timestamp:               2023-09-15T06:07:03.5683511Z
LogRecord.CategoryName:            Program
LogRecord.Severity:                Fatal
LogRecord.SeverityText:            Critical
LogRecord.Body:                    A `{productType}` recall notice was published for `{brandName} {productDescription}` produced by `{companyName}` ({recallReasonDescription}).
LogRecord.Attributes (Key:Value):
    brandName: Contoso
    productDescription: Salads
    productType: Food & Beverages
    recallReasonDescription: due to a possible health risk from Listeria monocytogenes
    companyName: Contoso Fresh Vegetables, Inc.
    OriginalFormat (a.k.a Body): A `{productType}` recall notice was published for `{brandName} {productDescription}` produced by `{companyName}` ({recallReasonDescription}).
LogRecord.EventId:                 1338249384
LogRecord.EventName:               FoodRecallNotice
```

축하한다! 이제 OpenTelemetry로 로그를 수집하고 있다.

## 동작 방식

이 프로그램은 OpenTelemetry를 [로깅 프로바이더](https://docs.microsoft.com/dotnet/core/extensions/logging-providers)로 추가한 [`LoggerFactory`](https://docs.microsoft.com/dotnet/api/microsoft.extensions.logging.iloggerfactory) 인스턴스를 생성해 로깅 파이프라인을 만든다.

OpenTelemetry SDK는 데모 목적으로 로그를 콘솔에 내보내는 `ConsoleExporter`로 구성되어 있다. 운영 환경에서는 [OTLP Exporter](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/src/OpenTelemetry.Exporter.OpenTelemetryProtocol) 같은 다른 익스포터를 사용해야 한다.

`LoggerFactory` 인스턴스로 [`ILogger`](https://docs.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger) 인스턴스를 만들고, 이 인스턴스로 실제 로깅을 수행한다.

.NET 로깅 모범 사례에 따라 [컴파일 타임 로깅 소스 생성](https://docs.microsoft.com/dotnet/core/extensions/logger-message-generator)을 사용했다. 이 방식은 고성능 구조화 로깅과 타입 검사된 파라미터를 제공한다.

## 의존성 주입과 함께 사용하기

[의존성 주입(DI)](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)과 함께 `ILogger`를 사용하는 애플리케이션(예: [ASP.NET Core](https://learn.microsoft.com/aspnet/core), [.NET Worker](https://learn.microsoft.com/dotnet/core/extensions/workers))에서는 새 `LoggerFactory` 인스턴스를 만들어 완전히 새로운 로깅 파이프라인을 구성하기보다, DI 로깅 파이프라인에 OpenTelemetry를 [로깅 프로바이더](https://docs.microsoft.com/dotnet/core/extensions/logging-providers)로 추가하는 것이 일반적이다.

자세한 내용은 [ASP.NET Core 시작하기](/docs/languages/dotnet/logs/getting-started-aspnetcore/) 튜토리얼을 참고한다.

## 더 알아보기

- [C# 및 .NET의 로깅](https://learn.microsoft.com/dotnet/core/extensions/logging)
- [복합 객체 로깅](/docs/languages/dotnet/logs/complex-objects/)
- [로그 상관관계](/docs/languages/dotnet/logs/correlation/)
