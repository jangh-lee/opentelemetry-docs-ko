---
title: 모범 사례
description: 로그에 OpenTelemetry .NET을 사용하는 모범 사례를 알아본다
---

로그에 OpenTelemetry .NET을 최대한 활용하려면 다음 모범 사례를 따른다.

## 로깅 API

<a id="ilogger"></a>

### ILogger

.NET은
[`Microsoft.Extensions.Logging.ILogger`](https://docs.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger)
인터페이스([`ILogger<TCategoryName>`](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger-1)
포함)를 통해 고성능 구조화 로깅을 지원해, 애플리케이션 동작을 모니터링하고 문제를
진단할 수 있게 한다.

#### 패키지 버전

사용 중인 .NET 런타임 버전과 관계없이,
[Microsoft.Extensions.Logging](https://www.nuget.org/packages/Microsoft.Extensions.Logging/)
패키지의 최신 안정 버전에 있는
[`ILogger`](https://docs.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger)
인터페이스([`ILogger<TCategoryName>`](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger-1)
포함)를 사용한다.

- [OpenTelemetry .NET SDK](/docs/languages/dotnet/)의 최신 안정 버전을 사용한다면
  패키지 의존성으로 이미 처리되므로 `Microsoft.Extensions.Logging` 패키지의 버전은
  걱정하지 않아도 된다.
- 버전 `3.1.0`부터 .NET 런타임 팀은 메이저 버전이 올라가도
  `Microsoft.Extensions.Logging`의 하위 호환성에 높은 기준을 유지하고 있으므로,
  여기서 호환성은 문제가 되지 않는다.

#### 로거 가져오기

`ILogger` 인터페이스를 사용하려면 먼저 로거를 가져와야 한다. 로거를 가져오는 방법은
두 가지에 따라 달라진다.

- 빌드하는 애플리케이션의 유형.
- 로그를 남기려는 위치.

일반적인 규칙은 다음과 같다.

- [의존성 주입(DI)](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)을
  사용하는 애플리케이션(예: [ASP.NET Core](https://learn.microsoft.com/aspnet/core),
  [.NET Worker](https://learn.microsoft.com/dotnet/core/extensions/workers))을
  빌드한다면 대부분의 경우 DI가 제공하는 로거를 사용해야 한다. DI 로깅
  파이프라인을 사용할 수 있게 되기 전이나 DI 로깅 파이프라인이 dispose된 후에 로그를
  남기려는 특수한 경우도 있다. 자세한 내용은
  [.NET 공식 문서](https://learn.microsoft.com/dotnet/core/extensions/logging#integration-with-hosts-and-dependency-injection)와
  [5분 만에 OpenTelemetry .NET 로그 시작하기 - ASP.NET Core 애플리케이션](/docs/languages/dotnet/logs/getting-started-aspnetcore/)
  튜토리얼을 참고한다.
- DI 없이 애플리케이션을 빌드한다면
  [LoggerFactory](#loggerfactory) 인스턴스를 만들고 OpenTelemetry가 이를 사용하도록
  구성한다. 자세한 내용은
  [5분 만에 OpenTelemetry .NET 로그 시작하기 - 콘솔 애플리케이션](/docs/languages/dotnet/logs/getting-started-console/)
  튜토리얼을 참고한다.

로그 카테고리 이름에는 점으로 구분한
[UpperCamelCase](https://en.wikipedia.org/wiki/Camel_case)를 사용하면
[로그를 필터링](#log-filtering)하기 편하다. 일반적인 관례는 정규화된 클래스 이름을
사용하고, 더 분류하고 싶으면 하위 카테고리 이름을 덧붙이는 것이다. 자세한 내용은
[.NET 공식 문서](https://learn.microsoft.com/dotnet/core/extensions/logging#log-category)를
참고한다. 예를 들면 다음과 같다.

```csharp
loggerFactory.CreateLogger<MyClass>(); // this is equivalent to CreateLogger("MyProduct.MyLibrary.MyClass")
loggerFactory.CreateLogger("MyProduct.MyLibrary.MyClass"); // use the fully qualified class name
loggerFactory.CreateLogger("MyProduct.MyLibrary.MyClass.DatabaseOperations"); // append a subcategory name
loggerFactory.CreateLogger("MyProduct.MyLibrary.MyClass.FileOperations"); // append another subcategory name
```

로거를 너무 자주 만들지 않는다. 로거가 아주 비싸지는 않지만 CPU와 메모리 비용이
들며, 애플리케이션 전체에서 재사용하도록 만들어졌다.

#### 로그 메시지 작성

구조화 로깅을 사용한다.

- 구조화 로깅은 비구조화 로깅보다 효율적이다.
  - 로그 메시지 전체가 아니라 개별 키-값 쌍 단위로 필터링하고 가릴 수 있다.
  - 저장과 인덱싱이 더 효율적이다.
- 구조화 로깅은 로그를 관리하고 활용하기 쉽게 만든다.

예를 들면 다음과 같다.

```csharp
var food = "tomato";
var price = 2.99;

logger.LogInformation("Hello from {food} {price}.", food, price);
```

문자열 보간을 피한다. 예를 들면 다음과 같다.

:::caution
다음 코드는
[문자열 보간](https://learn.microsoft.com/dotnet/csharp/tutorials/string-interpolation)
때문에 성능이 나쁘다.
:::

```csharp
var food = "tomato";
var price = 2.99;

logger.LogInformation($"Hello from {food} {price}.");
```

최상의 성능을 내려면
[컴파일 타임 로깅 소스 생성](https://docs.microsoft.com/dotnet/core/extensions/logger-message-generator)
패턴을 사용한다. 예를 들면 다음과 같다.

```csharp
var food = "tomato";
var price = 2.99;

logger.SayHello(food, price);

internal static partial class LoggerExtensions
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Hello from {food} {price}.")]
    public static partial void SayHello(this ILogger logger, string food, double price);
}
```

:::note
[LoggerMessageAttribute](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.loggermessageattribute)를
사용할 때는
[EventId](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.eventid)를
명시적으로 전달할 필요가 없다. 코드 생성 중에 메서드 이름의 해시를 기반으로 변하지
않는 `EventId`가 자동으로 할당된다.
:::

복합 객체를 로깅해야 한다면
[Microsoft.Extensions.Telemetry.Abstractions](https://www.nuget.org/packages/Microsoft.Extensions.Telemetry.Abstractions/)의
[LogPropertiesAttribute](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.logpropertiesattribute)를
사용한다. 자세한 내용은
[복합 객체 로깅](/docs/languages/dotnet/logs/complex-objects/) 튜토리얼을 확인한다.

[LoggerExtensions](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.loggerextensions)의
확장 메서드는 피한다. 이 메서드들은 성능에 최적화되어 있지 않다. 예를 들면 다음과
같다.

:::caution
다음 코드는
[박싱](https://learn.microsoft.com/dotnet/csharp/programming-guide/types/boxing-and-unboxing)
때문에 성능이 나쁘다.
:::

```csharp
var food = "tomato";
var price = 2.99;

logger.LogInformation("Hello from {food} {price}.", food, price);
```

[`ILogger.IsEnabled`](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.ilogger.isenabled)는
엄격한 기준을 두고 사용한다.

로깅 API는 대부분의 로거가 특정 로그 레벨에 대해 **비활성화**된 상황에 고도로
최적화되어 있다. 로깅 전에 `IsEnabled`를 추가로 호출해도 성능이 좋아지지 않는다.
예를 들면 다음과 같다.

:::caution
다음 코드의 `logger.IsEnabled(LogLevel.Information)` 호출은 성능에 아무 이득이
없다.
:::

```csharp
var food = "tomato";
var price = 2.99;

if (logger.IsEnabled(LogLevel.Information)) // do not do this, there is no perf gain
{
    logger.SayHello(food, price);
}

internal static partial class LoggerExtensions
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Hello from {food} {price}.")]
    public static partial void SayHello(this ILogger logger, string food, double price);
}
```

인수를 평가하는 비용이 클 때는 `IsEnabled`가 성능에 도움이 될 수 있다. 예를 들어
다음 코드에서는 로거가 활성화되어 있지 않으면 `Database.GetFoodPrice` 호출을
건너뛴다.

```csharp
if (logger.IsEnabled(LogLevel.Information))
{
    logger.SayHello(food, Database.GetFoodPrice(food));
}
```

위와 같은 상황에서 `IsEnabled`가 어느 정도 성능 이득을 줄 수 있지만, 대부분의
사용자에게는 더 많은 문제를 일으킬 수 있다. 예를 들어 이제 코드의 성능이 어떤
로거가 활성화되었는지에 좌우되며, 인수 평가에 상당한 부작용이 있다면 그 부작용이
로깅 구성에 좌우되는 것은 말할 것도 없다.

컴파일 타임 소스 생성기를 사용할 때는 예외를 로깅하는 데 전용 파라미터를 사용한다.
예를 들면 다음과 같다.

```csharp
var food = "tomato";
var price = 2.99;

try
{
    // 로직 실행

    logger.SayHello(food, price);
}
catch (Exception ex)
{
    logger.SayHelloFailure(ex, food, price);
}

internal static partial class LoggerExtensions
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Hello from {food} {price}.")]
    public static partial void SayHello(this ILogger logger, string food, double price);

    [LoggerMessage(Level = LogLevel.Error, Message = "Could not say hello from {food} {price}.")]
    public static partial void SayHelloFailure(this ILogger logger, Exception exception, string food, double price);
}
```

:::note
컴파일 타임 소스 생성기를 사용하면 처음 감지되는 `Exception` 파라미터가 자동으로
특별 처리된다. 이 파라미터는 메시지 템플릿에 **포함해서는 안 된다**. 자세한 내용은
[로그 메서드 구조](https://learn.microsoft.com/dotnet/core/extensions/logger-message-generator#log-method-anatomy)를
참고한다.
:::

로깅 확장 메서드를 사용할 때는 예외를 로깅하는 전용 오버로드를 사용해야 한다.

```csharp
var food = "tomato";
var price = 2.99;

try
{
    // 로직 실행

    logger.LogInformation("Hello from {food} {price}.", food, price);
}
catch (Exception ex)
{
    logger.LogError(ex, "Could not say hello from {food} {price}.", food, price);
}
```

메시지 템플릿에 예외 세부 정보를 넣지 않는다. 예를 들면 다음과 같다.

OpenTelemetry 명세는 `Exception` 세부 정보를 위한
[전용 속성을 정의](/docs/specs/semconv/exceptions/)하므로 올바른 `Exception` API를
사용해야 한다. 다음 예제는 **하지 말아야 할** 방식을 보여준다. 이 경우 세부 정보가
사라지지는 않지만 전용 속성도 추가되지 않는다.

```csharp
var food = "tomato";
var price = 2.99;

try
{
    // 로직 실행

    logger.SayHello(food, price);
}
catch (Exception ex)
{
    logger.SayHelloFailure(food, price, ex.Message);
}

internal static partial class LoggerExtensions
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Hello from {food} {price}.")]
    public static partial void SayHello(this ILogger logger, string food, double price);

    // 나쁨 - 예외는 메시지 템플릿에 넣지 않는다. 전용 파라미터를 사용한다.
    [LoggerMessage(Level = LogLevel.Error, Message = "Could not say hello from {food} {price} {message}.")]
    public static partial void SayHelloFailure(this ILogger logger, string food, double price, string message);
}
```

```csharp
var food = "tomato";
var price = 2.99;

try
{
    // 로직 실행

    logger.LogInformation("Hello from {food} {price}.", food, price);
}
catch (Exception ex)
{
    // 나쁨 - 예외는 메시지 템플릿에 넣지 않는다. 전용 파라미터를 사용한다.
    logger.LogError("Could not say hello from {food} {price} {message}.", food, price, ex.Message);
}
```

<a id="loggerfactory"></a>

## LoggerFactory

많은 경우
[Microsoft.Extensions.Logging.LoggerFactory](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.loggerfactory)를
직접 다루지 않고도 [ILogger](#ilogger)를 사용할 수 있다. 이 절은
`LoggerFactory`를 명시적으로 만들고 관리해야 하는 사용자를 위한 것이다.

`LoggerFactory` 인스턴스를 너무 자주 만들지 않는다. `LoggerFactory`는 상당히 비싸며
애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션은 프로세스당
`LoggerFactory` 인스턴스 하나면 충분하다.

직접 만든
[LoggerFactory](https://learn.microsoft.com/dotnet/api/microsoft.extensions.logging.loggerfactory)
인스턴스는 라이프사이클을 관리한다.

- 애플리케이션이 끝나기 전에 `LoggerFactory` 인스턴스를 dispose하지 않으면, 제대로
  플러시되지 않아 로그가 유실될 수 있다.
- `LoggerFactory` 인스턴스를 너무 일찍 dispose하면, 이후 그 로거 팩토리와 연결된
  로깅 API 호출은 아무 작업도 하지 않게(즉, 로그가 내보내지지 않게) 될 수 있다.

<a id="log-correlation"></a>

## 로그 상관관계

OpenTelemetry에서 로그는 [트레이스](/docs/languages/dotnet/traces/)와 자동으로
상관관계가 연결된다. 자세한 내용은
[로그 상관관계](/docs/languages/dotnet/logs/correlation/) 튜토리얼을 확인한다.

<a id="log-filtering"></a>

## 로그 필터링

더 고급 필터링과 샘플링은 .NET 팀이 .NET 9 시기에 다룰 계획이다. 진행 상황을
추적하거나 피드백과 제안을 남기려면 이
[런타임 이슈](https://github.com/dotnet/runtime/issues/82465)를 사용한다.

## 로그 가리기(redaction)

로그에는 비밀번호나 신용카드 번호 같은 민감한 정보가 담길 수 있으므로, 개인정보
침해와 보안 사고를 막으려면 적절히 가려야 한다. 자세한 내용은
[로그 가리기](/docs/languages/dotnet/logs/redaction/) 튜토리얼을 확인한다.
