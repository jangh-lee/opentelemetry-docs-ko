---
title: 트레이스 시작하기 - 콘솔
description: .NET 콘솔 애플리케이션에서 OpenTelemetry 트레이스를 사용하는 방법을 알아본다
sidebar:
  label: 콘솔
---

이 가이드는 콘솔 애플리케이션에서 몇 분 만에 OpenTelemetry .NET 트레이스를 시작하는 방법을 설명한다.

## 사전 요구 사항

- 컴퓨터에 설치된 [.NET SDK](https://dotnet.microsoft.com/download)

## 콘솔 애플리케이션 만들기

새 콘솔 애플리케이션을 만들고 실행한다.

```shell
dotnet new console --output getting-started
cd getting-started
dotnet run
```

다음 출력이 표시된다.

```text
Hello World!
```

## OpenTelemetry 트레이스 추가하기

OpenTelemetry Console Exporter 패키지를 설치한다.

```shell
dotnet add package OpenTelemetry.Exporter.Console
```

`Program.cs` 파일을 다음 코드로 업데이트한다.

```csharp
using System;
using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

namespace GettingStarted
{
    class Program
    {
        // 액티비티를 생성할 ActivitySource 정의
        private static readonly ActivitySource MyActivitySource = new ActivitySource(
            "MyCompany.MyProduct.MyLibrary");

        static void Main(string[] args)
        {
            // OpenTelemetry TracerProvider 구성
            using var tracerProvider = Sdk.CreateTracerProviderBuilder()
                .SetResourceBuilder(ResourceBuilder.CreateDefault().AddService("getting-started"))
                .AddSource("MyCompany.MyProduct.MyLibrary")
                .AddConsoleExporter()
                .Build();

            // 태그(속성)와 함께 액티비티(스팬) 시작
            using (var activity = MyActivitySource.StartActivity("SayHello"))
            {
                // 액티비티에 속성 설정
                activity?.SetTag("foo", 1);
                activity?.SetTag("bar", "Hello, World!");
                activity?.SetTag("baz", new int[] { 1, 2, 3 });

                // 액티비티 상태 설정
                activity?.SetStatus(ActivityStatusCode.Ok);

                // 작업 수행...
                Console.WriteLine("Hello World!");
            }

            Console.WriteLine("Trace has been exported. Press any key to exit.");
            Console.ReadKey();
        }
    }
}
```

애플리케이션을 다시 실행하면(`dotnet run` 사용) 콘솔에 트레이스 출력이 표시된다.

```text
Activity.TraceId:          d4a7d499698d62f0e2317a67abc559b6
Activity.SpanId:           a091d18fbe45bdf6
Activity.TraceFlags:       Recorded
Activity.ActivitySourceName: MyCompany.MyProduct.MyLibrary
Activity.DisplayName: SayHello
Activity.Kind:        Internal
Activity.StartTime:   2022-03-30T19:42:33.5178011Z
Activity.Duration:    00:00:00.0097620
StatusCode : Ok
Activity.Tags:
    foo: 1
    bar: Hello, World!
    baz: [1, 2, 3]
Resource associated with Activity:
    service.name: getting-started
```

이제 OpenTelemetry로 트레이스를 수집하고 있다.

## 동작 방식

### ActivitySource(Tracer)

이 프로그램은 [OpenTelemetry Tracer](/docs/specs/otel/trace/api/#tracer)를 나타내는 `ActivitySource`를 만든다.

```csharp
private static readonly ActivitySource MyActivitySource = new ActivitySource(
    "MyCompany.MyProduct.MyLibrary");
```

`ActivitySource`는 새 액티비티를 만들고 시작하는 데 사용한다.

### Activity(Span)

`ActivitySource` 인스턴스로 [OpenTelemetry Span](/docs/specs/otel/trace/api/#span)을 나타내는 `Activity`를 시작한다. 여기에 여러 태그(속성)를 설정하고 상태를 지정할 수 있다.

```csharp
using (var activity = MyActivitySource.StartActivity("SayHello"))
{
    activity?.SetTag("foo", 1);
    activity?.SetTag("bar", "Hello, World!");
    activity?.SetTag("baz", new int[] { 1, 2, 3 });
    activity?.SetStatus(ActivityStatusCode.Ok);
}
```

### TracerProvider

TracerProvider는 지정한 소스의 액티비티를 구독하고 내보내도록 구성한다.

```csharp
var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource("MyCompany.MyProduct.MyLibrary")
    .AddConsoleExporter()
    .Build();
```

TracerProvider는 OpenTelemetry SDK의 중심 컴포넌트다. 샘플러, 프로세서, 익스포터 등 트레이싱의 모든 구성을 담고 있으며 다양하게 사용자 정의할 수 있다.

## 트레이싱 파이프라인

OpenTelemetry .NET의 트레이싱 파이프라인은 다음 흐름을 따른다.

1. ActivitySource가 Activity를 만든다
2. TracerProvider가 Activity를 받는다
3. Processor가 Activity를 처리한다
4. Exporter가 Activity를 백엔드로 내보낸다

## OpenTelemetry .NET과 .NET Activity API

OpenTelemetry .NET에서는 OpenTelemetry 명세의 `Tracer`와 `Span` 대신 `ActivitySource`와 `Activity`라는 용어를 사용한다. OpenTelemetry .NET의 트레이싱이 .NET 런타임의 내장 진단 시스템 위에 구현되어 있기 때문이다.

`System.Diagnostics.DiagnosticSource` 패키지에 의존하면 애플리케이션을 계측할 수 있다. 이 패키지는 OpenTelemetry의 [Span](/docs/specs/otel/trace/api/#span)과 [Tracer](/docs/specs/otel/trace/api/#tracer) 개념을 각각 나타내는 `Activity`와 `ActivitySource` 클래스를 제공한다.

## 더 알아보기

- [Jaeger로 시작하기](/docs/languages/dotnet/traces/jaeger/)
- [예외 보고하기](/docs/languages/dotnet/traces/reporting-exceptions/)
- [트레이스 간 링크 만들기](/docs/languages/dotnet/traces/links-creation/)
