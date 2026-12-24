---
title: 트레이스 간 링크 만들기
description: OpenTelemetry .NET에서 트레이스 간 링크를 만드는 방법을 알아본다
sidebar:
  label: 링크
---

이 가이드는 OpenTelemetry .NET에서 트레이스 간 링크를 만드는 방법을 설명한다. 링크는 팬아웃 작업, 배치 처리, 서로 다른 트레이스에 있는 관련 액티비티의 연관에 유용하다.

## 트레이스 링크란?

OpenTelemetry에서 링크는 관련은 있지만 직접적인 부모-자식 관계가 아닐 수 있는 스팬(.NET에서는 액티비티)을 연결한다. 서로 다른 트레이스에 속할 수 있는 여러 작업을 연관 지어야 하는 분산 시스템에서 특히 유용하다.

링크를 사용하는 흔한 시나리오는 다음과 같다.

- **팬아웃 작업**: 단일 요청이 여러 병렬 작업을
  일으킬 때
- **배치 처리**: 들어오는 여러 요청을 하나의 배치로
  처리할 때
- **비동기 처리**: 작업이 서로 다른 트레이스에 걸쳐 비동기로
  처리될 때
- **서비스 간 상관관계**: 서로 다른 서비스의 관련 작업을
  연결할 때

## 기존 액티비티에 링크 만들기

다음 예시는 기존 액티비티에 링크되는 새 루트 액티비티를 만드는 방법을 보여준다.

```csharp
using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Trace;

// activity source 생성
var activitySource = new ActivitySource("MyCompany.MyApplication");

// Configure OpenTelemetry
using var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .AddSource("MyCompany.MyApplication")
    .AddConsoleExporter()
    .Build();

// 부모 액티비티 시작
using (var orchestratingActivity = activitySource.StartActivity("OrchestratingActivity"))
{
    orchestratingActivity?.SetTag("operation", "main-process");

    // 링크된 액티비티를 가진 여러 작업으로 팬아웃
    await DoFanoutAsync(activitySource, 3);

    // 원래 액티비티를 이어서 진행
    using (var nestedActivity = activitySource.StartActivity("WrapUp"))
    {
        nestedActivity?.SetTag("status", "completed");
    }
}

// 링크가 있는 새 루트 액티비티를 만드는 메서드
async Task DoFanoutAsync(ActivitySource source, int operationCount)
{
    // 나중에 복원할 수 있도록 현재 액티비티를 저장
    var previous = Activity.Current;

    // 링크에 사용할 현재 액티비티의 컨텍스트를 가져온다
    var activityContext = Activity.Current!.Context;
    var links = new List<ActivityLink>
    {
        new ActivityLink(activityContext),
    };

    var tasks = new List<Task>();

    // 원래 액티비티에 링크되는 새 루트 액티비티를 여러 개 만든다
    for (int i = 0; i < operationCount; i++)
    {
        int operationIndex = i;

        var task = Task.Run(() =>
        {
            // 새 루트 액티비티를 만들기 위해 현재 액티비티를 null로 설정
            Activity.Current = null;

            // 원래 액티비티에 대한 링크를 가진 새 루트 액티비티 생성
            using var newRootActivity = source.StartActivity(
                ActivityKind.Internal,
                name: $"FannedOutActivity {operationIndex + 1}",
                links: links);

            // 이 작업에 필요한 일을 수행...
        });

        tasks.Add(task);
    }

    // 팬아웃한 모든 작업이 완료될 때까지 대기
    await Task.WhenAll(tasks);

    // 원래 액티비티 컨텍스트 복원
    Activity.Current = previous;
}
```

## 출력 이해하기

이 코드를 실행하면 출력에 여러 액티비티가 표시된다.

1. `OrchestratingActivity`(원래 액티비티)의 트레이스 하나
2. 각 `FannedOutActivity`마다 하나씩인 독립 트레이스 여러 개
3. 각 `FannedOutActivity`에는 `OrchestratingActivity`에 대한 링크가 있다

출력은 다음과 비슷하다.

```text
Activity.TraceId:            5ce4d8ad4926ecdd0084681f46fa38d9
Activity.SpanId:             8f9e9441f0789f6e
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: MyCompany.MyApplication
Activity.DisplayName:        FannedOutActivity 1
Activity.Kind:               Internal
Activity.StartTime:          2023-10-17T01:24:40.4957326Z
Activity.Duration:           00:00:00.0008656
Activity.Links:
    2890476acefb53b93af64a0d91939051 16b83c1517629363
```

이 액티비티에는 다음이 있다.

- 새 트레이스 ID(`5ce4d8ad4926ecdd0084681f46fa38d9`)
- 원래 액티비티의 트레이스 ID와 스팬 ID에 대한 링크
  (`2890476acefb53b93af64a0d91939051 16b83c1517629363`)

## 링크를 사용하는 경우

다음 시나리오에서는 링크 사용을 검토한다.

1. **카디널리티가 높은 작업**: 단일 작업이 수천 개의 스팬을 생성할 때는, 링크가
   있는 별도 트레이스를 만들면 시각화와 분석을 더 다루기 쉽게 할 수 있다.

2. **병렬 처리**: 항목을 병렬로 처리하면서 원래 요청과의 연결을 유지한 채 각
   항목의 처리를 독립적으로 추적하고
   싶을 때.

3. **비동기 워크플로**: 작업이 비동기로 일어나 같은 트레이스 수명 안에
   완료되지 않을 수 있을 때.

## 링크 사용의 절충점

링크는 유연성을 제공하지만 몇 가지 고려할 점이 있다.

- **여러 트레이스**: 하나로 이어진 트레이스 대신 연관된 트레이스가 여러 개
  생긴다.
- **시각화 복잡성**: 일부 옵저버빌리티 도구는 링크된 트레이스 시각화를 제한적으로
  지원할 수 있다.
- **분석 복잡성**: 링크된 트레이스 전반의 데이터를 분석하려면 더 복잡한 쿼리가
  필요하다.

## 모범 사례

1. **의미 있는 액티비티 이름 사용**: 링크된 각 액티비티의 목적이 드러나는
   명확한 이름을 고른다.
2. **맥락 태그 추가**: 액티비티를 링크한 이유를 파악하는 데 도움이 되는 태그를
   포함한다.
3. **원래 컨텍스트 복원**: 링크된 액티비티를 만든 뒤에는 항상 원래
   Activity.Current를 복원한다.
4. **절제해서 사용**: 트레이싱 데이터가 조각나지 않도록 필요할 때만 새 루트
   액티비티를 만든다.

## 더 알아보기

- [OpenTelemetry 명세: 스팬 간 링크](/docs/specs/otel/overview/#links-between-spans)
- [액티비티 생성 옵션](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/src/OpenTelemetry.Api#activity-creation-options)
