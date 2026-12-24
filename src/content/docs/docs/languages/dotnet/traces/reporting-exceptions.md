---
title: 예외 보고하기
description: OpenTelemetry .NET 트레이스에서 예외를 보고하는 방법을 알아본다
sidebar:
  label: 예외
---

이 가이드는 액티비티(스팬)를 수동으로 만들 때 OpenTelemetry 트레이싱에 예외를 보고하는 방법을 설명한다. [계측 라이브러리](/docs/languages/dotnet/instrumentation/)를 사용한다면 이러한 기능을 자동으로 제공할 수 있다.

## 트레이스의 예외 처리 이해하기

OpenTelemetry에서는 애플리케이션에서 발생하는 오류의 맥락을 제공하기 위해 트레이스에 예외를 보고하는 것이 중요하다. 기본적인 상태 보고부터 전체 예외 세부 정보까지 여러 처리 방법이 있다.

## 사용자가 처리한 예외

사용자가 처리한 예외는 애플리케이션이 잡아서 처리하는 예외다.

```csharp
try
{
    Func();
}
catch (SomeException ex)
{
    DoSomething();
}
catch (Exception ex)
{
    DoSomethingElse();
    throw;
}
```

OpenTelemetry .NET은 이런 예외를 트레이스에 보고하는 여러 방법을 제공한다.

### 방법 1: 액티비티 상태를 수동으로 설정

가장 기본적인 방법은 액티비티 상태를 Error로 설정해 예외가 발생했음을 나타내는 것이다.

```csharp
using (var activity = MyActivitySource.StartActivity("Foo"))
{
    try
    {
        Func();
    }
    catch (SomeException ex)
    {
        activity?.SetStatus(ActivityStatusCode.Error);
        DoSomething();
    }
    catch (Exception ex)
    {
        activity?.SetStatus(ActivityStatusCode.Error);
        throw;
    }
}
```

### 방법 2: SetErrorStatusOnException 기능 사용

깊게 중첩된 액티비티나 서드파티 라이브러리에서 만든 액티비티가 있으면 상태를 수동으로 설정하기 어려울 수 있다. 대신 SDK가 예외를 자동으로 감지해 액티비티 상태를 설정하도록 구성할 수 있다.

```csharp
Sdk.CreateTracerProviderBuilder()
    .SetErrorStatusOnException()
    // other configuration...
    .Build();
```

이렇게 구성하면 액티비티가 활성 상태일 때 발생하는 모든 예외가 해당 액티비티의 상태를 자동으로 Error로 설정한다.

:::note
이 기능은 `System.Runtime.InteropServices.Marshal.GetExceptionPointers`에 의존하므로 플랫폼에 따라 다르다.
:::

### 방법 3: 오류 설명 포함

맥락을 더 제공하기 위해 예외 메시지를 상태 설명으로 포함할 수 있다.

```csharp
using (var activity = MyActivitySource.StartActivity("Foo"))
{
    try
    {
        Func();
    }
    catch (SomeException ex)
    {
        activity?.SetStatus(ActivityStatusCode.Error, ex.Message);
    }
}
```

### 방법 4: 전체 예외 기록

가장 풍부한 디버깅 경험을 원한다면 `Activity.RecordException()`으로 예외를 액티비티에 이벤트로 저장한다.

```csharp
using (var activity = MyActivitySource.StartActivity("Foo"))
{
    try
    {
        Func();
    }
    catch (SomeException ex)
    {
        activity?.SetStatus(ActivityStatusCode.Error, ex.Message);
        activity?.RecordException(ex);
    }
}
```

이렇게 하면 예외 유형, 메시지, 스택 트레이스가 액티비티에 수집되어 트레이싱 백엔드에서 볼 수 있다.

## 처리되지 않은 예외

처리되지 않은 예외는 애플리케이션이 잡아서 처리하지 않는 예외다. 보통 프로세스가 비정상 종료되거나 스레드가 종료된다.

`AppDomain.UnhandledException` 이벤트 핸들러를 사용하면 처리되지 않은 예외를 잡아 활성 액티비티에 기록할 수 있다.

```csharp
using System;
using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Trace;

public class Program
{
    private static readonly ActivitySource MyActivitySource = new ActivitySource("MyCompany.MyProduct.MyLibrary");

    public static void Main()
    {
        AppDomain.CurrentDomain.UnhandledException += UnhandledExceptionHandler;

        using var tracerProvider = Sdk.CreateTracerProviderBuilder()
            .AddSource("MyCompany.MyProduct.MyLibrary")
            .SetSampler(new AlwaysOnSampler())
            .SetErrorStatusOnException()
            .AddConsoleExporter()
            .Build();

        using (MyActivitySource.StartActivity("Foo"))
        {
            using (MyActivitySource.StartActivity("Bar"))
            {
                throw new Exception("Oops!");
            }
        }
    }

    private static void UnhandledExceptionHandler(object source, UnhandledExceptionEventArgs args)
    {
        var ex = (Exception)args.ExceptionObject;

        var activity = Activity.Current;

        while (activity != null)
        {
            activity.RecordException(ex);
            activity.Dispose();
            activity = activity.Parent;
        }
    }
}
```

:::caution
`AppDomain.UnhandledException`은 주의해서 사용한다. 이 핸들러에서 예외를 던지면 프로세스가 복구할 수 없는 상태가 된다.
:::

## 모범 사례

OpenTelemetry 트레이스에 예외를 보고할 때는 다음을 따른다.

1. **항상 상태를 Error로 설정**: 예외가 발생하면 최소한 액티비티 상태를
   Error로 설정한다.

2. **예외 세부 정보 포함**: 가능하면 `RecordException()`으로 전체 예외 정보를
   수집한다.

3. **처리되지 않은 예외 처리**: 처리되지 않은 예외가 트레이스에 확실히
   수집되도록 전역 핸들러 설정을 검토한다.

4. **자동화 검토**: `SetErrorStatusOnException()` SDK 옵션으로 예외의 상태
   설정을 자동화한다.

5. **카디널리티 주의**: 변동이 매우 큰 예외 메시지를 상태 설명에 직접 포함하면
   스팬의 카디널리티가 높아질 수 있으므로
   주의한다.

## 더 알아보기

- [Activity API 참조](https://learn.microsoft.com/dotnet/core/diagnostics/distributed-tracing-concepts)
