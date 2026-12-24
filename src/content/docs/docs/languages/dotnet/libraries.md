---
title: 계측 라이브러리 사용하기
sidebar:
  label: 라이브러리
---

앱을 개발할 때 작업 속도를 높이려고 서드파티 라이브러리와 프레임워크를 사용할 수
있다. 이때 OpenTelemetry로 앱을 계측한다면, 사용하는 서드파티 라이브러리와
프레임워크에 트레이스, 로그, 메트릭을 직접 추가하는 데 시간을 더 들이고 싶지 않을
것이다.

많은 라이브러리와 프레임워크는 이미 OpenTelemetry를 지원하거나 OpenTelemetry
[계측](/docs/concepts/instrumentation/libraries/)으로 지원되므로, 옵저버빌리티
백엔드로 내보낼 수 있는 텔레메트리를 생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측한다면, 다음
안내에 따라 의존성에 네이티브 계측 라이브러리와 계측 라이브러리를 사용하는 방법을
알아본다.

## 네이티브로 계측된 라이브러리 사용

라이브러리가 OpenTelemetry 지원을 기본 제공한다면, 앱에 OpenTelemetry SDK를
추가하고 설정하는 것만으로 그 라이브러리가 내보내는 트레이스, 메트릭, 로그를 얻을
수 있다.

라이브러리에 따라 계측을 위한 추가 구성이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

- [ASP.NET Core](https://learn.microsoft.com/aspnet/core/log-mon/metrics/metrics)
- [Azure SDK 계측](https://github.com/Azure/azure-sdk-for-net/blob/main/sdk/core/Azure.Core/samples/Diagnostics.md#opentelemetry-configuration)
- [FusionCache .NET 캐싱 라이브러리](https://github.com/ZiggyCreatures/FusionCache/blob/main/docs/OpenTelemetry.md)
- [.NET HttpClient](https://learn.microsoft.com/dotnet/core/diagnostics/built-in-metrics-system-net)
- [MassTransit .NET 클라이언트](https://masstransit.io/documentation/configuration/observability)
- [nservicebus OpenTelemetry 통합](https://docs.particular.net/nservicebus/operations/opentelemetry)
- [ThrottlingTroll](https://github.com/ThrottlingTroll/ThrottlingTroll/wiki#telemetry)

:::note[도움을 기다립니다]
OpenTelemetry를 네이티브로 통합한 .NET 라이브러리를 알고 있다면
[알려 주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용

라이브러리가 OpenTelemetry를 기본 제공하지 않는다면
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어
[ASP.NET Core용 계측 라이브러리](https://www.nuget.org/packages/OpenTelemetry.Instrumentation.AspNetCore)는
인바운드 HTTP 요청을 기반으로 [스팬](/docs/concepts/signals/traces/#spans)과
[메트릭](/docs/concepts/signals/metrics/)을 자동으로 생성한다.

## 준비

각 계측 라이브러리는 NuGet 패키지이며, 보통 다음과 같이 설치한다.

```sh
dotnet add package OpenTelemetry.Instrumentation.{library-name-or-type}
```

그런 다음 보통
[TracerProvider](/docs/concepts/signals/traces/#tracer-provider)를 만들 때처럼
애플리케이션 시작 시점에 등록한다.

## 버전 관리에 관한 참고

속성 이름에 관한 시맨틱 컨벤션(표준)이 아직 안정 상태가 아니므로, 계측
라이브러리도 현재 정식 릴리스 상태가 아니다. 기능 자체가 안정적이지 않다는 뜻은
아니며, 다만 일부 속성의 이름이 앞으로 바뀌거나, 추가되거나, 제거될 수 있다는
뜻이다. 따라서 `--prerelease` 플래그를 사용하거나 특정 버전의 패키지를 설치해야
한다.

## ASP.NET Core와 HttpClient 예제

예를 들어 ASP.NET Core 앱의 인바운드 요청과 아웃바운드 요청은 다음과 같이 계측할
수 있다.

먼저 OpenTelemetry Core의 해당 패키지를 받는다.

```sh
dotnet add package OpenTelemetry
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package OpenTelemetry.Exporter.Console
```

그런 다음 계측 라이브러리를 설치할 수 있다.

```sh
dotnet add package OpenTelemetry.Instrumentation.AspNetCore --prerelease
dotnet add package OpenTelemetry.Instrumentation.Http --prerelease
```

다음으로, 시작 시점에 각 계측 라이브러리를 구성하고 사용한다!

```csharp
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;


var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry()
  .WithTracing(b =>
  {
      b
      .AddHttpClientInstrumentation()
      .AddAspNetCoreInstrumentation();
  });

var app = builder.Build();

var httpClient = new HttpClient();

app.MapGet("/hello", async () =>
{
    var html = await httpClient.GetStringAsync("https://example.com/");
    if (string.IsNullOrWhiteSpace(html))
    {
        return "Hello, World!";
    }
    else
    {
        return "Hello, World!";
    }
});

app.Run();
```

이 코드를 실행하고 `/hello` 엔드포인트에 접속하면 계측 라이브러리가 다음을
수행한다.

- 새 트레이스를 시작한다
- 엔드포인트로 들어온 요청을 나타내는 스팬을 생성한다
- `https://example.com/`로 보낸 HTTP GET을 나타내는 자식 스팬을 생성한다

계측 라이브러리를 더 추가하면 각 라이브러리의 스팬이 더 생긴다.

## 사용할 수 있는 계측 라이브러리

OpenTelemetry가 제작한 계측 라이브러리의 전체 목록은
[opentelemetry-dotnet](https://github.com/open-telemetry/opentelemetry-dotnet) 리포지터리에서 볼 수 있다.

[레지스트리](/ecosystem/registry/?language=dotnet&component=instrumentation)에서
더 많은 계측을 찾을 수도 있다.

## 다음 단계

계측 라이브러리를 설정한 뒤에는 사용자 정의 텔레메트리 데이터를 수집하기 위해
코드에 직접 [계측](/docs/languages/dotnet/instrumentation/)을 추가할 수도 있다.

최신 .NET 대신 .NET Framework 4.x를 사용한다면
[.NET Framework 문서](/docs/languages/dotnet/netframework/)를 참고해 .NET
Framework에서 OpenTelemetry와 계측 라이브러리를 구성한다.

[텔레메트리 데이터를 내보낼](/docs/languages/dotnet/exporters/) 수 있도록 적절한
익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.

현재 베타 상태인
[.NET 자동 계측](/docs/zero-code/dotnet/)도 확인해 볼 수 있다.
