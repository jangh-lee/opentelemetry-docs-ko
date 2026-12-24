---
title: 계측
description: OpenTelemetry .NET 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

:::note
이 페이지에서는 코드에 트레이스, 메트릭, 로그를 수동으로 추가하는 방법을 배운다.
계측을 한 종류만 사용해야 하는 것은 아니다.
[자동 계측](/docs/zero-code/dotnet/)으로 시작한 다음 필요에 따라 수동 계측으로
코드를 보강할 수도 있다.

또한 코드가 의존하는 라이브러리는 이미 계측되어 있거나
[계측 라이브러리](/docs/languages/dotnet/libraries/)가 있을 수 있으므로 계측 코드를
직접 작성하지 않아도 된다.
:::

## 용어에 관한 참고

.NET은 OpenTelemetry를 지원하는 다른 언어·런타임과 다르다.
[트레이싱 API](/docs/concepts/signals/traces/)는
[System.Diagnostics](https://docs.microsoft.com/dotnet/api/system.diagnostics)
API로 구현되며, `ActivitySource`와 `Activity` 같은 기존 구성 요소를 내부적으로
OpenTelemetry를 준수하도록 용도를 바꿔 사용한다.

하지만 .NET 개발자가 애플리케이션을 계측하려면 여전히 알아야 하는 OpenTelemetry
API와 용어가 있으며, 여기서는 이를 `System.Diagnostics` API와 함께 다룬다.

`System.Diagnostics` API 대신 OpenTelemetry API를 사용하려면
[트레이싱용 OpenTelemetry API Shim 문서](/docs/languages/dotnet/shim/)를 참고한다.

<a id="example-app"></a>

## 예제 앱 준비

이 페이지에서는 수동 계측을 배울 수 있도록
[시작하기](/docs/languages/dotnet/getting-started/)의 예제 앱을 수정한 버전을
사용한다.

예제 앱을 꼭 사용할 필요는 없다. 자신의 앱이나 라이브러리를 계측하려면 여기의
안내를 따라 자신의 코드에 맞게 적용한다.

<a id="example-app-prerequisites"></a>

### 사전 준비

- [.NET SDK](https://dotnet.microsoft.com/download/dotnet) 6 이상

### HTTP 서버 만들고 실행하기

먼저 `dotnet-otel-example`이라는 새 디렉터리에 환경을 설정한다. 그 디렉터리에서
다음 명령을 실행한다.

```shell
dotnet new web
```

라이브러리 계측과 독립 실행 앱 계측의 차이를 분명히 보이기 위해 주사위 굴리기를
라이브러리 파일로 분리하고, 앱 파일에서 이를 의존성으로 가져온다.

`Dice.cs`라는 라이브러리 파일을 만들고 다음 코드를 추가한다.

```csharp
/*Dice.cs*/

public class Dice
{
    private int min;
    private int max;

    public Dice(int min, int max)
    {
        this.min = min;
        this.max = max;
    }

    public List<int> rollTheDice(int rolls)
    {
        List<int> results = new List<int>();

        for (int i = 0; i < rolls; i++)
        {
            results.Add(rollOnce());
        }

        return results;
    }

    private int rollOnce()
    {
        return Random.Shared.Next(min, max + 1);
    }
}
```

앱 파일 `DiceController.cs`를 만들고 다음 코드를 추가한다.

```csharp
/*DiceController.cs*/

using Microsoft.AspNetCore.Mvc;
using System.Net;


public class DiceController : ControllerBase
{
    private ILogger<DiceController> logger;

    public DiceController(ILogger<DiceController> logger)
    {
        this.logger = logger;
    }

    [HttpGet("/rolldice")]
    public List<int> RollDice(string player, int? rolls)
    {
        if(!rolls.HasValue)
        {
            logger.LogError("Missing rolls parameter");
            throw new HttpRequestException("Missing rolls parameter", null, HttpStatusCode.BadRequest);
        }

        var result = new Dice(1, 6).rollTheDice(rolls.Value);

        if (string.IsNullOrEmpty(player))
        {
            logger.LogInformation("Anonymous player is rolling the dice: {result}", result);
        }
        else
        {
            logger.LogInformation("{player} is rolling the dice: {result}", player, result);
        }

        return result;
    }
}
```

Program.cs 파일의 내용을 다음 코드로 바꾼다.

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

var app = builder.Build();

app.MapControllers();

app.Run();
```

`Properties` 하위 디렉터리에서 `launchSettings.json`의 내용을 다음으로 바꾼다.

```json
{
  "$schema": "http://json.schemastore.org/launchsettings.json",
  "profiles": {
    "http": {
      "commandName": "Project",
      "dotnetRunMessages": true,
      "launchBrowser": true,
      "applicationUrl": "http://localhost:8080",
      "environmentVariables": {
        "ASPNETCORE_ENVIRONMENT": "Development"
      }
    }
  }
}
```

동작하는지 확인하려면 다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서
<http://localhost:8080/rolldice?rolls=12>를 연다.

```sh
dotnet run
```

브라우저 창에 다음과 같이 숫자 12개의 목록이 보여야 한다.

```text
[5,6,5,3,6,1,2,5,4,4,2,4]
```

## 수동 계측 설정

### 의존성

다음 OpenTelemetry NuGet 패키지를 설치한다.

[OpenTelemetry.Exporter.Console](https://www.nuget.org/packages/OpenTelemetry.Exporter.Console)

[OpenTelemetry.Extensions.Hosting](https://www.nuget.org/packages/OpenTelemetry.Extensions.Hosting)

```sh
dotnet add package OpenTelemetry.Exporter.Console
dotnet add package OpenTelemetry.Extensions.Hosting
```

ASP.NET Core 기반 애플리케이션이라면 AspNetCore 계측 패키지도 설치한다.

[OpenTelemetry.Instrumentation.AspNetCore](https://www.nuget.org/packages/OpenTelemetry.Instrumentation.AspNetCore)

```sh
dotnet add package OpenTelemetry.Instrumentation.AspNetCore
```

<a id="initialize-the-sdk"></a>

### SDK 초기화

:::note
라이브러리를 계측한다면 SDK를 초기화할 필요가 없다.
:::

애플리케이션에서 가능한 한 이른 시점에 OpenTelemetry SDK 인스턴스를 구성하는 것이
중요하다.

예제 앱처럼 ASP.NET Core 앱의 OpenTelemetry SDK를 초기화하려면 `Program.cs` 파일의
내용을 다음 코드로 업데이트한다.

```csharp
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

// 이 이름은 구성 파일, 상수 파일 등에서 가져오는 것이 이상적이다.
var serviceName = "dice-server";
var serviceVersion = "1.0.0";

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource.AddService(
        serviceName: serviceName,
        serviceVersion: serviceVersion))
    .WithTracing(tracing => tracing
        .AddSource(serviceName)
        .AddAspNetCoreInstrumentation()
        .AddConsoleExporter())
    .WithMetrics(metrics => metrics
        .AddMeter(serviceName)
        .AddConsoleExporter());

builder.Logging.AddOpenTelemetry(options => options
    .SetResourceBuilder(ResourceBuilder.CreateDefault().AddService(
        serviceName: serviceName,
        serviceVersion: serviceVersion))
    .AddConsoleExporter());

builder.Services.AddControllers();

var app = builder.Build();

app.MapControllers();

app.Run();
```

콘솔 앱에서 OpenTelemetry SDK를 초기화한다면, 프로그램 시작 부분의 중요한 시작
작업 중에 다음 코드를 추가한다.

```csharp
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

//...

var serviceName = "MyServiceName";
var serviceVersion = "1.0.0";

var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource(serviceName)
    .ConfigureResource(resource =>
        resource.AddService(
          serviceName: serviceName,
          serviceVersion: serviceVersion))
    .AddConsoleExporter()
    .Build();

var meterProvider = Sdk.CreateMeterProviderBuilder()
    .AddMeter(serviceName)
    .AddConsoleExporter()
    .Build();

var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddOpenTelemetry(logging =>
    {
        logging.AddConsoleExporter();
    });
});

