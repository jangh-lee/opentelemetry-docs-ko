---
title: Jaeger로 내보내기
description: OpenTelemetry .NET으로 트레이스를 Jaeger에 내보내는 방법을 알아본다
---

이 가이드는 시각화와 분석을 위해 OpenTelemetry .NET 트레이스를 Jaeger로 내보내는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)
- 내려받은 [Jaeger](https://www.jaegertracing.io/download/)(설치 방법은 이
  가이드에서 다룬다)
- 기본 OpenTelemetry 개념에 대한 이해
  ([콘솔로 시작하기](/docs/languages/dotnet/traces/getting-started-console/) 참고)

## OTLP로 내보내는 .NET 애플리케이션 만들기

새 콘솔 애플리케이션을 만든다.

```shell
dotnet new console --output getting-started-jaeger
cd getting-started-jaeger
```

필요한 OpenTelemetry 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
dotnet add package OpenTelemetry.Exporter.OpenTelemetryProtocol
dotnet add package OpenTelemetry.Instrumentation.Http
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace GettingStartedJaeger;

internal static class Program
{
    private static readonly ActivitySource MyActivitySource = new("OpenTelemetry.Demo.Jaeger");

    public static async Task Main()
    {
        using var tracerProvider = Sdk.CreateTracerProviderBuilder()
            .SetResourceBuilder(ResourceBuilder.CreateDefault().AddService(
                serviceName: "DemoApp",
                serviceVersion: "1.0.0"))
            .AddSource("OpenTelemetry.Demo.Jaeger")
            .AddHttpClientInstrumentation()
            .AddConsoleExporter()
            .AddOtlpExporter()
            .Build();

        using var parent = MyActivitySource.StartActivity("JaegerDemo");

        using (var client = new HttpClient())
        {
            using (var slow = MyActivitySource.StartActivity("SomethingSlow"))
            {
                await client.GetStringAsync(new Uri("https://httpstat.us/200?sleep=1000")).ConfigureAwait(false);
                await client.GetStringAsync(new Uri("https://httpstat.us/200?sleep=1000")).ConfigureAwait(false);
            }

            using (var fast = MyActivitySource.StartActivity("SomethingFast"))
            {
                await client.GetStringAsync(new Uri("https://httpstat.us/301")).ConfigureAwait(false);
            }
        }
    }
}
```

이 애플리케이션을 실행하면 `ConsoleExporter`를 통해 트레이스를 콘솔에 출력하고, `OtlpExporter`로 Jaeger에 트레이스를 보내려고도 시도한다. 아직 Jaeger를 설정하지 않았으므로 처음에는 그 트레이스가 버려진다.

## Jaeger 설정하기

Jaeger는 마이크로서비스 기반 애플리케이션을 모니터링하고 문제를 해결하는 데 도움이 되는 오픈 소스 분산 트레이싱 시스템이다.

### Jaeger 설치 및 실행

1. [공식 다운로드 페이지](https://www.jaegertracing.io/download/)에서 Jaeger를
   내려받는다.
2. 컴퓨터의 원하는 위치에 압축을 푼다.
3. OTLP를 활성화해 Jaeger all-in-one 실행 파일을 실행한다.

```shell
./jaeger-all-in-one --collector.otlp.enabled
```

다음이 시작된다.

- Jaeger UI(`http://localhost:16686`)
- OTLP 리시버가 있는 Jaeger 컬렉터(`http://localhost:4317`)
- Jaeger 쿼리 서비스와 그 밖의 컴포넌트

### Jaeger에서 트레이스 보기

1. 웹 브라우저를 열고
   [http://localhost:16686](http://localhost:16686)으로 이동한다
2. .NET 애플리케이션을 실행한다
3. Jaeger UI에서:
   - "Service" 드롭다운에서 "DemoApp"을 선택한다
   - "Find Traces"를 클릭한다

Jaeger UI에 애플리케이션의 트레이스가 표시된다. 트레이스를 클릭하면 트레이스에 속한 모든 스팬의 상세 간트 차트 보기를 볼 수 있다.

## 코드 이해하기

### 트레이스 프로바이더 구성

애플리케이션은 OpenTelemetry를 다음과 같이 구성한다.

```csharp
using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .SetResourceBuilder(ResourceBuilder.CreateDefault().AddService(
        serviceName: "DemoApp",
        serviceVersion: "1.0.0"))
    .AddSource("OpenTelemetry.Demo.Jaeger")
    .AddHttpClientInstrumentation()
    .AddConsoleExporter()
    .AddOtlpExporter()
    .Build();
```

이 코드는 다음을 수행한다.

1. 서비스 이름과 버전을 담은 리소스를 설정한다
2. 액티비티 소스를 등록한다
3. HttpClient 자동 계측을 추가한다
4. 콘솔 익스포터와 OTLP 익스포터를 구성한다

### 액티비티 생성

애플리케이션은 ActivitySource를 사용해 스팬을 만든다.

```csharp
private static readonly ActivitySource MyActivitySource = new("OpenTelemetry.Demo.Jaeger");

// 부모 스팬 생성
using var parent = MyActivitySource.StartActivity("JaegerDemo");

// 자식 스팬 생성
using (var slow = MyActivitySource.StartActivity("SomethingSlow"))
{
    // 이 블록 안의 작업은 "SomethingSlow" 스팬에 속한다
}
```

### 트레이스 내보내기 흐름

트레이스 데이터는 다음 컴포넌트를 거쳐 흐른다.

1. 애플리케이션이 ActivitySource로 스팬을 만든다
2. TracerProvider가 스팬을 수집하고 처리한다
3. OTLP Exporter가 OTLP 프로토콜로 스팬을 Jaeger에 보낸다
4. Jaeger가 트레이스를 저장하고, 쿼리와 시각화를 제공한다

## 운영 환경에서 사용하기

운영 환경에서는 Console Exporter를 제거하고 OTLP Exporter만 사용해야 한다.

```csharp
using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .SetResourceBuilder(ResourceBuilder.CreateDefault().AddService(
        serviceName: "DemoApp",
        serviceVersion: "1.0.0"))
    .AddSource("OpenTelemetry.Demo.Jaeger")
    .AddHttpClientInstrumentation()
    // Console Exporter 제거
    // .AddConsoleExporter()
    .AddOtlpExporter()
    .Build();
```

Console Exporter 패키지도 제거할 수 있다.

```shell
dotnet remove package OpenTelemetry.Exporter.Console
```

## 더 알아보기

- [Jaeger 트레이싱](https://www.jaegertracing.io/)
- [OpenTelemetry .NET용 OTLP Exporter](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/src/OpenTelemetry.Exporter.OpenTelemetryProtocol)
- [OpenTelemetry 트레이싱 명세](/docs/specs/otel/trace/api/)
