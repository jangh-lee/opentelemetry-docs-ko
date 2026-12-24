---
title: 샘플링
description: 생성되는 텔레메트리의 양을 줄인다
---

[샘플링](/docs/concepts/sampling/)은 시스템이 생성하는 트레이스의 양을 제한하는 과정이다. JavaScript SDK는 여러 [헤드 샘플러](/docs/concepts/sampling/#head-sampling)를 제공한다.

## 기본 동작

기본적으로 모든 스팬이 샘플링되므로 트레이스의 100%가 샘플링된다. 데이터 양을 관리할 필요가 없다면 샘플러를 설정하지 않아도 된다.

## TraceIDRatioBasedSampler

샘플링할 때 가장 흔히 쓰는 헤드 샘플러는 TraceIdRatioBasedSampler이다. 파라미터로 전달한 비율만큼 트레이스를 결정적으로 샘플링한다.

### 환경 변수

TraceIdRatioBasedSampler는 환경 변수로 구성할 수 있다.

```shell
export OTEL_TRACES_SAMPLER="traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.1"
```

이 설정은 트레이스의 10%만 생성되도록 스팬을 샘플링하라고 SDK에 지시한다.

### Node.js

TraceIdRatioBasedSampler는 코드에서도 구성할 수 있다. 다음은 Node.js 예시이다.

<div class="otel-tabs">
<input type="radio" name="tabs-109" id="tab-109-1" checked /><label for="tab-109-1">TypeScript</label>
<section>

```ts
import { TraceIdRatioBasedSampler } from '@opentelemetry/sdk-trace';

const samplePercentage = 0.1;

const sdk = new NodeSDK({
  // 다른 SDK 구성 파라미터를 여기에 둔다
  sampler: new TraceIdRatioBasedSampler(samplePercentage),
});
```

</section>
<input type="radio" name="tabs-109" id="tab-109-2" /><label for="tab-109-2">JavaScript</label>
<section>

```js
const { TraceIdRatioBasedSampler } = require('@opentelemetry/sdk-trace');

const samplePercentage = 0.1;

const sdk = new NodeSDK({
  // 다른 SDK 구성 파라미터를 여기에 둔다
  sampler: new TraceIdRatioBasedSampler(samplePercentage),
});
```

</section>
</div>

### 브라우저

TraceIdRatioBasedSampler는 코드에서도 구성할 수 있다. 다음은 브라우저 앱 예시이다.

<div class="otel-tabs">
<input type="radio" name="tabs-110" id="tab-110-1" checked /><label for="tab-110-1">TypeScript</label>
<section>

```ts
import {
  TracerProvider,
  TraceIdRatioBasedSampler,
} from '@opentelemetry/sdk-trace';

const samplePercentage = 0.1;

const tracerProvider = new TracerProvider({
  sampler: new TraceIdRatioBasedSampler(samplePercentage),
});
```

</section>
<input type="radio" name="tabs-110" id="tab-110-2" /><label for="tab-110-2">JavaScript</label>
<section>

```js
const {
  TracerProvider,
  TraceIdRatioBasedSampler,
} = require('@opentelemetry/sdk-trace');

const samplePercentage = 0.1;

const tracerProvider = new TracerProvider({
  sampler: new TraceIdRatioBasedSampler(samplePercentage),
});
```

</section>
</div>
