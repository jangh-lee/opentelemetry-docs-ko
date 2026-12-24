---
title: 테일 기반 샘플링
description: OpenTelemetry .NET에서 실패한 모든 스팬을 수집하는 테일 기반 샘플링을 구현하는 방법을 알아본다
---

이 가이드는 OpenTelemetry .NET에서 헤드 기반 샘플링에 더해 실패한 모든 액티비티(스팬)를 포함하는 형태의 테일 기반 샘플링을 구현하는 한 가지 방법을 설명한다.

## 테일 기반 샘플링이란?

테일 기반 샘플링은 트레이스가 완료된 뒤에 샘플링을 결정하므로, 트레이스의 전체 컨텍스트를 바탕으로 더 정보에 근거한 결정을 내릴 수 있다. 트레이스 시작 시점에 결정하는 헤드 기반 샘플링과 대조된다.

이 구현은 사용자 정의 샘플러와 `ActivityProcessor`(스팬 프로세서)를 조합해 하이브리드 방식을 구현한다.

- 헤드 기반 샘플링(확률적/비편향 샘플링)
- 테일 기반 샘플링(비확률적/편향 샘플링)

## 구현 방식

SDK는 하이브리드 방식을 사용한다. 헤드 기반 샘플링으로 성공한 액티비티와 실패한 액티비티를 모두 포함하는 전체 액티비티의 확률적 부분 집합을 얻는다. 여기에 더해 실패한 액티비티를 모두 수집한다.

이를 위해 다음과 같이 한다.

1. 부모 기반 샘플러가 액티비티를 버리기로 결정하면, SDK는 "Record-Only"
   샘플링 결과를 반환한다. 이렇게 하면 액티비티 프로세서가 해당 액티비티를
   받을 수 있다.
2. 액티비티가 끝날 때 액티비티 프로세서에서 SDK가 실패한 액티비티인지
   확인한다. 실패한 액티비티라면 SDK는 "Record-Only" 결정을 바꿔 sampled
   플래그를 설정하므로 익스포터가 해당 액티비티를 받는다.

이 예시에서는 다른 액티비티를 전혀 고려하지 않고 각 액티비티를 개별적으로 필터링한다.

## 테일 기반 샘플링을 사용하는 경우

헤드 기반 샘플링에 더해 실패한 모든 액티비티를 얻고 싶다면 좋은 선택이다. 이 방식을 사용하면 추가 컴포넌트를 설치하지 않고도 SDK 수준에서 액티비티 단위의 기본적인 테일 기반 샘플링을 할 수 있다.

## 절충점

이런 방식의 테일 샘플링에는 몇 가지 절충점이 있다.

1. **추가 성능 비용**: 액티비티 생성 시점에 샘플링을 결정하는 헤드 기반
   샘플링과 달리, 테일 샘플링은 끝에 가서야 결정하므로 메모리/처리 비용이 추가로
   든다.

2. **부분 트레이스**: 이 샘플링은 액티비티 수준에서 이루어지므로 생성된
   트레이스는 부분적이다. 예를 들어 호출 트리의 다른 부분이 성공하면 그
   액티비티들은 내보내지지 않아 트레이스가 불완전해질 수
   있다.

3. **여러 익스포터**: 익스포터를 여러 개 사용하면 이 결정은 모든 익스포터에
   영향을 준다.

## 예시 코드

이 구현은 두 가지 주요 컴포넌트로 이루어진다.

### 1. "Record-Only" 결정을 허용하는 사용자 정의 부모 기반 샘플러:

```csharp
public class ParentBasedElseAlwaysRecordSampler : Sampler
{
    private readonly Sampler _rootSampler;

    public ParentBasedElseAlwaysRecordSampler(Sampler rootSampler)
        : base()
    {
        _rootSampler = rootSampler ?? throw new ArgumentNullException(nameof(rootSampler));
    }

    public override SamplingResult ShouldSample(in SamplingParameters samplingParameters)
    {
        // 부모가 있으면 부모의 샘플링 결정을 사용한다
        if (samplingParameters.ParentContext.TraceId != default)
        {
            if (samplingParameters.ParentContext.TraceFlags.HasFlag(ActivityTraceFlags.Recorded))
            {
                return new SamplingResult(SamplingDecision.RecordAndSample);
            }
            else
            {
                // 버리는 대신 이 액티비티를 기록해 프로세서에서
                // 처리할 수 있게 한다
                return new SamplingResult(SamplingDecision.RecordOnly);
            }
        }

        // 루트 액티비티다. 루트 샘플러로 결정한다.
        return _rootSampler.ShouldSample(samplingParameters);
    }

    public override string Description => $"ParentBasedElseAlwaysRecordSampler({_rootSampler.Description})";
}
```

