---
title: 샘플링
description: OpenTelemetry .NET에서 샘플링을 구성한다
---

샘플링은 어떤 트레이스를 기록하고 내보낼지 제어한다. 샘플링은 수집하는 스팬 수를 줄여 오버헤드와 텔레메트리 양을 조절하는 데 도움이 된다.

OpenTelemetry에서 샘플링 결정은 보통 트레이스가 시작될 때 내려지고(헤드 기반 샘플링), 컨텍스트를 통해 다운스트림 서비스로 전파된다.

## 샘플러 구성하기

.NET에서는 `SetSampler`를 사용해 `TracerProvider`에 샘플링을 구성한다.

```csharp
using OpenTelemetry;
using OpenTelemetry.Trace;

var tracerProvider = Sdk.CreateTracerProviderBuilder()
    .SetSampler(new TraceIdRatioBasedSampler(0.25))
    .Build();
```

이 예시는 트레이스의 약 25%를 샘플링한다.

## 내장 샘플러

OpenTelemetry .NET SDK는 여러 내장 샘플러 구현을 제공한다. 코드나 환경 변수로 구성할 수 있다.

### AlwaysOn

모든 트레이스를 샘플링한다.

완전한 가시성이 필요한 개발 또는 디버깅 환경에서 유용하다.

### AlwaysOff

어떤 트레이스도 샘플링하지 않는다.

계측을 제거하지 않고 트레이싱을 비활성화할 때 유용하다.

### TraceIdRatioBased

고정된 확률에 따라 트레이스를 샘플링한다.

```csharp
.SetSampler(new TraceIdRatioBasedSampler(0.1)) // 10%
```

대표성 있는 일부 트레이스는 계속 수집하면서 텔레메트리 양을 줄이기 위해 운영 환경에서 흔히 사용한다.

### ParentBased

부모 스팬이 있으면 그 샘플링 결정을 사용한다.

부모가 없으면 루트 샘플러에 위임한다. 이렇게 하면 같은 트레이스에 참여하는 분산 서비스 전반에서 일관된 샘플링 결정을 보장하는 데 도움이 된다.

## 기본 샘플러

기본적으로 .NET SDK는 always-on 루트 샘플러를 가진 부모 기반 샘플러를 사용한다.

즉 다음과 같다.

- 새 루트 트레이스는 샘플링된다
- 자식 스팬은 부모의 샘플링 결정을 따른다

## 환경 변수 구성

샘플링은 환경 변수로도 구성할 수 있으며, 컨테이너화된 클라우드 네이티브 배포에 유용하다.

### OTEL_TRACES_SAMPLER

사용할 샘플러를 지정한다.

흔히 쓰는 값은 다음과 같다.

- `always_on`
- `always_off`
- `traceidratio`
- `parentbased_always_on`
- `parentbased_always_off`
- `parentbased_traceidratio`

### OTEL_TRACES_SAMPLER_ARG

구성한 샘플러에 인수를 전달한다.

예를 들면 다음과 같다.

```bash
OTEL_TRACES_SAMPLER=traceidratio
OTEL_TRACES_SAMPLER_ARG=0.25
```

이렇게 하면 샘플링 비율이 25%로 구성된다.

## 운영 환경 지침

개발 환경에서는 always-on 샘플러를 써도 대개 괜찮다.

운영 환경에서는 비율 기반 루트 샘플러와 함께 부모 기반 샘플링을 사용하는 방식이 일반적이다. 텔레메트리 양과 서비스 간 트레이스 일관성의 균형을 맞출 수 있다.

완료된 트레이스를 기준으로 샘플링을 결정해야 한다면(예: 느리거나 오류가 있는 트레이스만 유지), OpenTelemetry 컬렉터(Collector)의 테일 샘플링을 사용한다.

## 더 읽을거리

- [샘플링 개념](/docs/concepts/sampling/)
- [.NET의 트레이싱](/docs/languages/dotnet/traces/)