//...

tracerProvider.Dispose();
meterProvider.Dispose();
loggerFactory.Dispose();
```

:::note[중요]
애플리케이션이 텔레메트리를 생성하는 동안에는 `TracerProvider`를 유지하고,
애플리케이션을 종료할 때 명시적으로 dispose해 남은 텔레메트리를 플러시한다. 자세한
내용은
[TracerProvider 관리](/docs/languages/dotnet/traces/best-practices/#tracerprovider-management)를
참고한다.
:::

디버깅과 로컬 개발을 위해 이 예제는 텔레메트리를 콘솔로 내보낸다. 수동 계측 설정을
마친 뒤에는
[앱의 텔레메트리 데이터를 내보낼](/docs/languages/dotnet/exporters/) 수 있도록
적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내야 한다.

이 예제는 서비스의 논리적 이름을 담는 필수 SDK 기본 속성 `service.name`과, 선택
사항이지만 강력히 권장하는, 서비스 API나 구현의 버전을 담는 `service.version`
속성도 설정한다. 리소스 속성을 설정하는 다른 방법도 있다. 자세한 내용은
[리소스](/docs/languages/dotnet/resources/)를 참고한다.

코드를 확인하려면 앱을 빌드하고 실행한다.

```sh
dotnet build
dotnet run
```

## 트레이스

### 트레이싱 초기화

:::note
라이브러리를 계측한다면 TracerProvider를 초기화할 필요가 없다.
:::

앱에서 [트레이싱](/docs/concepts/signals/traces/)을 활성화하려면
[`Tracer`](/docs/concepts/signals/traces/#tracer)를 만들 수 있게 해 주는
[`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)가 초기화되어
있어야 한다.

