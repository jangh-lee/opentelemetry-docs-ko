---
title: 로그 마스킹
description: 민감한 데이터를 위한 로그 마스킹을 구현하는 방법을 알아본다
sidebar:
  label: 마스킹
---

이 가이드는 OpenTelemetry .NET 로그에서 민감한 정보를 마스킹(redaction)하는 방법을 설명한다. 마스킹은 개인 식별 정보(PII), 자격 증명, 그 밖의 기밀 정보 같은 민감한 데이터를 보호하는 중요한 관행이다.

## 로그를 마스킹하는 이유

로그의 민감한 정보를 마스킹하는 것은 다음 측면에서 매우 중요하다.

1. **규정 준수**: GDPR, HIPAA, PCI DSS 같은 규제 요구사항을 충족한다
2. **보안**: 로그 파일이나 로그 관리 시스템에서 민감한 데이터가 노출되는 것을
   막는다
3. **개인정보 보호**: 개인 식별 정보(PII)를 제거해 사용자의 개인정보를
   보호한다
4. **위험 감소**: 로그 데이터 유출 시 영향을 최소화한다

## 기본 마스킹 프로세서 구현하기

OpenTelemetry에서는 로그 레코드를 내보내기 전에 수정할 수 있는 사용자 정의 프로세서를 만들 수 있다. 기본 마스킹 프로세서는 다음과 같이 만든다.

```csharp
using System.Collections;
using OpenTelemetry;
using OpenTelemetry.Logs;

internal sealed class MyRedactionProcessor : BaseProcessor<LogRecord>
{
    public override void OnEnd(LogRecord logRecord)
    {
        if (logRecord.Attributes != null)
        {
            logRecord.Attributes = new MyClassWithRedactionEnumerator(logRecord.Attributes);
        }
    }

    internal sealed class MyClassWithRedactionEnumerator : IReadOnlyList<KeyValuePair<string, object?>>
    {
        private readonly IReadOnlyList<KeyValuePair<string, object?>> state;

        public MyClassWithRedactionEnumerator(IReadOnlyList<KeyValuePair<string, object?>> state)
        {
            this.state = state;
        }

        public int Count => this.state.Count;

        public KeyValuePair<string, object?> this[int index]
        {
            get
            {
                var item = this.state[index];
                var entryVal = item.Value?.ToString();
                if (entryVal != null && entryVal.Contains("<secret>"))
                {
                    return new KeyValuePair<string, object?>(item.Key, "***REDACTED***");
                }

                return item;
            }
        }

        public IEnumerator<KeyValuePair<string, object?>> GetEnumerator()
        {
            for (var i = 0; i < this.Count; i++)
            {
                yield return this[i];
            }
        }

        IEnumerator IEnumerable.GetEnumerator()
        {
            return this.GetEnumerator();
        }
    }
}
```

이 프로세서는 각 로그 속성 값을 검사해 "<secret>" 문자열이 포함된 값을 "**_REDACTED_**"로 바꾼다.

## 마스킹 프로세서 사용하기

마스킹 프로세서를 사용하려면 OpenTelemetry 로깅 구성에 추가한다.

```csharp
using Microsoft.Extensions.Logging;
using OpenTelemetry.Logs;

// MyRedactionProcessor는 다른 곳에 정의되어 있다고 가정한다
// public class MyRedactionProcessor : BaseProcessor<LogRecord> { ... }

var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(logging =>
    {
        logging.AddProcessor(new MyRedactionProcessor());
        logging.AddConsoleExporter();
    });
});

var logger = loggerFactory.CreateLogger<Program>();
// 메시지는 MyRedactionProcessor가 마스킹한다
logger.FoodPriceChanged("", 9.99);

loggerFactory.Dispose();
```

이 코드를 실행하면 "<secret>"이 포함된 모든 로그 속성이 출력에서 마스킹된다.

## 고급 마스킹 전략

실제 애플리케이션에서는 SDK나 OTel 컬렉터(Collector) 프로세서를 이용한 더 정교한 마스킹 전략이 필요하다.

SDK를 사용하는 몇 가지 방법은 다음과 같다.

### 1. 정규 표현식 패턴 매칭

```csharp
public KeyValuePair<string, object?> this[int index]
{
    get
    {
        var item = this.state[index];
        var entryVal = item.Value?.ToString();
        if (entryVal != null)
        {
            // 신용카드 번호 마스킹
            var redactedValue = Regex.Replace(
                entryVal,
                @"\b(?:\d{4}[-\s]?){3}\d{4}\b",
                "***CARD-REDACTED***");

            // 이메일 주소 마스킹
            redactedValue = Regex.Replace(
                redactedValue,
                @"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b",
                "***EMAIL-REDACTED***");

            if (redactedValue != entryVal)
            {
                return new KeyValuePair<string, object?>(item.Key, redactedValue);
            }
        }

        return item;
    }
}
```

### 2. 필드 기반 마스킹

내용과 관계없이 특정 필드 이름을 마스킹하고 싶을 수 있다.

```csharp
public KeyValuePair<string, object?> this[int index]
{
    get
    {
        var item = this.state[index];

        // 민감한 필드를 이름으로 마스킹
        var sensitiveFields = new[] { "password", "ssn", "creditcard", "api_key" };
        if (sensitiveFields.Any(field => item.Key.Contains(field, StringComparison.OrdinalIgnoreCase)))
        {
            return new KeyValuePair<string, object?>(item.Key, "***REDACTED***");
        }

        return item;
    }
}
```

### 3. 부분 마스킹

일부 데이터 유형은 값의 일부를 보여주고 싶을 수 있다.

```csharp
public KeyValuePair<string, object?> this[int index]
{
    get
    {
        var item = this.state[index];
        var entryVal = item.Value?.ToString();

        if (item.Key.Equals("email", StringComparison.OrdinalIgnoreCase) && entryVal != null)
        {
            var parts = entryVal.Split('@');
            if (parts.Length == 2)
            {
                // 사용자 이름의 첫 글자와 도메인만 표시
                var redactedEmail = $"{parts[0][0]}***@{parts[1]}";
                return new KeyValuePair<string, object?>(item.Key, redactedEmail);
            }
        }

        return item;
    }
}
```

## ASP.NET Core와 통합하기

ASP.NET Core 애플리케이션에서는 다음과 같이 마스킹 프로세서를 통합할 수 있다.

```csharp
builder.Services.AddOpenTelemetry()
    .WithLogging(logging =>
    {
        logging.AddProcessor(new MyRedactionProcessor());
        logging.AddConsoleExporter();
    });
```

## 더 알아보기

- [.NET의 정규 표현식](https://learn.microsoft.com/dotnet/standard/base-types/regular-expressions)
