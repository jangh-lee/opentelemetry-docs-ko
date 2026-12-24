---
title: 로그 상관관계
description: OpenTelemetry .NET에서 로그와 트레이스의 상관관계를 연결하는 방법을 알아본다
sidebar:
  label: 상관관계
---

이 가이드에서는 OpenTelemetry .NET에서 로그와 트레이스의 상관관계를 연결하는 방법을
설명한다.

## 상관관계를 위한 로깅 데이터 모델 지원

[OpenTelemetry 로깅 데이터 모델](/docs/specs/otel/logs/data-model/#trace-context-fields)은
로그를 스팬(.NET의 `Activity`)과 연결할 수 있는 필드를 정의한다. `TraceId`와
`SpanId` 필드로 로그를 해당 `Activity`와 연결할 수 있다.

## OpenTelemetry .NET의 자동 상관관계

OpenTelemetry .NET SDK에서는 상관관계를 활성화하기 위해 사용자가 할 일이 없다.
SDK는 활성 activity(즉, `Activity.Current`)가 있으면 거기에서 `TraceId`, `SpanId`,
`TraceFlags` 필드를 채워 로그와 `Activity`의 상관관계를 자동으로 연결한다.

## 예시

다음은 활성 `Activity` 컨텍스트 안에서 로그를 내보내는 방법을 보여주는 간단한
예제다.

```csharp
using System;
using System.Diagnostics;
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

// OpenTelemetry를 사용하는 로거 팩토리 생성
using var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(options =>
    {
        options.AddConsoleExporter();
    });
});

// tracer provider 생성
using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource("MyCompany.MyProduct.MyLibrary")
    .AddConsoleExporter()
    .Build();

// 로거 인스턴스 가져오기
var logger = loggerFactory.CreateLogger<Program>();

// activity source 생성
var activitySource = new ActivitySource("MyCompany.MyProduct.MyLibrary");

// activity 시작
using (var activity = activitySource.StartActivity("SayHello"))
{
    // activity 컨텍스트 안에서 로깅
    logger.FoodPriceChanged("artichoke", 9.99);
}

// 구조화 로깅용 확장 메서드 정의
internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Information, "Food `{name}` price changed to `{price}`.")]
    public static partial void FoodPriceChanged(this ILogger logger, string name, double price);
}
```

애플리케이션을 실행하면 콘솔에 다음 출력이 표시된다.

```text
LogRecord.Timestamp:               2024-01-26T17:55:39.2273475Z
LogRecord.TraceId:                 aed89c3b250fb9d8e16ccab1a4a9bbb5
LogRecord.SpanId:                  bd44308753200c58
LogRecord.TraceFlags:              Recorded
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

Activity.TraceId:            aed89c3b250fb9d8e16ccab1a4a9bbb5
Activity.SpanId:             bd44308753200c58
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: MyCompany.MyProduct.MyLibrary
Activity.DisplayName:        SayHello
Activity.Kind:               Internal
Activity.StartTime:          2024-01-26T17:55:39.2223849Z
Activity.Duration:           00:00:00.0361682
...
```

보다시피 `LogRecord`에는 `Activity`의 값과 일치하는 `TraceId`와 `SpanId` 필드가
자동으로 들어 있다. 로그가 활성 `Activity` 컨텍스트 안에서 생성되었기 때문이다.

[콘솔로 시작하기](/docs/languages/dotnet/logs/getting-started-console/) 가이드에서는
`Activity` 컨텍스트 밖에서 로깅했으므로 `LogRecord`의 이 상관관계 필드가 채워지지
않았다.

## 웹 애플리케이션

ASP.NET Core 같은 웹 애플리케이션에서는 요청 컨텍스트 안에서 남긴 모든 로그가
들어오는 요청을 나타내는 `Activity`와 자동으로 연결되므로, 특정 요청과 관련된 모든
로그를 쉽게 찾을 수 있다.

## 로그 상관관계의 이점

로그 상관관계는 여러 이점을 제공한다.

1. **통합 뷰**: 옵저버빌리티 도구의 통합 뷰에서 로그와 트레이스를 함께 볼 수 있다.
2. **컨텍스트 보강**: 로그가 트레이스 컨텍스트로 보강되어 더 많은 정보를 담는다.
3. **문제 해결**: 문제를 디버깅할 때 특정 트레이스와 관련된 모든 로그를 빠르게
   찾는다.
4. **성능 분석**: 무엇이 애플리케이션 성능에 영향을 주는지 파악한다.

## 더 알아보기

- [OpenTelemetry .NET 트레이싱 API](https://learn.microsoft.com/dotnet/api/system.diagnostics)
- [OpenTelemetry 명세 - 로그 데이터 모델](/docs/specs/otel/logs/data-model/)
