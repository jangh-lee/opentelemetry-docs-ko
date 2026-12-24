---
title: 복합 객체 로깅
description: OpenTelemetry .NET으로 복합 객체를 로깅하는 방법을 알아본다
sidebar:
  label: 복합 객체
---

[OpenTelemetry .NET 로그 시작하기 - 콘솔](/docs/languages/dotnet/logs/getting-started-console/)
가이드에서는 기본 데이터 타입을 로깅하는 방법을 배웠다. 이 가이드에서는 복합 객체를
로깅하는 방법을 설명한다.

## .NET의 복합 객체 로깅

복합 객체 로깅은 .NET 8.0에서
[`LogPropertiesAttribute`](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.logpropertiesattribute)를
통해 도입되었다. 이 attribute와 해당 코드 생성 로직은
[`Microsoft.Extensions.Telemetry.Abstractions`](https://www.nuget.org/packages/Microsoft.Extensions.Telemetry.Abstractions/)라는
확장 패키지가 제공한다.

## 사전 요구 사항

- [콘솔로 시작하기](/docs/languages/dotnet/logs/getting-started-console/)
  튜토리얼을 완료한다.

## 구현 단계

### 1. 필요한 패키지 설치

`Microsoft.Extensions.Telemetry.Abstractions` 패키지를 설치한다.

```shell
dotnet add package Microsoft.Extensions.Telemetry.Abstractions
```

### 2. 복합 데이터 타입 정의

복합 객체를 나타내는 struct를 만든다.

```csharp
public struct FoodRecallNotice
{
    public string? BrandName { get; set; }
    public string? ProductDescription { get; set; }
    public string? ProductType { get; set; }
    public string? RecallReasonDescription { get; set; }
    public string? CompanyName { get; set; }
}
```

### 3. LogPropertiesAttribute를 사용하는 로거 확장 메서드 만들기

다음을 사용하는 `ILogger` 확장 메서드를 로거용으로 정의한다.

```csharp
using Microsoft.Extensions.Logging;

internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Critical)]
    public static partial void FoodRecallNotice(
        this ILogger logger,
        [LogProperties(OmitReferenceName = true)] in FoodRecallNotice foodRecallNotice);
}
```

`[LogProperties(OmitReferenceName = true)]` attribute는 소스 생성기에 다음을
지시한다.

- `FoodRecallNotice`의 모든 프로퍼티를 개별 로그 속성으로 포함한다
- 속성 키에서 참조 이름(파라미터 이름)을 생략한다

### 4. 복합 객체 로깅

복합 객체의 인스턴스를 만들어 로깅한다.

```csharp
// 복합 객체 생성
var foodRecallNotice = new FoodRecallNotice
{
    BrandName = "Contoso",
    ProductDescription = "Salads",
    ProductType = "Food & Beverages",
    RecallReasonDescription = "due to a possible health risk from Listeria monocytogenes",
    CompanyName = "Contoso Fresh Vegetables, Inc.",
};

// 복합 객체 로깅
logger.FoodRecallNotice(foodRecallNotice);
```

### 5. 애플리케이션 실행

예를 들어 `dotnet run`으로 애플리케이션을 실행하면 콘솔에 로그 출력이 보여야 한다.

```text
LogRecord.Timestamp:               2024-01-12T19:01:16.0604084Z
LogRecord.CategoryName:            Program
LogRecord.Severity:                Fatal
LogRecord.SeverityText:            Critical
LogRecord.FormattedMessage:
LogRecord.Body:
LogRecord.Attributes (Key:Value):
    CompanyName: Contoso Fresh Vegetables, Inc.
    RecallReasonDescription: due to a possible health risk from Listeria monocytogenes
    ProductType: Food & Beverages
    ProductDescription: Salads
    BrandName: Contoso
LogRecord.EventId:                 252550133
LogRecord.EventName:               FoodRecallNotice
```

`FoodRecallNotice` 객체의 각 프로퍼티가 로그 레코드에 별도의 속성으로 나타나는 것을
확인할 수 있다.

## LogPropertiesAttribute 옵션

`LogPropertiesAttribute`는 프로퍼티가 로그에 포함되는 방식을 제어하는 여러 옵션을
제공한다.

- **OmitReferenceName**: `true`로 설정하면 속성 키에서 파라미터 이름을 생략한다.
  위 예제에서 속성 키는 "foodRecallNotice.BrandName"이 아니라 프로퍼티 이름(예:
  "BrandName")만 된다.

- **IncludeProperties**: 포함할 프로퍼티를 지정하는 데 사용한다. 지정하지 않으면
  모든 프로퍼티가 포함된다.

- **ExcludeProperties**: 로깅에서 제외할 프로퍼티를 지정하는 데 사용한다.

- **IncludeSensitive**: `true`로 설정하면 `[Sensitive]` attribute가 표시된
  프로퍼티가 로그에 포함된다. 기본값은 `false`다.

## 전체 예제

다음은 모든 내용을 합친 전체 예제다.

```csharp
using System;
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Logs;

// 복합 객체 정의
public struct FoodRecallNotice
{
    public string? BrandName { get; set; }
    public string? ProductDescription { get; set; }
    public string? ProductType { get; set; }
    public string? RecallReasonDescription { get; set; }
    public string? CompanyName { get; set; }
}

// 로거 확장 메서드
internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Critical)]
    public static partial void FoodRecallNotice(
        this ILogger logger,
        [LogProperties(OmitReferenceName = true)] in FoodRecallNotice foodRecallNotice);
}

// Main program
class Program
{
    static void Main(string[] args)
    {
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

        // 복합 객체 생성
        var foodRecallNotice = new FoodRecallNotice
        {
            BrandName = "Contoso",
            ProductDescription = "Salads",
            ProductType = "Food & Beverages",
            RecallReasonDescription = "due to a possible health risk from Listeria monocytogenes",
            CompanyName = "Contoso Fresh Vegetables, Inc.",
        };

        // 복합 객체 로깅
        logger.FoodRecallNotice(foodRecallNotice);

        Console.WriteLine("Press any key to exit");
        Console.ReadKey();
    }
}
```

## 더 알아보기

- [Microsoft.Extensions.Logging.LogPropertiesAttribute](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.logpropertiesattribute)
- [Microsoft.Extensions.Telemetry.Abstractions](https://github.com/dotnet/extensions/blob/main/src/Libraries/Microsoft.Extensions.Telemetry.Abstractions/README.md)
- [OpenTelemetry .NET의 로그 상관관계](/docs/languages/dotnet/logs/correlation/)
- [OpenTelemetry 로그 데이터 모델](/docs/specs/otel/logs/data-model/)
