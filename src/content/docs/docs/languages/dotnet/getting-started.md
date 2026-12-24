---
title: 시작하기
description: 5분 안에 앱의 텔레메트리를 얻는다!
---

이 페이지에서는 .NET에서 OpenTelemetry를 시작하는 방법을 설명한다.

애플리케이션을 자동으로 계측하는 방법을 찾는다면
[이 가이드](/docs/zero-code/dotnet/getting-started/)를 참고한다.

[트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 콘솔에 내보내도록 간단한 .NET 애플리케이션을
계측하는 방법을 배운다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [.NET SDK](https://dotnet.microsoft.com/download/dotnet) 8 이상

## 예제 애플리케이션

다음 예제는 기본적인
[ASP.NET Core Minimal API](https://learn.microsoft.com/aspnet/core/tutorials/min-web-api)
애플리케이션을 사용한다. ASP.NET Core의 minimal API를 사용하지 않아도 괜찮다.
OpenTelemetry .NET은 다른 프레임워크와도 함께 사용할 수 있다. 지원하는
프레임워크용 라이브러리의 전체 목록은
[레지스트리](/ecosystem/registry/?component=instrumentation&language=dotnet)를
참고한다.

더 자세한 예제는 [examples](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/examples)를 참고한다.

### HTTP 서버 만들고 실행하기

먼저 `dotnet-simple`이라는 새 디렉터리에 환경을 설정한다. 그 디렉터리에서 다음
명령을 실행한다.

```sh
dotnet new web
```

같은 디렉터리에서 `Program.cs`의 내용을 다음 코드로 바꾼다.

```csharp
using System.Globalization;

using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

string HandleRollDice([FromServices]ILogger<Program> logger, string? player)
{
    var result = RollDice();

    if (string.IsNullOrEmpty(player))
    {
        logger.LogInformation("Anonymous player is rolling the dice: {result}", result);
    }
    else
    {
        logger.LogInformation("{player} is rolling the dice: {result}", player, result);
    }

    return result.ToString(CultureInfo.InvariantCulture);
}

int RollDice()
{
    return Random.Shared.Next(1, 7);
}

app.MapGet("/rolldice/{player?}", HandleRollDice);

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

다음 명령으로 애플리케이션을 빌드하고 실행한 다음, 웹 브라우저에서
<http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

```sh
dotnet build
dotnet run
```

## 계측

다음으로, 텔레메트리를 생성할 계측
[OpenTelemetry의 NuGet 패키지](https://www.nuget.org/profiles/OpenTelemetry)를
설치하고 설정한다.

1. 패키지를 추가한다

   ```sh
   dotnet add package OpenTelemetry.Extensions.Hosting
   dotnet add package OpenTelemetry.Instrumentation.AspNetCore
   dotnet add package OpenTelemetry.Exporter.Console
   ```

2. OpenTelemetry 코드를 설정한다

   Program.cs에서 다음 줄을

   ```csharp
   var builder = WebApplication.CreateBuilder(args);
   var app = builder.Build();
   ```

   아래와 같이 바꾼다.

   ```csharp
   using OpenTelemetry.Logs;
   using OpenTelemetry.Metrics;
   using OpenTelemetry.Resources;
   using OpenTelemetry.Trace;

   var builder = WebApplication.CreateBuilder(args);

   const string serviceName = "roll-dice";

   builder.Logging.AddOpenTelemetry(options =>
   {
       options
           .SetResourceBuilder(
               ResourceBuilder.CreateDefault()
                   .AddService(serviceName))
           .AddConsoleExporter();
   });
   builder.Services.AddOpenTelemetry()
         .ConfigureResource(resource => resource.AddService(serviceName))
         .WithTracing(tracing => tracing
             .AddAspNetCoreInstrumentation()
             .AddConsoleExporter())
         .WithMetrics(metrics => metrics
             .AddAspNetCoreInstrumentation()
             .AddConsoleExporter());

   var app = builder.Build();
   ```

3. **애플리케이션**을 다시 실행한다.

   ```sh
   dotnet run
   ```

   `dotnet run`의 출력을 확인한다.

4. _다른_ 터미널에서 `curl`로 요청을 보낸다.

   ```sh
   curl localhost:8080/rolldice
   ```

5. 약 30초 뒤에 서버 프로세스를 중지한다.

이 시점에는 서버와 클라이언트에서 다음과 비슷한 트레이스와 로그 출력이 보여야
한다(읽기 쉽도록 출력의 줄을 바꿨다).

<details>
<summary>트레이스와 로그</summary>

```log
LogRecord.Timestamp:               2023-10-23T12:13:30.2704325Z
LogRecord.TraceId:                 324333ec3bbca04ba7f4be4bf3618cb1
LogRecord.SpanId:                  e7d3814e31e504eb
LogRecord.TraceFlags:              Recorded
LogRecord.CategoryName:            Program
LogRecord.Severity:                Info
LogRecord.SeverityText:            Information
LogRecord.Body:                    Anonymous player is rolling the dice: {result}
LogRecord.Attributes (Key:Value):
    result: 1
    OriginalFormat (a.k.a Body): Anonymous player is rolling the dice: {result}

Resource associated with LogRecord:
service.name: roll-dice
service.instance.id: f20134f3-293f-4cb2-ace3-724b5571ca9a
telemetry.sdk.name: opentelemetry
telemetry.sdk.language: dotnet
telemetry.sdk.version: 1.6.0

Activity.TraceId:            324333ec3bbca04ba7f4be4bf3618cb1
Activity.SpanId:             e7d3814e31e504eb
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: Microsoft.AspNetCore
Activity.DisplayName:        /rolldice
Activity.Kind:               Server
Activity.StartTime:          2023-10-23T12:13:30.2163005Z
Activity.Duration:           00:00:00.0585187
Activity.Tags:
    net.host.name: 127.0.0.1
    net.host.port: 8080
    http.method: GET
    http.scheme: http
    http.target: /rolldice
    http.url: http://127.0.0.1:8080/rolldice
    http.flavor: 1.1
    http.user_agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (HTML, like Gecko) Chrome/118.0.0.0 Safari/537.36 Edg/118.0.2088.61
    http.status_code: 200
Resource associated with Activity:
    service.name: roll-dice
    service.instance.id: 36bfe322-51b8-4976-90fc-9186376d6ad0
    telemetry.sdk.name: opentelemetry
    telemetry.sdk.language: dotnet
    telemetry.sdk.version: 1.6.0
```

</details>

서버를 중지할 때는 수집한 모든 메트릭의 출력도 보여야 한다(일부 발췌).

<details>
<summary>메트릭</summary>

```log
Export http.client.duration, Measures the duration of outbound HTTP requests., Unit: ms, Meter: OpenTelemetry.Instrumentation.Http/1.0.0.0
(2023-08-14T06:12:06.2661140Z, 2023-08-14T06:12:23.7750388Z] http.flavor: 1.1 http.method: POST http.scheme: https http.status_code: 200 net.peer.name: dc.services.visualstudio.com Histogram
Value: Sum: 1330.4766000000002 Count: 5 Min: 50.0333 Max: 465.7936
(-Infinity,0]:0
(0,5]:0
(5,10]:0
(10,25]:0
(25,50]:0
(50,75]:2
(75,100]:0
(100,250]:0
(250,500]:3
(500,750]:0
(750,1000]:0
(1000,2500]:0
(2500,5000]:0
(5000,7500]:0
(7500,10000]:0
(10000,+Infinity]:0
```

</details>

## 다음 단계

더 알아보려면 다음을 참고한다.

- 텔레메트리 데이터에 다른 [익스포터](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation/blob/main/docs/config.md#exporters)를 사용해 이 예제를 실행해 본다.
- 직접 만든 앱에 [자동 계측](/docs/zero-code/dotnet/)을 적용해 본다.
- [수동 계측](/docs/languages/dotnet/instrumentation/)을 알아보고 더 많은
  [예제](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/examples)를
  시험해 본다.
- .NET 기반 [Cart Service](/docs/demo/services/cart/)가 포함된
  [OpenTelemetry 데모](/docs/demo/)를 살펴본다.
- 텔레메트리가 예상대로 나타나지 않으면
  [문제 해결](/docs/languages/dotnet/troubleshooting/)을 참고한다.
