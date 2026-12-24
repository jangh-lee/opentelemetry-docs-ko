---
title: 전용 로깅 파이프라인 설정
description: 특정 로그를 위한 전용 로깅 파이프라인을 설정하는 방법을 알아본다
sidebar:
  label: 전용 파이프라인
---

이 가이드에서는 일반 애플리케이션 로그와 다른 대상으로 보내야 하는 특정 로그를 위한
전용 로깅 파이프라인을 만드는 방법을 설명한다.

## 전용 파이프라인을 사용하는 이유

전용 로깅 파이프라인을 사용할 만한 상황은 여러 가지다.

1. **보안 로그**: 보안 관련 로그를 전문 보안 정보 및 이벤트 관리(SIEM) 시스템으로
   보낸다.
2. **감사 로그**: 감사 로그를 규정을 준수하는 저장 시스템으로 보낸다.
3. **액세스 로그**: 사용자 액세스 로그를 애플리케이션 로그와 분리한다.
4. **디버깅**: 문제를 해결하는 동안 상세한 디버깅 로그를 별도의 대상으로 보낸다.

전용 파이프라인을 사용하면 무엇보다 다음을 할 수 있다.

- 특정 로그에 다른 프로세서와 익스포터를 적용한다.
- 로그 보존 정책을 독립적으로 제어한다.
- 접근 권한을 따로 관리한다.
- 각 시스템에 관련 로그만 보내 성능을 최적화한다.

## 전용 로깅 파이프라인 만들기

전용 로깅 파이프라인을 만들려면 다음이 필요하다.

1. 전용 로거 인터페이스를 만든다.
2. 이 인터페이스의 로거 프로바이더를 구현한다.
3. 이 프로바이더에 OpenTelemetry를 구성한다.
4. 전용 로깅 서비스를 등록한다.

전체 예제를 단계별로 살펴본다.

### 1단계: 전용 로거 인터페이스 정의

먼저 전용 로거의 인터페이스를 만든다.

```csharp
namespace DedicatedLogging
{
    // 전용 로거를 구분하기 위한 마커 인터페이스
    public interface IDedicatedLogger
    {
    }

    // 제네릭 전용 로거(ILogger<T>와 같은 패턴을 따른다)
    public interface IDedicatedLogger<T> : IDedicatedLogger, ILogger<T>
    {
    }
}
```

### 2단계: 로거 프로바이더 구현

다음으로 전용 로거의 구현을 만든다.

```csharp
namespace DedicatedLogging
{
    internal class DedicatedLogger<T> : IDedicatedLogger<T>
    {
        private readonly ILogger<T> _logger;

        public DedicatedLogger(ILoggerFactory loggerFactory)
        {
            _logger = loggerFactory.CreateLogger<T>();
        }

        // ILogger 구현 메서드
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => _logger.BeginScope(state);
        public bool IsEnabled(LogLevel logLevel) => _logger.IsEnabled(logLevel);
        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
            => _logger.Log(logLevel, eventId, state, exception, formatter);
    }
}
```

### 3단계: 구성을 위한 확장 메서드 만들기

전용 로깅 서비스를 등록하는 확장 메서드를 만든다.

```csharp
namespace DedicatedLogging
{
    public static class DedicatedLoggingExtensions
    {
        public static IServiceCollection AddDedicatedLogging(
            this IServiceCollection services,
            IConfiguration? configuration = null,
            Action<OpenTelemetryLoggerOptions>? configure = null)
        {
            // 전용 로깅 파이프라인을 위한 전용 LoggerFactory 생성
            services.AddSingleton<ILoggerFactory>(sp =>
            {
                var factory = LoggerFactory.Create(builder =>
                {
                    // OpenTelemetry를 로깅 프로바이더로 추가
                    builder.AddOpenTelemetry(options =>
                    {
                        // 구성이 제공되면 적용
                        if (configuration != null)
                        {
                            options.SetResourceBuilder(
                                ResourceBuilder.CreateDefault()
                                    .AddService(configuration["ServiceName"] ?? "dedicated-logging-service"));
                        }

                        // 사용자 정의 구성이 제공되면 적용
                        configure?.Invoke(options);
                    });
                });

                return factory;
            });

            // 전용 로거 등록
            services.AddTransient(typeof(IDedicatedLogger<>), typeof(DedicatedLogger<>));

            return services;
        }
    }
}
```

### 4단계: 애플리케이션에서 전용 로거 사용

이제 ASP.NET Core 애플리케이션에서 전용 로거를 사용할 수 있다.

```csharp
using DedicatedLogging;
using OpenTelemetry.Logs;

var builder = WebApplication.CreateBuilder(args);

// 일반 앱 로그용 기본 파이프라인 설정
builder.Services.AddOpenTelemetry()
    .WithLogging(logging =>
    {
        logging.AddConsoleExporter();
        // 기본 로깅 대상에 맞게 구성
    });

// 전용 로그용 보조 파이프라인 설정
builder.Services.AddDedicatedLogging(
    builder.Configuration.GetSection("DedicatedLogging"),
    logging =>
    {
        logging.AddConsoleExporter();
        // 전용 로깅 대상에 맞게 다르게 구성한다
        // 예:
        // logging.AddOtlpExporter(o => o.Endpoint = new Uri("https://security-logs.example.com"));
    });

var app = builder.Build();

app.MapGet("/", (HttpContext context, ILogger<Program> logger, IDedicatedLogger<Program> dedicatedLogger) =>
{
    // 기본 파이프라인에 기록되는 표준 로그
    logger.LogInformation("Standard application log");

    // 전용 파이프라인에 기록되는 전용 로그
    dedicatedLogger.LogInformation("Request initiated from {IpAddress}",
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown");

    return "Hello from OpenTelemetry Logs!";
});

app.Run();
```

### 5단계: 소스 생성 로깅 메서드 사용

성능을 높이려면 `LoggerMessage` attribute를 사용해 로깅 메서드를 생성할 수 있다.

```csharp
internal static partial class LoggerExtensions
{
    [LoggerMessage(LogLevel.Information, "Food `{name}` price changed to `{price}`.")]
    public static partial void FoodPriceChanged(this ILogger logger, string name, double price);

    [LoggerMessage(LogLevel.Information, "Request initiated from `{ipAddress}`.")]
    public static partial void RequestInitiated(this IDedicatedLogger logger, string ipAddress);
}
```

## 구성

전용 로깅 파이프라인은 `appsettings.json`으로 구성할 수 있다.

```json
{
  "DedicatedLogging": {
    "ServiceName": "security-logs",
    "ExportEndpoint": "https://security-logs.example.com",
    "BatchSize": 512
  }
}
```

그런 다음 시작 코드에서 이 구성을 바인딩한다.

```csharp
builder.Services.AddDedicatedLogging(
    builder.Configuration.GetSection("DedicatedLogging"),
    logging =>
    {
        var config = builder.Configuration.GetSection("DedicatedLogging");
        var endpoint = config["ExportEndpoint"];

        if (!string.IsNullOrEmpty(endpoint))
        {
            logging.AddOtlpExporter(o =>
            {
                o.Endpoint = new Uri(endpoint);
            });
        }
    });
```

## 더 알아보기

- [ASP.NET Core 의존성 주입](https://learn.microsoft.com/aspnet/core/fundamentals/dependency-injection)
- [OpenTelemetry 구성](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/src/OpenTelemetry)
- [.NET의 고성능 로깅](https://learn.microsoft.com/dotnet/core/extensions/logger-message-generator)
