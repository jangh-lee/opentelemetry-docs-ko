---
title: 링크 기반 샘플링
---

생산자-소비자 시나리오 같은 특정 시나리오는 "스팬 링크"로 액티비티 간의 인과 관계를 표현해 모델링할 수 있다. 트레이스의 액티비티(스팬)는 다른 트레이스의 액티비티를 몇 개든 링크할 수 있다. 부모 기반 샘플러를 사용하면 샘플링 결정은 단일 트레이스 수준에서 내려진다. 즉 이렇게 링크된 트레이스들의 샘플링 결정은 링크를 전혀 고려하지 않고 각각 독립적으로 이루어진다. 그러면 시스템을 분석하기에 정보가 불완전해질 수 있다. 이상적으로는 링크된 모든 트레이스를 함께 샘플링하는 것이 바람직하다.

이 예시는 이를 해결하는 한 가지 방법으로, 링크된 트레이스 전반에서 완전한 트레이스를 얻을 가능성을 높이는 방법을 보여준다.

## 이 샘플링 예시는 어떻게 동작하는가?

두 샘플러를 사용하는 복합 샘플러를 사용한다.

1. 부모 기반 샘플러.
2. 링크 기반 샘플러.

이 복합 샘플러는 먼저 부모 기반 샘플러에 위임한다. 부모 기반 샘플러가 샘플링하기로 결정하면 복합 샘플러도 샘플링하기로 결정한다. 하지만 부모 기반 샘플러가 버리기로 결정하면 복합 샘플러는 링크 기반 샘플러에 위임한다. 링크 기반 샘플러는 액티비티에 링크된 액티비티가 있고 그중 하나 이상이 샘플링되었으면 샘플링하기로 결정한다.

링크 기반 샘플러는 확률적 샘플러가 아니다. 링크된 컨텍스트 중 하나라도 샘플링되었으면 액티비티를 샘플링하기로 결정하는 편향 샘플러다.

## 언제 이 방법을 검토해야 하는가? 어떤 절충점이 있는가?

링크된 트레이스 전반에서 더 완전한 트레이스를 얻고 싶다면 검토할 만한 방법이다. 다만 고려해야 할 절충점이 몇 가지 있다.

### 모든 상황에서 일관된 샘플링을 보장하지는 않는다

이 방식은 모든 상황에서 링크된 트레이스 전반의 완전한 트레이스를 보장하지는 않는다.

같은 생산자-소비자 시나리오로 몇 가지 경우를 살펴보자. 메시지를 생산하는 생산자 액티비티(트레이스 T1의 ID S1이라고 하자)와 그 메시지를 소비하는 소비자 액티비티(트레이스 T2의 ID S2라고 하자)가 있다고 하자.

이제 트레이스 T1의 생산 액티비티 S1이 샘플링되었다고 하자. 예를 들어 부모 기반 샘플러의 결정에 따른 것이다. 트레이스 T2의 액티비티 S2는 T2에 대한 부모 기반 샘플러의 결정에 따라 샘플링되지 않았다고 하자. 하지만 T2의 액티비티 S2는 샘플링된 생산 액티비티(T1의 S1)에 링크되어 있으므로, 이 메커니즘에 의해 소비 액티비티(T2의 S2)도 샘플링된다.

반대로 트레이스 T1의 생산 액티비티 S1이 샘플링되지 않은 경우를 생각해 보자. 예를 들어 부모 기반 샘플러의 결정에 따른 것이다. 이때 트레이스 T2의 소비 액티비티 S2는 부모 기반 샘플러의 결정에 따라 샘플링되었다고 하자. 그러면 트레이스 T1의 액티비티 S1은 샘플링되지 않았는데도 트레이스 T2의 액티비티 S2는 샘플링된다. 이 방식이 도움이 되지 않는 상황의 예다.

부분 트레이스가 생기는 또 다른 상황은 트레이스 T2의 소비 액티비티 S2가 트레이스 T2의 루트 액티비티가 아닌 경우다. 트레이스 T2에 루트 액티비티인 다른 액티비티 S3이 있다고 하자. 액티비티 S3의 샘플링 결정은 버리는 것이었다고 하자. 트레이스 T2의 S2는 트레이스 T1의 S1에 링크되어 있으므로, 이 방식에서는 S2가 (링크된 컨텍스트를 근거로) 샘플링된다. 따라서 생성된 트레이스 T2는 액티비티 S3은 빠지고 액티비티 S2만 포함하는 부분 트레이스가 된다.

### 데이터 양이 늘어날 수 있다

이 방식은 링크된 액티비티 중 하나만 샘플링되어도 액티비티를 샘플링하므로, 일반 헤드 기반 샘플링보다 데이터 양이 많아질 수 있다. 링크된 액티비티의 샘플링 결정을 근거로 비확률적 샘플링 결정을 내리기 때문이다. 예를 들어 링크된 액티비티가 20개이고 그중 하나만 샘플링되어도, 링크하는 액티비티는 샘플링된다.

## 샘플 출력

이 예시를 실행하면 아래와 같은 출력이 표시된다.

