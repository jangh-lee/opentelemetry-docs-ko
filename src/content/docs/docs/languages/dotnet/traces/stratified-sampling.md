---
title: 층화 샘플링
description: .NET에서 OpenTelemetry 트레이스의 층화 샘플링을 구현하는 방법을 알아본다
---

이 가이드는 OpenTelemetry .NET에서 층화 샘플링(stratified sampling)을 구현하는 한 가지 방법을 설명한다.

## 층화 샘플링이란?

층화 샘플링은 모집단을 서로 겹치지 않는 하위 집단, 즉 "층(strata)"으로 나누는 방법이다. 예를 들어 "쿼리" 모집단의 층은 "사용자가 시작한 쿼리"와 "프로그램이 생성한 쿼리"가 될 수 있다. 그런 다음 각 층을 확률적 샘플링 방법으로 샘플링한다. 이렇게 하면 모든 하위 집단이 대표되도록 보장할 수 있다.

## 구현 방식

SDK는 내부에 샘플러 두 개를 가진 사용자 정의 `Sampler`를 사용해 이를 구현한다. 층에 따라 알맞은 샘플러를 호출한다.

전제 조건이 하나 있다. 층화 샘플링 결정에 사용하는 태그(예: `queryType`)는 액티비티를 생성할 때 제공해야 한다.

SDK는 "불균등 확률 샘플링"이라고도 하는 비례하지 않는 층화 샘플링을 사용한다. 예를 들어 각 하위 집단의 표본 크기는 전체 모집단에서 차지하는 비율에 비례하지 않는다. 이 예시에서는 사용자가 시작한 모든 쿼리가 포함되게 하려고 이 쿼리에는 100% 샘플링 비율을 사용하고, 프로그램이 생성한 쿼리에는 훨씬 낮은 샘플링 비율을 선택한다.

## 예시 코드

핵심 컴포넌트는 사용자 정의 `StratifiedSampler` 클래스다.

```csharp
public class StratifiedSampler : Sampler
{
    private readonly string _stratifyByTagName;
    private readonly Dictionary<string, Sampler> _samplersByStratum;
    private readonly Sampler _defaultSampler;

    public StratifiedSampler(
        string stratifyByTagName,
        Dictionary<string, Sampler> samplersByStratum,
        Sampler defaultSampler)
        : base()
    {
        _stratifyByTagName = stratifyByTagName;
        _samplersByStratum = samplersByStratum;
        _defaultSampler = defaultSampler;
    }

    public override SamplingResult ShouldSample(
        in SamplingParameters samplingParameters)
    {
        ReadOnlySpan<KeyValuePair<string, object>> attributes =
            samplingParameters.Tags;

        for (int i = 0; i < attributes.Length; i++)
        {
            if (attributes[i].Key.Equals(_stratifyByTagName,
                StringComparison.OrdinalIgnoreCase))
            {
                string stratum = attributes[i].Value.ToString().ToLowerInvariant();
                if (_samplersByStratum.TryGetValue(stratum, out Sampler sampler))
                {
                    Console.WriteLine($"StratifiedSampler handling {stratum} query");
                    return sampler.ShouldSample(samplingParameters);
                }

                break;
            }
        }

        return _defaultSampler.ShouldSample(samplingParameters);
    }

    public override string Description => $"StratifiedSampler: {_stratifyByTagName}";
}
```

## 출력 예시

이 샘플러를 사용하는 애플리케이션을 실행하면 다음과 비슷한 출력이 표시된다.

```text
StratifiedSampler handling userinitiated query
Activity.TraceId:            1a122d63e5f8d32cb8ebd3e402eb5389
Activity.SpanId:             83bdc6bbebea1df8
Activity.TraceFlags:         Recorded
Activity.ParentSpanId:       1ddd00d845ad645e
Activity.ActivitySourceName: StratifiedSampling.POC
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-02-09T05:19:30.8156879Z
Activity.Duration:           00:00:00.0008656
Activity.Tags:
    queryType: userInitiated
    foo: child
Resource associated with Activity:
    service.name: unknown_service:Examples.StratifiedSamplingByQueryType

Activity.TraceId:            1a122d63e5f8d32cb8ebd3e402eb5389
Activity.SpanId:             1ddd00d845ad645e
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: StratifiedSampling.POC
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-02-09T05:19:30.8115186Z
Activity.Duration:           00:00:00.0424036
Activity.Tags:
    queryType: userInitiated
    foo: bar
Resource associated with Activity:
    service.name: unknown_service:Examples.StratifiedSamplingByQueryType
```

두 하위 집단(층)이 서로 독립적으로, 층마다 다른 샘플링 비율로 샘플링되는 것을 볼 수 있다.

## 전체 예제

동작하는 애플리케이션을 포함한 전체 예시는 [OpenTelemetry .NET 리포지터리](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/examples)를 참고한다.
