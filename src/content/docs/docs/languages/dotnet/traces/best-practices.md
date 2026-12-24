---
title: 모범 사례
description: 트레이싱에 OpenTelemetry .NET을 사용할 때의 모범 사례를 알아본다
---

트레이싱에서 OpenTelemetry .NET을 최대한 활용하려면 다음 모범 사례를 따른다.

## 패키지 버전

사용 중인 .NET 런타임 버전과 관계없이 [System.Diagnostics.DiagnosticSource](https://www.nuget.org/packages/System.Diagnostics.DiagnosticSource/) 패키지 최신 안정 버전의 [System.Diagnostics.Activity](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity) API를 사용한다.

- [OpenTelemetry .NET SDK](/docs/languages/dotnet/)의 최신 안정 버전을
  사용한다면 `System.Diagnostics.DiagnosticSource` 패키지 버전은 신경 쓰지
  않아도 된다. 패키지 의존성으로 이미 처리되기
  때문이다.
- .NET 런타임 팀은 주 버전이 올라가도 `System.Diagnostics.DiagnosticSource`의
  하위 호환성을 엄격하게 유지하므로, 호환성은 문제가 되지
  않는다.

## 트레이싱 API

### ActivitySource

[`System.Diagnostics.ActivitySource`](https://learn.microsoft.com/dotnet/api/system.diagnostics.activitysource)를 너무 자주 만들지 않는다. `ActivitySource`는 비용이 꽤 크며 애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션에서는 static readonly 필드나 의존성 주입을 통한 싱글턴으로 정의할 수 있다.

[`ActivitySource.Name`](https://learn.microsoft.com/dotnet/api/system.diagnostics.activitysource.name)에는 점으로 구분한 [UpperCamelCase](https://en.wikipedia.org/wiki/Camel_case)를 사용한다. 많은 경우 정규화된 클래스 이름을 쓰는 것이 좋다. 예를 들면 다음과 같다.

```csharp
static readonly ActivitySource MyActivitySource = new("MyCompany.MyProduct.MyLibrary");
```

### Activity

성능을 높이려면 [태그를 설정](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.settag)하기 전에 [`Activity.IsAllDataRequested`](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.isalldatarequested)를 확인한다.

```csharp
using (var activity = MyActivitySource.StartActivity("SayHello"))
{
    if (activity != null && activity.IsAllDataRequested == true)
    {
        activity.SetTag("http.url", "http://www.mywebsite.com");
    }
}
```

[속성을 설정](/docs/specs/otel/trace/api/#set-attributes)할 때는 [Activity.SetTag](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.settag)를 사용한다.

액티비티를 올바르게 완료하거나 중지한다. `using` 문으로 암묵적으로 처리할 수 있으며 이 방식을 권장한다. [Activity.Dispose](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.dispose)나 [Activity.Stop](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.stop)을 명시적으로 호출할 수도 있다.

:::note
아직 완료되거나 중지되지 않은 액티비티는 내보내지 않는다.
:::

반복문에서 [Activity.AddEvent](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.addevent)를 호출하지 않는다. 액티비티는 수백, 수천 개의 이벤트를 처리하도록 설계되지 않았다. [상관관계가 연결된 로그](/docs/languages/dotnet/logs/correlation/)나 [Activity.Links](https://learn.microsoft.com/dotnet/api/system.diagnostics.activity.links)를 사용하는 것이 더 나은 모델이다. 예를 들면 다음과 같다.

:::caution
다음 코드는 `Activity.Events`를 올바르게 모델링하지 않으며, 사용성과 성능 문제가 생길 가능성이 매우 높다.
:::

```csharp
private static async Task Test()
{
    Activity activity = Activity.Current;

    while (true)
    {
        activity.AddEvent(new ActivityEvent("Processing background task."));
        await Task.Delay(1000);
    }
}
```

<a id="tracerprovider-management"></a>

## TracerProvider 관리

`TracerProvider` 인스턴스를 너무 자주 만들지 않는다. `TracerProvider`는 비용이 꽤 크며 애플리케이션 전체에서 재사용하도록 만들어졌다. 대부분의 애플리케이션에서는 프로세스당 `TracerProvider` 인스턴스 하나면 충분하다.

`TracerProvider` 인스턴스를 직접 만들었다면 라이프사이클을 관리한다.

일반적인 규칙은 다음과 같다.

- [의존성 주입(DI)](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)을
  사용하는 애플리케이션(예: [ASP.NET Core](https://learn.microsoft.com/aspnet/core),
  [.NET Worker](https://learn.microsoft.com/dotnet/core/extensions/workers))을
  만든다면, 대부분의 경우 `TracerProvider` 인스턴스를 생성하고 라이프사이클은
  DI가 관리하게 해야 한다. 자세한 내용은
  [OpenTelemetry .NET 트레이스 5분 시작하기 - ASP.NET Core 애플리케이션](/docs/languages/dotnet/traces/getting-started-aspnetcore/)
  튜토리얼을 참고한다.
- DI 없이 애플리케이션을 만든다면 `TracerProvider` 인스턴스를 생성하고
  라이프사이클을 명시적으로 관리한다. 자세한 내용은
  [OpenTelemetry .NET 트레이스 5분 시작하기 - 콘솔 애플리케이션](/docs/languages/dotnet/traces/getting-started-console/)
  튜토리얼을 참고한다.
- 애플리케이션이 끝나기 전에 `TracerProvider` 인스턴스를 해제(dispose)하지
  않으면, 제대로 플러시되지 않아 액티비티가 유실될 수 있다.
- `TracerProvider` 인스턴스를 너무 일찍 해제하면 이후의 액티비티는 수집되지
  않는다.

## 상관관계

OpenTelemetry에서 트레이스는 자동으로 [로그와 연관](/docs/languages/dotnet/logs/best-practices/#log-correlation)되며, [이그젬플러](/docs/languages/dotnet/metrics/exemplars/)를 통해 [메트릭과 연관](/docs/languages/dotnet/metrics/best-practices/#metrics-correlation)될 수 있다.

### 액티비티 수동 생성

[시작하기](/docs/languages/dotnet/traces/getting-started-console/) 가이드에서 보듯이 `Activity`를 수동으로 만드는 것은 매우 쉽다. 그래서 액티비티를 너무 많이 만들고 싶어질 수 있다(예: 메서드를 호출할 때마다). 액티비티가 지나치게 많으면 비용이 클 뿐 아니라 트레이스 시각화도 어려워진다. `Activity`를 수동으로 만드는 대신 [ASP.NET Core](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/tree/main/src/OpenTelemetry.Instrumentation.AspNetCore/README.md), [HttpClient](https://github.com/open-telemetry/opentelemetry-dotnet-contrib/tree/main/src/OpenTelemetry.Instrumentation.Http/README.md) 같은 계측 라이브러리를 활용할 수 있는지 확인한다. 계측 라이브러리는 `Activity`를 만들고 태그(속성)를 채워줄 뿐 아니라, 프로세스 경계를 넘는 컨텍스트 전파/복원도 처리한다.

계측 라이브러리가 만든 `Activity`에 필요한 정보가 빠져 있다면, 일반적으로 새 액티비티를 만들기보다 기존 `Activity`에 해당 정보를 보강하는 것을 권장한다.

### 정적 태그를 리소스로 모델링하기

`MachineName`, `Environment`처럼 프로세스 수명 동안 고정된 태그는 각 `Activity`에 추가하지 말고 `Resource`로 모델링해야 한다.

## 트레이스가 누락되는 흔한 원인

트레이스가 누락되는 흔한 원인은 다음과 같다.

- `Activity`를 만드는 데 사용한 `ActivitySource`를 `TracerProvider`에
  추가하지 않았다. `AddSource` 메서드로 해당 `ActivitySource`의 액티비티를
  활성화한다.
- `TracerProvider`가 너무 일찍 해제된다. 트레이스를 수집하려면
  `TracerProvider` 인스턴스가 계속 활성 상태여야 한다. 일반적인
  애플리케이션에서는 애플리케이션 시작 시 TracerProvider 하나를 만들고 종료
  시 해제한다. ASP.NET Core 애플리케이션에서는
  `OpenTelemetry.Extensions.Hosting` 패키지의 `AddOpenTelemetry`와
  `WithTraces` 메서드를 사용해 `TracerProvider`를 올바르게
  설정한다.