```text
af448bc1cb3e5be4e4b56a8b6650785c: ParentBasedSampler decision: Drop
af448bc1cb3e5be4e4b56a8b6650785c: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

1b08120fa35c3f4a37e0b6326dc7688c: ParentBasedSampler decision: Drop
1b08120fa35c3f4a37e0b6326dc7688c: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

ff710bd70baf2e8e843e7b38d1fc4cc1: ParentBasedSampler decision: RecordAndSample
Activity.TraceId:            ff710bd70baf2e8e843e7b38d1fc4cc1
Activity.SpanId:             620d9b218afbf926
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: LinksAndParentBasedSampler.Example
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-04-18T16:52:16.0373932Z
Activity.Duration:           00:00:00.0022481
Activity.Tags:
    foo: bar
Activity.Links:
    f7464f714b23713c9008f8fc884fc391 7d1c96a6f2c95556
    6660db8951e10644f63cd385e7b9549e 526e615b7a70121a
    4c94df8e520b32ff25fc44e0c8063c81 8080d0aaafa641af
    70d8ba08181b5ec073ec8b5db778c41f 99ea6162257046ab
    d96954e9e76835f442f62eece3066be4 ae9332547b80f50f
Resource associated with Activity:
    service.name: unknown_service:links-sampler


68121534d69b2248c4816c0c5281f908: ParentBasedSampler decision: Drop
68121534d69b2248c4816c0c5281f908: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

5042f2c52a08143f5f42be3818eb41fa: ParentBasedSampler decision: Drop
5042f2c52a08143f5f42be3818eb41fa: At least one linked activity
(TraceID: 5c1185c94f56ebe3c2ccb4b9880afb17, SpanID: 1f77abf0bded4ab9) is sampled.
Hence, LinksBasedSampler decision is RecordAndSample

Activity.TraceId:            5042f2c52a08143f5f42be3818eb41fa
Activity.SpanId:             0f8a9bfa9d7770e6
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: LinksAndParentBasedSampler.Example
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-04-18T16:52:16.0806081Z
Activity.Duration:           00:00:00.0018874
Activity.Tags:
    foo: bar
Activity.Links:
    ed77487f4a646399aea5effc818d8bfa fcdde951f29a13e0
    f79860fdfb949f2c1f1698d1ed8036b9 e422cb771057bf7c
    6326338d0c0cf3afe7c5946d648b94dc affc7a6c013ea273
    c0750a9fa146062083b55227ac965ad4 b09d59ed3129779d
    5c1185c94f56ebe3c2ccb4b9880afb17 1f77abf0bded4ab9
Resource associated with Activity:
    service.name: unknown_service:links-sampler


568a2b9489c58e7a5a769d264a9ddf28: ParentBasedSampler decision: Drop
568a2b9489c58e7a5a769d264a9ddf28: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

4f8d972b0d7727821ce4a307a7be8e8f: ParentBasedSampler decision: Drop
4f8d972b0d7727821ce4a307a7be8e8f: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

ce940241ed33e1a030da3e9d201101d3: ParentBasedSampler decision: Drop
ce940241ed33e1a030da3e9d201101d3: At least one linked activity
(TraceID: ba0d91887309399029719e2a71a12f62, SpanID: 61aafe295913080f) is sampled.
Hence, LinksBasedSampler decision is RecordAndSample

Activity.TraceId:            ce940241ed33e1a030da3e9d201101d3
Activity.SpanId:             5cf3d63926ce4fd5
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: LinksAndParentBasedSampler.Example
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-04-18T16:52:16.1127688Z
Activity.Duration:           00:00:00.0021072
Activity.Tags:
    foo: bar
Activity.Links:
    5223cff39311c741ef50aca58e4270c3 e401b6840acebf43
    398b43fee8a75b068cdd11018ef528b0 24cfa4d5fb310b9d
    34351a0f492d65ef92ca0db3238f5146 5c0a56a16291d765
    ba0d91887309399029719e2a71a12f62 61aafe295913080f
    de18a8af2d20972cd4f9439fcd51e909 4c40bc6037e58bf9
Resource associated with Activity:
    service.name: unknown_service:links-sampler


ac46618da4495897bacd7d399e6fc6d8: ParentBasedSampler decision: Drop
ac46618da4495897bacd7d399e6fc6d8: No linked span is sampled. Hence,
LinksBasedSampler decision is Drop.

68a3a05e0348d2a2c1c3db34bc3fd2f5: ParentBasedSampler decision: Drop
68a3a05e0348d2a2c1c3db34bc3fd2f5: At least one linked activity
(TraceID: 87773d89fba942b0109d6ce0876bb67e, SpanID: 2aaac98d4e48c261) is sampled.
Hence, LinksBasedSampler decision is RecordAndSample

Activity.TraceId:            68a3a05e0348d2a2c1c3db34bc3fd2f5
Activity.SpanId:             3d0222f56b0e1e5d
Activity.TraceFlags:         Recorded
Activity.ActivitySourceName: LinksAndParentBasedSampler.Example
Activity.DisplayName:        Main
Activity.Kind:               Internal
Activity.StartTime:          2023-04-18T16:52:16.1553354Z
Activity.Duration:           00:00:00.0049821
Activity.Tags:
    foo: bar
Activity.Links:
    7175fbd18da2783dc594d1e8f3260c74 13019d9a06a5505b
    59c9bdd52eb5cf23eae9001006743fcf 25573e0f1b290b8d
    87773d89fba942b0109d6ce0876bb67e 2aaac98d4e48c261
    0a1f65c47f556336b4028b515d363810 0816a2a2b7d4ea0b
    7602375d3eae7e849a9dc27e858dc1c2 b918787b895b1374
Resource associated with Activity:
    service.name: unknown_service:links-sampler
```
