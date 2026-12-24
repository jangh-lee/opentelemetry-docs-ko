---
title: .NET Framework 계측 구성
sidebar:
  label: .NET Framework
---

OpenTelemetry는 [.NET](https://dotnet.microsoft.com/en-us/learn/dotnet/what-is-dotnet)과 [.NET Framework](https://dotnet.microsoft.com/en-us/learn/dotnet/what-is-dotnet-framework)(이전의 Windows 기반 .NET 구현)를 모두 지원한다.

이미 최신 크로스 플랫폼 .NET 구현을 사용하고 있다면 이 문서는 건너뛰어도 된다.

## ASP.NET 초기화

ASP.NET의 초기화는 ASP.NET Core와 약간 다르다.

먼저 다음 NuGet 패키지를 설치한다.

- [OpenTelemetry.Instrumentation.AspNet](https://www.nuget.org/packages/OpenTelemetry.Instrumentation.AspNet)
- [OpenTelemetry.Exporter.Console](https://www.nuget.org/packages/OpenTelemetry.Exporter.Console)

다음으로 `Web.Config` 파일을 수정해 필수 HttpModule을 추가한다.

```xml
<system.webServer>
    <modules>
        <add
            name="TelemetryHttpModule"
            type="OpenTelemetry.Instrumentation.AspNet.TelemetryHttpModule,
                OpenTelemetry.Instrumentation.AspNet.TelemetryHttpModule"
            preCondition="integratedMode,managedHandler" />
    </modules>
</system.webServer>
```

마지막으로 `Global.asax.cs` 파일에서 다른 OpenTelemetry 초기화와 함께 ASP.NET 계측을 초기화한다.

```csharp
using OpenTelemetry;
using OpenTelemetry.Trace;

public class WebApiApplication : HttpApplication
{
    private TracerProvider _tracerProvider;

    protected void Application_Start()
    {
        _tracerProvider = Sdk.CreateTracerProviderBuilder()
            .AddAspNetInstrumentation()

            // 익스포터 추가, 리소스 설정 같은 그 밖의 구성
            .AddConsoleExporter()
            .AddSource("my-service-name")
            .SetResourceBuilder(
                ResourceBuilder.CreateDefault()
                    .AddService(serviceName: "my-service-name", serviceVersion: "1.0.0"))

            .Build();
    }

    protected void Application_End()
    {
        _tracerProvider?.Dispose();
    }
}
```

## ASP.NET 고급 구성

ASP.NET 계측은 기본 동작을 바꾸도록 구성할 수 있다.

### 필터

ASP.NET 계측은 기본적으로 들어오는 모든 HTTP 요청을 수집한다. 하지만 `AspNetInstrumentationOptions`의 `Filter` 메서드로 들어오는 요청을 필터링할 수 있다. LINQ의 `Where` 절과 비슷하게 동작하며, 조건에 맞는 요청만 수집한다.

다음 코드 조각은 `Filter`로 GET 요청만 허용하는 방법을 보여준다.

```csharp
this.tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddAspNetInstrumentation(
        (options) => options.Filter =
            (httpContext) =>
            {
                // HTTP GET 요청에 대한 텔레메트리만 수집
                return httpContext.Request.HttpMethod.Equals("GET");
            })
    .Build();
```

필터링은 초기 단계에서 이루어지며, 데이터를 수집한 뒤에 일어나는 [샘플링](/docs/specs/otel/trace/sdk/#sampling)과 다르다. 필터링은 애초에 수집되는 대상을 제한한다.

### 보강(Enrich)

OpenTelemetry가 생성하는 모든 `Activity`에 추가하고 싶은 데이터가 있다면 `Enrich` 메서드를 사용한다.

`Enrich` 액션은 `activity.IsAllDataRequested`가 `true`일 때만 호출된다. 생성된 `Activity`, 이벤트 이름, 원시 객체를 담는다

다음 코드 조각은 `Enrich`로 태그를 추가하는 방법을 보여준다.

```csharp
this.tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddAspNetInstrumentation((options) => options.Enrich
        = (activity, eventName, rawObject) =>
    {
        if (eventName.Equals("OnStartActivity"))
        {
            if (rawObject is HttpRequest httpRequest)
            {
                activity?.SetTag("physicalPath", httpRequest.PhysicalPath);
            }
        }
        else if (eventName.Equals("OnStopActivity"))
        {
            if (rawObject is HttpResponse httpResponse)
            {
                activity?.SetTag("responseType", httpResponse.ContentType);
            }
        }
    })
    .Build();
```

트레이스 데이터에 주석을 다는 일반적인 방법은 [Activity에 태그 추가하기](/docs/languages/dotnet/instrumentation/#activity-tags)를 참고한다.

### RecordException

처리되지 않은 예외가 발생하면 ASP.NET 계측은 해당 `Activity`의 상태를 자동으로 `Error`로 설정한다.

`RecordException` 속성을 `true`로 설정할 수도 있다. 그러면 예외가 `Activity` 자체에 `ActivityEvent`로 저장된다.

## 다음 단계

계측 라이브러리로 옵저버빌리티를 자동 생성한 뒤에는, 사용자 정의 텔레메트리 데이터를 수집하기 위해 [수동 계측](/docs/languages/dotnet/instrumentation/)을 추가할 수 있다.

[텔레메트리 데이터를 내보낼](/docs/languages/dotnet/exporters/) 수 있도록 적절한
익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.

현재 베타 상태인
[.NET 자동 계측](/docs/zero-code/dotnet/)도 확인해 볼 수 있다.
