---
title: OpenTelemetry 트레이싱 shim
sidebar:
  label: 트레이싱 shim
---

.NET은 OpenTelemetry를 지원하는 다른 언어/런타임과 다르다. 트레이싱은 [System.Diagnostics](https://docs.microsoft.com/dotnet/api/system.diagnostics) API로 구현되며, `ActivitySource`와 `Activity` 같은 기존 구조를 내부적으로 OpenTelemetry를 준수하도록 재활용한다.

OpenTelemetry for .NET은 [System.Diagnostics](https://docs.microsoft.com/dotnet/api/system.diagnostics) 기반 구현 위에 API shim도 제공한다. 같은 코드베이스에서 다른 언어와 OpenTelemetry를 함께 다루거나, OpenTelemetry 명세와 일치하는 용어를 선호한다면 이 shim이 유용하다.

## 트레이싱 초기화

[트레이싱](/docs/concepts/signals/traces/)을 초기화하는 주된 방법은 콘솔 앱인지 ASP.NET Core 기반인지에 따라 두 가지가 있다.

### 콘솔 앱

콘솔 앱에서 [트레이싱](/docs/concepts/signals/traces/)을 시작하려면 트레이서 프로바이더를 만들어야 한다.

먼저 알맞은 패키지가 있는지 확인한다.

```sh
dotnet add package OpenTelemetry
dotnet add package OpenTelemetry.Exporter.Console
```

그런 다음 프로그램 시작 부분, 중요한 시작 작업을 수행하는 곳에서 다음과 같은 코드를 사용한다.

```csharp
using OpenTelemetry;
using OpenTelemetry.Trace;
using OpenTelemetry.Resources;

// ...

var serviceName = "MyServiceName";
var serviceVersion = "1.0.0";

using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource(serviceName)
    .SetResourceBuilder(
        ResourceBuilder.CreateDefault()
            .AddService(serviceName: serviceName, serviceVersion: serviceVersion))
    .AddConsoleExporter()
    .Build();

//...
```

계측 라이브러리도 여기에서 구성할 수 있다.

이 샘플은 Console Exporter를 사용한다. 다른 엔드포인트로 내보낸다면 다른 익스포터를 사용해야 한다.

### ASP.NET Core

ASP.NET Core 기반 앱에서 [트레이싱](/docs/concepts/signals/traces/)을 시작하려면 ASP.NET Core 설정용 OpenTelemetry 확장을 사용한다.

먼저 알맞은 패키지가 있는지 확인한다.

```sh
dotnet add package OpenTelemetry --prerelease
dotnet add package OpenTelemetry.Instrumentation.AspNetCore --prerelease
dotnet add package OpenTelemetry.Extensions.Hosting --prerelease
dotnet add package OpenTelemetry.Exporter.Console --prerelease
```

그런 다음 `IServiceCollection`에 접근할 수 있는 ASP.NET Core 시작 루틴에서 구성한다.

```csharp
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

// 구성 파일, 상수 파일 등에서 가져올 수 있다.
var serviceName = "MyCompany.MyProduct.MyService";
var serviceVersion = "1.0.0";

var builder = WebApplication.CreateBuilder(args);

// 중요한 OpenTelemetry 설정, 콘솔 익스포터, 계측 라이브러리를 구성한다
builder.Services.AddOpenTelemetry().WithTracing(tcb =>
{
    tcb
    .AddSource(serviceName)
    .SetResourceBuilder(
        ResourceBuilder.CreateDefault()
            .AddService(serviceName: serviceName, serviceVersion: serviceVersion))
    .AddAspNetCoreInstrumentation()
    .AddConsoleExporter();
});
```

앞의 예시에서는 설정 중에 서비스에 해당하는 [`Tracer`](/docs/concepts/signals/traces/#tracer)를 주입한다. 덕분에 엔드포인트 매핑(이전 버전의 .NET을 사용한다면 컨트롤러)에서 인스턴스에 접근할 수 있다.

서비스 수준 트레이서를 반드시 주입해야 하는 것은 아니며 성능이 향상되지도 않는다. 다만 트레이서 인스턴스를 어디에 둘지는 결정해야 한다.

계측 라이브러리도 여기에서 구성할 수 있다.

이 샘플은 Console Exporter를 사용한다. 다른 엔드포인트로 내보낸다면 다른 익스포터를 사용해야 한다.

## 트레이서 설정하기

트레이싱을 초기화하면 [`Tracer`](/docs/concepts/signals/traces/#tracer)를 구성할 수 있으며, 이를 통해 [`Span`](/docs/concepts/signals/traces/#spans)으로 작업을 트레이싱한다.

`Tracer`는 보통 계측하는 앱/서비스마다 한 번 인스턴스화하므로, 공유 위치에서 한 번만 인스턴스화하는 것이 좋다. 이름도 보통 서비스 이름과 같게 짓는다.

### ASP.NET Core로 트레이서 주입하기

ASP.NET Core는 일반적으로 설정 중에 `Tracer`처럼 수명이 긴 객체의 인스턴스를 주입하도록 권장한다.

```csharp
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);

// ...

builder.Services.AddSingleton(TracerProvider.Default.GetTracer(serviceName));

// ...

var app = builder.Build();

// ...

app.MapGet("/hello", (Tracer tracer) =>
{
    using var span = tracer.StartActiveSpan("hello-span");

    // do stuff
});
```

### TracerProvider에서 트레이서 얻기

ASP.NET Core를 사용하지 않거나 `Tracer` 인스턴스를 주입하고 싶지 않다면, 인스턴스화한 [`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)에서 만든다.

```csharp
// ...

var tracer = tracerProvider.GetTracer(serviceName);

// 전역적으로 접근할 수 있는 곳에 할당한다

//...
```

서비스 전체에서 접근할 수 있도록 이 `Tracer` 인스턴스를 중앙 위치의 변수에 할당하는 것이 좋다.

서비스마다 `Tracer`를 원하는 만큼 인스턴스화할 수 있지만, 일반적으로 서비스당 하나만 정의하면 충분하다.

## 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)을 만들려면 이름을 지정해 `Tracer`에서 생성한다.

```csharp
using var span = MyTracer.StartActiveSpan("SayHello");

// 이제 'span'이 추적할 작업을 수행한다
```

## 중첩 스팬 만들기

다른 작업의 일부로 추적하고 싶은 별도의 하위 작업이 있다면, 그 관계를 나타내는 스팬을 만들 수 있다.

```csharp
public static void ParentOperation(Tracer tracer)
{
    using var parentSpan = tracer.StartActiveSpan("parent-span");

    // parentSpan이 추적하는 작업 수행

    ChildOperation(tracer);

    // 다시 parentSpan이 추적하는 작업을 마무리
}

public static void ChildOperation(Tracer tracer)
{
    using var childSpan = tracer.StartActiveSpan("child-span");

    // ChildOperation의 작업을 childSpan으로 추적
}
```

트레이스 시각화 도구에서 스팬을 보면 `child-span`은 `parent-span"` 아래의 중첩 작업으로 추적된다.

### 같은 스코프의 중첩 스팬

같은 스코프 안에서 부모-자식 관계를 만들고 싶을 수 있다. 가능하기는 하지만, 중첩된 `TelemetrySpan`이 예상한 시점에 끝나도록 주의해야 하므로 일반적으로 권장하지 않는다.

```csharp
public static void DoWork(Tracer tracer)
{
    using var parentSpan = tracer.StartActiveSpan("parent-span");

    // parentSpan이 추적하는 작업 수행

    using (var childSpan = tracer.StartActiveSpan("child-span"))
    {
        // 같은 함수에서 "자식" 작업 수행
    }

    // 다시 parentSpan이 추적하는 작업을 마무리
}
```

앞의 예시에서 `childSpan`은 `parentSpan`처럼 `DoWork` 자체로 스코프가 정해지지 않고 `using` 블록의 스코프를 명시적으로 정의했기 때문에 끝난다.

## 독립 스팬 만들기

앞의 예시는 중첩 계층을 따르는 [스팬](/docs/concepts/signals/traces/#spans)을 만드는 방법을 보여줬다. 중첩하지 않고 같은 루트의 형제인 독립 스팬을 만들고 싶은 경우도 있다.

```csharp
public static void DoWork(Tracer tracer)
{
    using var parent = tracer.StartSpan("parent");
    // 'parent'는 'child1'과 'child2'의 공통 부모가 된다

    using (var child1 = tracer.StartSpan("child1"))
    {
        // 'child1'이 추적하는 작업 수행
    }

    using (var child2 = tracer.StartSpan("child2"))
    {
        // 'child2'가 추적하는 작업 수행
    }
}
```

## 새 루트 스팬 만들기

현재 트레이스와 완전히 분리된 새 루트 [스팬](/docs/concepts/signals/traces/#spans)을 만들 수도 있다.

```csharp
public static void DoWork(Tracer tracer)
{
    using var newRoot = tracer.StartRootSpan("newRoot");
}
```

## 현재 스팬 가져오기

특정 시점의 현재 `TelemetrySpan`에 접근해 정보를 더 보강하면 유용할 때가 있다.

```csharp
var span = Tracer.CurrentSpan;
// 멋진 작업을 한다!
```

앞의 예시에서는 `using`을 사용하지 않았다. 사용하면 스코프를 벗어날 때 현재 `TelemetrySpan`이 종료되는데, 이는 원하는 동작이 아닐 가능성이 높다.

## 스팬에 속성 추가하기

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 `TelemetrySpan`에 키/값 쌍을 붙여, 추적 중인 현재 작업에 관한 정보를 더 담을 수 있다.

```csharp
using var span = tracer.StartActiveSpan("SayHello");

span.SetAttribute("operation.value", 1);
span.SetAttribute("operation.name", "Saying hello!");
span.SetAttribute("operation.other-stuff", new int[] { 1, 2, 3 });
```

## 이벤트 추가하기

[이벤트](/docs/concepts/signals/traces/#span-events)는 `TelemetrySpan`의 수명 동안 "어떤 일이 일어났음"을 나타내는, 사람이 읽을 수 있는 메시지다. 원시적인 로그로 생각할 수 있다.

```csharp
using var span = tracer.StartActiveSpan("SayHello");

// ...

span.AddEvent("Doing something...");

// ...

span.AddEvent("Dit it!");
```

이벤트는 타임스탬프와 [속성](/docs/concepts/signals/traces/#attributes) 모음을 지정해 만들 수도 있다.

```csharp
using var span = tracer.StartActiveSpan("SayHello");

// ...

span.AddEvent("event-message");
span.AddEvent("event-message2", DateTimeOffset.Now);

// ...

var attributeData = new Dictionary<string, object>
{
    {"foo", 1 },
    { "bar", "Hello, World!" },
    { "baz", new int[] { 1, 2, 3 } }
};

span.AddEvent("asdf", DateTimeOffset.Now, new(attributeData));
```

## 링크 추가하기

`TelemetrySpan`은 인과 관계가 있는 [`Link`](/docs/concepts/signals/traces/#span-links)를 0개 이상 지정해 만들 수 있다.

```csharp
// 어딘가에서 컨텍스트를 가져온다. 파라미터로 전달받을 수도 있다
var ctx = span.Context;

var links = new List<Link>
{
    new(ctx)
};

using var span = tracer.StartActiveSpan("another-span", links: links);

// 작업 수행
```

<a id="set-span-status"></a>

## 스팬 상태 설정하기

스팬에는 [상태](/docs/concepts/signals/traces/#span-status)를 설정할 수 있다. 보통 스팬이 성공적으로 완료되지 않았음을 나타내는 `StatusCode.Error`를 지정하는 데 쓴다. 드문 경우에 `Error` 상태를 `Ok`로 덮어쓸 수 있지만, 성공적으로 완료된 스팬에는 `Ok`를 설정하지 않는다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```csharp
using var span = tracer.StartActiveSpan("SayHello");

try
{
	// do something
}
catch (Exception ex)
{
    span.SetStatus(new(StatusCode.Error, "Something bad happened!"));
}
```

## 스팬에 예외 기록하기

예외가 발생하면 기록해 두는 것이 좋다. [스팬 상태](#set-span-status) 설정과 함께 하는 것을 권장한다.

```csharp
using var span = tracer.StartActiveSpan("SayHello");

try
{
	// do something
}
catch (Exception ex)
{
    span.SetStatus(new(StatusCode.Error, "Something bad happened!"));
    span.RecordException(ex)
}
```

이렇게 하면 현재 스택 트레이스 같은 정보가 스팬의 속성으로 수집된다.

## 다음 단계

수동 계측을 설정한 뒤에는 [계측 라이브러리](/docs/languages/dotnet/libraries/)를 사용하고 싶을 수 있다. 계측 라이브러리는 사용 중인 관련 라이브러리를 계측해 인바운드·아웃바운드 HTTP 요청 등에 대한 데이터를 생성한다.

[텔레메트리 데이터를 내보낼](/docs/languages/dotnet/exporters/) 수 있도록 적절한
익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
