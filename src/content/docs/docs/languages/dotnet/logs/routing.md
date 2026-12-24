---
title: 로그를 서로 다른 대상으로 라우팅하기
description: 사용자 정의 프로세서로 단일 ILogger의 로그를 서로 다른 OTLP 대상으로 라우팅하는 방법을 알아본다.
sidebar:
  label: 라우팅
---

이 가이드는 사용자 정의 프로세서를 사용해 <strong>단일 `ILogger`</strong>의 로그를 서로 다른 OTLP 엔드포인트로 라우팅하는 방법을 설명한다. OpenTelemetry 명세 보충 지침에 설명된 [라우팅](/docs/specs/otel/logs/supplementary-guidelines/#routing) 패턴을 따른다.

## 로그를 라우팅하는 이유

애플리케이션의 모든 코드가 같은 `ILogger` 파이프라인을 사용하면서도 특정 로그는 한 백엔드로, 나머지는 다른 백엔드로 보내고 싶은 경우가 있다. 예를 들면 다음과 같다.

- **결제** 컴포넌트의 로그는 전용 컬렉터 엔드포인트(`OTLP2`)로 보내야 한다.
- 그 밖의 모든 로그는 기본 엔드포인트(`OTLP1`)로 보내야 한다.

애플리케이션에서 `ILoggerFactory` 인스턴스를 여러 개 만들고 호출자가 알맞은 것을 고르게 할 수 있다면, 대신 [전용 로깅 파이프라인](/docs/languages/dotnet/logs/dedicated-pipeline/)을 사용하는 것을 검토한다.

## 동작 방식

라우팅 결정은 프로세서 수준에서 각 `LogRecord`의 `CategoryName`을 검사해 내린다. 사용자 정의 프로세서는 카테고리 이름이 구성된 접두사로 시작하는지 확인하고, 레코드를 알맞은 내보내기 파이프라인으로 전달한다.

```text
ILogger (single pipeline)
   |
   v
LoggerProvider
   |
   v
RoutingProcessor (custom)
   +-- CategoryName starts with prefix --> ExportProcessor -> OtlpLogExporter (OTLP2)
   +-- otherwise --------------------------> ExportProcessor -> OtlpLogExporter (OTLP1)
```

1. 서로 다른 엔드포인트를 가리키는 `OtlpLogExporter` 인스턴스 두 개를
   만든다.
2. 각 익스포터를 `BatchLogRecordExportProcessor`로 감싼다.
3. 사용자 정의 `RoutingProcessor`는 `BaseProcessor<LogRecord>`를 확장하고
   `OnEnd`를 재정의한다. 로그 레코드의 `CategoryName`이 구성된 접두사로
   시작하는지 확인해 어느 내부 프로세서가 레코드를 받을지 결정한다.
4. 라우팅 프로세서는 `AddProcessor`로 `LoggerProvider`에
   등록한다.

## 구현

### 사용자 정의 라우팅 프로세서

`RoutingProcessor`는 각 로그 레코드의 `CategoryName`을 검사해 두 내부 프로세서 중 하나로 전달한다. 또한 `ForceFlush`, `Shutdown`, `Dispose`를 위임해 두 내보내기 파이프라인이 모두 제대로 비워지고 정리되도록 한다.

```csharp
using OpenTelemetry;
using OpenTelemetry.Logs;

internal sealed class RoutingProcessor : BaseProcessor<LogRecord>
{
    private readonly string categoryPrefix;
    private readonly BaseProcessor<LogRecord> defaultProcessor;
    private readonly BaseProcessor<LogRecord> paymentProcessor;

    public RoutingProcessor(
        string categoryPrefix,
        BaseProcessor<LogRecord> defaultProcessor,
        BaseProcessor<LogRecord> paymentProcessor)
    {
        this.categoryPrefix = categoryPrefix ?? throw new ArgumentNullException(nameof(categoryPrefix));
        this.defaultProcessor = defaultProcessor ?? throw new ArgumentNullException(nameof(defaultProcessor));
        this.paymentProcessor = paymentProcessor ?? throw new ArgumentNullException(nameof(paymentProcessor));
    }

    public override void OnEnd(LogRecord data)
    {
        if (data.CategoryName?.StartsWith(this.categoryPrefix, StringComparison.Ordinal) == true)
        {
            this.paymentProcessor.OnEnd(data);
        }
        else
        {
            this.defaultProcessor.OnEnd(data);
        }
    }

    protected override bool OnForceFlush(int timeoutMilliseconds)
    {
        var result1 = this.defaultProcessor.ForceFlush(timeoutMilliseconds);
        var result2 = this.paymentProcessor.ForceFlush(timeoutMilliseconds);
        return result1 && result2;
    }

    protected override bool OnShutdown(int timeoutMilliseconds)
    {
        var result1 = this.defaultProcessor.Shutdown(timeoutMilliseconds);
        var result2 = this.paymentProcessor.Shutdown(timeoutMilliseconds);
        return result1 && result2;
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            this.defaultProcessor.Dispose();
            this.paymentProcessor.Dispose();
        }

        base.Dispose(disposing);
    }
}
```

### LoggerProvider에 라우팅 프로세서 등록하기

라우팅 프로세서를 `LoggerProvider`에 등록한다. 아래의 두 로거는 같은 `ILoggerFactory`와 `LoggerProvider` 파이프라인을 공유하지만, 로그 레코드는 카테고리 이름에 따라 서로 다른 OTLP 대상으로 라우팅된다.

```csharp
using Microsoft.Extensions.Logging;
using OpenTelemetry;
using OpenTelemetry.Exporter;
using OpenTelemetry.Logs;

// 서로 다른 대상을 가리키는 OTLP 익스포터 두 개를 만든다.
var otlpExporter1 = new OtlpLogExporter(new OtlpExporterOptions
{
    Endpoint = new Uri("http://localhost:4317"), // OTLP destination 1
});

var otlpExporter2 = new OtlpLogExporter(new OtlpExporterOptions
{
    Endpoint = new Uri("http://localhost:4318"), // OTLP destination 2
});

// 각 익스포터를 BatchLogRecordExportProcessor로 감싼다.
var defaultExportProcessor = new BatchLogRecordExportProcessor(otlpExporter1);
var paymentExportProcessor = new BatchLogRecordExportProcessor(otlpExporter2);

// 라우팅 프로세서를 만든다. 카테고리 이름이 "Payment."로 시작하는
// 로그는 OTLP2로, 나머지는 모두 OTLP1로 보낸다.
var routingProcessor = new RoutingProcessor(
    categoryPrefix: "Payment.",
    defaultProcessor: defaultExportProcessor,
    paymentProcessor: paymentExportProcessor);

var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(logging =>
    {
        logging.AddProcessor(routingProcessor);

        // 선택 사항: 모든 로그를 로컬에서 볼 수 있도록 콘솔 익스포터도 추가한다.
        logging.AddConsoleExporter();
    });
});

// 두 로거는 같은 ILoggerFactory / LoggerProvider 파이프라인을 공유한다.
var orderLogger = loggerFactory.CreateLogger("Order.Processing");
var paymentLogger = loggerFactory.CreateLogger("Payment.Processing");

orderLogger.LogInformation("Processing order {OrderId}.", "ORD-001");     // --> OTLP1
paymentLogger.LogInformation("Processing payment {PaymentId}.", "PAY-001"); // --> OTLP2
orderLogger.LogInformation("Order {OrderId} completed.", "ORD-001");      // --> OTLP1

// 애플리케이션이 종료되기 전에 로거 팩토리를 해제한다.
// 남은 로그를 플러시하고 로깅 파이프라인을 종료한다.
loggerFactory.Dispose();
```

## 주요 고려 사항

- **라우팅 조건은 로그 레코드마다 평가된다.** 로직을 가볍게 유지한다. 로그를
  내보낼 때마다 동기적으로 실행된다.
- **라이프사이클 관리.** 모든 내보내기 파이프라인이 제대로 비워지고
  정리되도록, 라우팅 프로세서가 `ForceFlush`, `Shutdown`, `Dispose`를 모든
  내부 프로세서에 위임하는지 확인한다.
- **단일 파이프라인.** `ILoggerFactory`와 `LoggerProvider`가 하나이므로,
  컴포넌트가 여러 로거를 알지 못하는 의존성 주입 환경에서 잘
  동작한다.

## 더 읽을거리

- OpenTelemetry .NET 리포지터리의 전체 실행 가능 예제:
  [`docs/logs/routing`](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/docs/logs/routing)
- OpenTelemetry 명세 보충 지침의
  [라우팅](/docs/specs/otel/logs/supplementary-guidelines/#routing)
- [전용 로깅 파이프라인 설정](/docs/languages/dotnet/logs/dedicated-pipeline/):
  애플리케이션에서 `ILoggerFactory` 인스턴스를 여러 개 사용할 수 있을 때의 대안