`TracerProvider`를 만들지 않으면 OpenTelemetry 트레이싱 API는 아무 작업도 하지
않는(no-op) 구현을 사용하므로 데이터가 생성되지 않는다.

위의 [SDK 초기화](#initialize-the-sdk) 안내를 따랐다면 `TracerProvider`가 이미
설정되어 있다. [ActivitySource 설정](#setting-up-an-activitysource)으로 넘어가면
된다.

<a id="setting-up-an-activitysource"></a>

### ActivitySource 설정

애플리케이션에서 수동 트레이싱 코드를 작성하는 곳은 어디든
[`ActivitySource`](/docs/concepts/signals/traces/#tracer)를 구성해야 한다. 이를
통해 [`Activity`](/docs/concepts/signals/traces/#spans) 요소로 작업을 추적한다.

:::note[중요]
각 `ActivitySource`의 이름은 `TracerProvider`를 구성할 때 `AddSource`에 전달한
이름과 일치해야 한다. 그렇지 않으면 그 소스가 만든 activity는 수집되지 않는다.
애플리케이션에 `ActivitySource` 이름이 여러 개 정의되어 있으면 각각을
`AddSource`로 등록한다.
:::

일반적으로 `ActivitySource`는 계측하는 앱/서비스마다 한 번 정의하는 것을 권장하지만,
상황에 맞다면 `ActivitySource`를 여러 개 인스턴스화할 수 있다.

예제 앱에서는 ActivitySource 참조를 담는 사용자 정의 타입으로 새 파일
`Instrumentation.cs`를 만든다.

```csharp
using System.Diagnostics;

/// <summary>
/// It is recommended to use a custom type to hold references for ActivitySource.
/// This avoids possible type collisions with other components in the DI container.
/// </summary>
public class Instrumentation : IDisposable
{
    internal const string ActivitySourceName = "dice-server";
    internal const string ActivitySourceVersion = "1.0.0";

    public Instrumentation()
    {
        this.ActivitySource = new ActivitySource(ActivitySourceName, ActivitySourceVersion);
    }

    public ActivitySource ActivitySource { get; }

    public void Dispose()
    {
        this.ActivitySource.Dispose();
    }
}
```

그런 다음 `Program.cs`를 업데이트해 Instrument 객체를 의존성 주입으로 추가한다.

```csharp
//...

// Instrumentation 클래스를 DI 컨테이너에 싱글턴으로 등록한다.
builder.Services.AddSingleton<Instrumentation>();

builder.Services.AddControllers();

var app = builder.Build();

app.MapControllers();

app.Run();
```

애플리케이션 파일 `DiceController.cs`에서 이 activitySource 인스턴스를 참조하고,
같은 activitySource 인스턴스를 라이브러리 파일 `Dice.cs`에도 전달한다.

```csharp
/*DiceController.cs*/

using Microsoft.AspNetCore.Mvc;
using System.Diagnostics;
using System.Net;

public class DiceController : ControllerBase
{
    private ILogger<DiceController> logger;

    private ActivitySource activitySource;

    public DiceController(ILogger<DiceController> logger, Instrumentation instrumentation)
    {
        this.logger = logger;
        this.activitySource = instrumentation.ActivitySource;
    }

    [HttpGet("/rolldice")]
    public List<int> RollDice(string player, int? rolls)
    {
        List<int> result = new List<int>();

        if (!rolls.HasValue)
        {
            logger.LogError("Missing rolls parameter");
            throw new HttpRequestException("Missing rolls parameter", null, HttpStatusCode.BadRequest);
        }

        result = new Dice(1, 6, activitySource).rollTheDice(rolls.Value);

        if (string.IsNullOrEmpty(player))
        {
            logger.LogInformation("Anonymous player is rolling the dice: {result}", result);
        }
        else
        {
            logger.LogInformation("{player} is rolling the dice: {result}", player, result);
        }

        return result;
    }
}
```

```csharp
/*Dice.cs*/

using System.Diagnostics;

public class Dice
{
    public ActivitySource activitySource;
    private int min;
    private int max;

    public Dice(int min, int max, ActivitySource activitySource)
    {
        this.min = min;
        this.max = max;
        this.activitySource = activitySource;
    }

    //...
}
```

### Activity 만들기

이제 [activitySources](/docs/concepts/signals/traces/#tracer)가 초기화되었으므로
[activity](/docs/concepts/signals/traces/#spans)를 만들 수 있다.

아래 코드는 activity를 만드는 방법을 보여준다.

```csharp
public List<int> rollTheDice(int rolls)
{
    List<int> results = new List<int>();

    // activity는 따로 측정할 가치가 있는 작업을 할 때만 만드는 것을 권장한다.
    // activity가 너무 많으면 Jaeger 같은 도구에서 시각화하기 어려워진다.
    using (var myActivity = activitySource.StartActivity("rollTheDice"))
    {
        for (int i = 0; i < rolls; i++)
        {
            results.Add(rollOnce());
        }

        return results;
    }
}
```

여기까지 [예제 앱](#example-app)으로 안내를 따랐다면 위 코드를 라이브러리 파일
`Dice.cs`에 복사할 수 있다. 이제 앱에서 activity/스팬이 내보내지는 것을 볼 수 있어야
한다.

다음과 같이 앱을 시작한 다음, 브라우저나 curl로
<http://localhost:8080/rolldice?rolls=12>에 접속해 요청을 보낸다.

```sh
dotnet run
```

잠시 후 `ConsoleExporter`가 콘솔에 출력하는 스팬이 다음과 비슷하게 보여야 한다.

```json
Activity.TraceId:            841d70616c883db82b4ae4e11c728636
Activity.SpanId:             9edfe4d69b0d6d8b
Activity.TraceFlags:         Recorded
Activity.ParentSpanId:       39fcd105cf958377
Activity.ActivitySourceName: dice-server
Activity.DisplayName:        rollTheDice
Activity.Kind:               Internal
Activity.StartTime:          2024-04-10T15:24:00.3620354Z
Activity.Duration:           00:00:00.0144329
Resource associated with Activity:
    service.name: dice-server
    service.version: 1.0.0
    service.instance.id: 7a7a134f-3178-4ac6-9625-96df77cff8b4
    telemetry.sdk.name: opentelemetry
    telemetry.sdk.language: dotnet
    telemetry.sdk.version: 1.7.0
```

### 중첩 Activity 만들기

중첩 [스팬](/docs/concepts/signals/traces/#spans)을 사용하면 본질적으로 중첩된
작업을 추적할 수 있다. 예를 들어 아래의 `rollOnce()` 함수는 중첩된 작업을 나타낸다.
다음 샘플은 `rollOnce()`를 추적하는 중첩 스팬을 만든다.

```csharp
private int rollOnce()
{
    using (var childActivity = activitySource.StartActivity("rollOnce"))
    {
      int result;

      result = Random.Shared.Next(min, max + 1);

      return result;
    }
}
```

트레이스 시각화 도구에서 스팬을 보면 `rollOnce` childActivity가 `rollTheDice`
activity 아래의 중첩 작업으로 추적된다.

### 현재 Activity 가져오기

프로그램 실행의 특정 지점에서 현재/활성 Activity/Span으로 무언가를 하면 도움이 될
때가 있다.

```csharp
var activity = Activity.Current;
```

<a id="activity-tags"></a>

### Activity 태그

태그([속성](/docs/concepts/signals/traces/#attributes)에 해당)를 사용하면
[`Activity`](/docs/concepts/signals/traces/#spans)에 키/값 쌍을 붙여, 추적 중인
현재 작업에 대한 정보를 더 담을 수 있다.

```csharp
private int rollOnce()
{
  using (var childActivity = activitySource.StartActivity("rollOnce"))
    {
      int result;

      result = Random.Shared.Next(min, max + 1);
      childActivity?.SetTag("dicelib.rolled", result);

      return result;
    }
}
```

### Activity에 이벤트 추가

[스팬](/docs/concepts/signals/traces/#spans)에는 이름이 있는 이벤트
([스팬 이벤트](/docs/concepts/signals/traces/#span-events)라고 한다)를 달 수 있다.
이벤트는 [스팬 속성](#activity-tags)을 0개 이상 담을 수 있으며, 각 속성은
타임스탬프와 자동으로 짝지어지는 key:value 맵이다.

```csharp
myActivity?.AddEvent(new("Init"));
...
myActivity?.AddEvent(new("End"));
```

```csharp
var eventTags = new ActivityTagsCollection
{
    { "operation", "calculate-pi" },
    { "result", 3.14159 }
};

activity?.AddEvent(new("End Computation", DateTimeOffset.Now, eventTags));
```

### 링크가 있는 Activity 만들기

[스팬](/docs/concepts/signals/traces/#spans)은
[스팬 링크](/docs/concepts/signals/traces/#span-links)를 통해 인과 관계가 있는 다른
스팬 0개 이상과 연결할 수 있다. 링크는 여러 시작 스팬이 하나의 스팬을 시작한 배치
작업을 표현하는 데 사용할 수 있으며, 각 시작 스팬은 배치에서 처리되는 들어온 항목
하나를 나타낸다.

```csharp
var links = new List<ActivityLink>
{
    new ActivityLink(activityContext1),
    new ActivityLink(activityContext2),
    new ActivityLink(activityContext3)
};

var activity = MyActivitySource.StartActivity(
    ActivityKind.Internal,
    name: "activity-with-links",
    links: links);
```

### Activity 상태 설정

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

예외가 발생하면 기록해 두는 것이 좋다.
[스팬 상태 설정](/docs/specs/otel/trace/api/#set-status)과 함께 하는 것을 권장한다.

```csharp
private int rollOnce()
{
    using (var childActivity = activitySource.StartActivity("rollOnce"))
    {
        int result;

        try
        {
            result = Random.Shared.Next(min, max + 1);
            childActivity?.SetTag("dicelib.rolled", result);
        }
        catch (Exception ex)
        {
            childActivity?.SetStatus(ActivityStatusCode.Error, "Something bad happened!");
            childActivity?.AddException(ex);
            throw;
        }

        return result;
    }
}
```

## 다음 단계

수동 계측을 설정한 뒤에는
[계측 라이브러리](/docs/languages/dotnet/libraries/)를 사용할 수도 있다. 이름 그대로
계측 라이브러리는 사용 중인 관련 라이브러리를 계측해 인바운드·아웃바운드 HTTP 요청
등의 스팬(activity)을 생성한다.

[텔레메트리 데이터를 내보낼](/docs/languages/dotnet/exporters/) 수 있도록 적절한
익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.

현재 베타 상태인
[.NET 자동 계측](/docs/zero-code/dotnet/)도 확인해 볼 수 있다.