### 2. 실패한 액티비티를 선별해 샘플링하는 테일 샘플링 프로세서:

```csharp
public class TailSamplingProcessor : BaseProcessor<Activity>
{
    private readonly string _statusTagName;

    public TailSamplingProcessor(string statusTagName = "otel.status_code")
    {
        _statusTagName = statusTagName;
    }

    public override void OnEnd(Activity activity)
    {
        // 액티비티가 이미 샘플링되었으면 아무것도 할 필요가 없다
        if (activity.ActivityTraceFlags.HasFlag(ActivityTraceFlags.Recorded))
        {
            return;
        }

        // 오류 액티비티인지 확인
        bool isError = false;

        if (activity.Status == ActivityStatusCode.Error)
        {
            isError = true;
        }
        else if (activity.TagObjects != null)
        {
            foreach (var tag in activity.TagObjects)
            {
                if (tag.Key == _statusTagName)
                {
                    if (tag.Value?.ToString() == "ERROR")
                    {
                        isError = true;
                        break;
                    }
                }
            }
        }

        if (isError)
        {
            Console.WriteLine($"Including error activity with id {activity.Id} and status {activity.Status}");
            activity.ActivityTraceFlags |= ActivityTraceFlags.Recorded;
        }
        else
        {
            Console.WriteLine($"Dropping activity with id {activity.Id} and status {activity.Status}");
        }
    }
}
```

## 출력 예시

이 샘플러와 프로세서를 사용하는 애플리케이션을 실행하면 다음과 비슷한 출력이 표시된다.

```text
Including error activity with id
00-404ddff248b8f9a9b21e347d68d2640e-035858bc3c168885-01 and status Error
Activity.TraceId:            404ddff248b8f9a9b21e347d68d2640e
Activity.SpanId:             035858bc3c168885
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: SDK.TailSampling.POC
Activity.DisplayName:        SayHello
Activity.Kind:               Internal
Activity.StartTime:          2023-02-09T19:05:32.5563112Z
Activity.Duration:           00:00:00.0028144
Activity.Tags:
    foo: bar
StatusCode: Error
Resource associated with Activity:
    service.name: unknown_service:Examples.TailBasedSamplingAtSpanLevel

Dropping activity with id 00-ea861bda268c58d328ab7cbe49851499-daba29055de80a53-00
and status Ok

Including head-sampled activity with id
00-f3c88010615e285c8f3cb3e2bcd70c7f-f9316215f12437c3-01 and status Ok
Activity.TraceId:            f3c88010615e285c8f3cb3e2bcd70c7f
Activity.SpanId:             f9316215f12437c3
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: SDK.TailSampling.POC
Activity.DisplayName:        SayHello
Activity.Kind:               Internal
Activity.StartTime:          2023-02-09T19:05:32.8519346Z
Activity.Duration:           00:00:00.0000034
Activity.Tags:
    foo: bar
StatusCode: Ok
Resource associated with Activity:
    service.name: unknown_service:Examples.TailBasedSamplingAtSpanLevel
```

이 출력에서 다음을 알 수 있다.

1. 오류 액티비티는 항상 포함된다(테일 기반 샘플링)
2. 일부 OK 액티비티는 버려진다(헤드 기반 샘플링에서 선택되지 않은 경우)
3. 일부 OK 액티비티는 포함된다(헤드 기반 샘플링)

## 전체 예제

동작하는 애플리케이션을 포함한 전체 예시는 [OpenTelemetry .NET 리포지터리](https://github.com/open-telemetry/opentelemetry-dotnet/tree/main/examples)를 참고한다.
