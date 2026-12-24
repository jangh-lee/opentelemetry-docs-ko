---
title: 계측
description: OpenTelemetry JavaScript 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

:::note
이 페이지에서는 트레이스, 메트릭, 로그를 코드에 _수동으로_ 추가하는 방법을 알아본다. 한 가지 계측 방식만 써야 하는 것은 아니다. [자동 계측](/docs/zero-code/js/)으로 시작한 뒤 필요에 따라 수동 계측으로 코드를 보강하면 된다.

또한 코드가 의존하는 라이브러리의 계측 코드는 직접 작성하지 않아도 된다. 라이브러리에 OpenTelemetry가 _네이티브로_ 내장되어 있을 수 있고, [계측 라이브러리](/docs/languages/js/libraries/)를 활용할 수도 있기 때문이다.
:::

<a id="example-app"></a>

## 예제 앱 준비

이 페이지는 수동 계측을 익힐 수 있도록 [시작하기](/docs/languages/js/getting-started/nodejs/)의 예제 앱을 수정해 사용한다.

예제 앱을 꼭 사용할 필요는 없다. 자신의 앱이나 라이브러리를 계측하려면 여기의
안내를 따라 자신의 코드에 맞게 적용한다.

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다. 애플리케이션이 ESM으로 실행되면 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)에 명시된 대로 로더 훅(hook)을 추가한다.
:::

<a id="example-app-dependencies"></a>

### 의존성

새 디렉터리에 빈 NPM `package.json` 파일을 만든다.

```shell
npm init -y
```

다음으로 Express 의존성을 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-72" id="tab-72-1" checked /><label for="tab-72-1">TypeScript</label>
<section>

```sh
npm install express @types/express
npm install -D tsx  # a tool to run TypeScript (.ts) files directly with node
```

</section>
<input type="radio" name="tabs-72" id="tab-72-2" /><label for="tab-72-2">JavaScript</label>
<section>

```sh
npm install express
```

</section>
</div>

### HTTP 서버 만들고 실행하기

_라이브러리_ 계측과 독립 실행 _앱_ 계측의 차이를 보여주기 위해 주사위 굴리기를 *라이브러리 파일*로 분리하고, *앱 파일*에서 의존성으로 가져온다.

`dice.ts`(TypeScript를 사용하지 않으면 `dice.js`)라는 *라이브러리 파일*을 생성하고 다음 코드를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-73" id="tab-73-1" checked /><label for="tab-73-1">TypeScript</label>
<section>

```ts
/*dice.ts*/
function rollOnce(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

export function rollTheDice(rolls: number, min: number, max: number) {
  const result: number[] = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}
```

</section>
<input type="radio" name="tabs-73" id="tab-73-2" /><label for="tab-73-2">JavaScript</label>
<section>

```js
/*dice.js*/
function rollOnce(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function rollTheDice(rolls, min, max) {
  const result = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}

module.exports = { rollTheDice };
```

</section>
</div>

`app.ts`(TypeScript를 사용하지 않으면 `app.js`)라는 *앱 파일*을 생성하고 다음 코드를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-74" id="tab-74-1" checked /><label for="tab-74-1">TypeScript</label>
<section>

```ts
/*app.ts*/
import express, { type Express } from 'express';
import { rollTheDice } from './dice';

const PORT: number = parseInt(process.env.PORT || '8080');
const app: Express = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
<input type="radio" name="tabs-74" id="tab-74-2" /><label for="tab-74-2">JavaScript</label>
<section>

```js
/*app.js*/
const express = require('express');
const { rollTheDice } = require('./dice.js');

const PORT = parseInt(process.env.PORT || '8080');
const app = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
</div>

동작하는지 확인하려면 다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서 <http://localhost:8080/rolldice?rolls=12>를 연다.

<div class="otel-tabs">
<input type="radio" name="tabs-75" id="tab-75-1" checked /><label for="tab-75-1">TypeScript</label>
<section>

```console
$ npx tsx app.ts
Listening for requests on http://localhost:8080
```

</section>
<input type="radio" name="tabs-75" id="tab-75-2" /><label for="tab-75-2">JavaScript</label>
<section>

```console
$ node app.js
Listening for requests on http://localhost:8080
```

</section>
</div>

## 수동 계측 설정

### 의존성

OpenTelemetry API 패키지를 설치한다.

```shell
npm install @opentelemetry/api @opentelemetry/resources @opentelemetry/semantic-conventions
```

<a id="initialize-the-sdk"></a>

### SDK 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

Node.js 애플리케이션을 계측한다면 [OpenTelemetry SDK for Node.js](https://www.npmjs.com/package/@opentelemetry/sdk-node)를 설치한다.

```shell
npm install @opentelemetry/sdk-node @opentelemetry/sdk-trace @opentelemetry/sdk-metrics
```

애플리케이션의 다른 모듈을 로드하기 전에 SDK를 초기화해야 한다. SDK를 초기화하지 않거나 너무 늦게 초기화하면, API에서 트레이서나 미터를 가져오는 모든 라이브러리에 no-op 구현이 제공된다.

<div class="otel-tabs">
<input type="radio" name="tabs-76" id="tab-76-1" checked /><label for="tab-76-1">TypeScript</label>
<section>

```ts
/*instrumentation.ts*/
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace';
import {
  PeriodicExportingMetricReader,
  ConsoleMetricExporter,
} from '@opentelemetry/sdk-metrics';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'dice-server',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
  traceExporter: new ConsoleSpanExporter(),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
    }),
  ],
});

sdk.start();
```

</section>
<input type="radio" name="tabs-76" id="tab-76-2" /><label for="tab-76-2">JavaScript</label>
<section>

```js
/*instrumentation.mjs*/
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace';
import {
  PeriodicExportingMetricReader,
  ConsoleMetricExporter,
} from '@opentelemetry/sdk-metrics';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'dice-server',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
  traceExporter: new ConsoleSpanExporter(),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
    }),
  ],
});

sdk.start();
```

</section>
</div>

다음 예제는 디버깅과 로컬 개발을 위해 텔레메트리를 콘솔로 내보낸다. 수동 계측 설정을 마친 뒤에는 [앱의 텔레메트리 데이터를 하나 이상의 텔레메트리 백엔드로 내보내도록](/docs/languages/js/exporters/) 알맞은 익스포터를 구성해야 한다.

이 예제는 서비스의 논리적 이름을 담는 SDK의 필수 기본 속성 `service.name`과, 서비스 API 또는 구현의 버전을 담는 선택 속성(하지만 적극 권장한다!) `service.version`도 설정한다.

리소스 속성을 설정하는 다른 방법도 있다. 자세한 내용은 [리소스](/docs/languages/js/resources/)를 참고한다.

:::note
`--import instrumentation.ts`(TypeScript)를 사용하는 다음 예제에는 Node.js v20 이상이 필요하다. Node.js v18을 사용한다면 JavaScript 예제를 사용한다.
:::

<div class="otel-tabs">
<input type="radio" name="tabs-77" id="tab-77-1" checked /><label for="tab-77-1">TypeScript</label>
<section>

```sh
npx tsx --import ./instrumentation.ts app.ts
```

</section>
<input type="radio" name="tabs-77" id="tab-77-2" /><label for="tab-77-2">JavaScript</label>
<section>

```sh
node --import ./instrumentation.mjs app.js
```

</section>
</div>

이 기본 설정만으로는 아직 앱에 아무 영향이 없다. [트레이스](#traces), [메트릭](#metrics), [로그](#logs)를 위한 코드를 추가해야 한다.

의존성의 텔레메트리 데이터를 생성하려면 OpenTelemetry SDK for Node.js에 계측 라이브러리를 등록하면 된다. 자세한 내용은 [라이브러리](/docs/languages/js/libraries/)를 참고한다.

<a id="traces"></a>

## 트레이스

<a id="initialize-tracing"></a>

### 트레이싱 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

앱에서 [트레이싱](/docs/concepts/signals/traces/)을 활성화하려면
[`Tracer`](/docs/concepts/signals/traces/#tracer)를 만들 수 있게 해 주는
[`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)가 초기화되어
있어야 한다.

`TracerProvider`를 생성하지 않으면 OpenTelemetry 트레이싱 API는 no-op 구현을 사용하며 데이터를 생성하지 못한다. 아래에서 설명하는 대로, Node와 브라우저의 모든 SDK 초기화 코드를 담도록 `instrumentation.ts`(또는 `instrumentation.js`) 파일을 수정한다.

#### Node.js

위의 [SDK 초기화](#initialize-the-sdk) 안내를 따랐다면 `TracerProvider`가 이미 설정되어 있다. [트레이서 가져오기](#acquiring-a-tracer)로 넘어가면 된다.

#### 브라우저

:::caution
브라우저용 클라이언트 계측은 **실험적**이며 대부분 **명세되지 않았다**. 도움을 주고 싶다면 [Browser SIG](https://github.com/open-telemetry/opentelemetry-browser)에 연락한다.
:::

먼저 필요한 패키지가 있는지 확인한다.

```shell
npm install @opentelemetry/api \
  @opentelemetry/resources \
  @opentelemetry/semantic-conventions \
  @opentelemetry/sdk-trace \
  @opentelemetry/core
```

다음으로 `instrumentation.ts`(또는 `instrumentation.js`)에 모든 SDK 초기화 코드를 담도록 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-78" id="tab-78-1" checked /><label for="tab-78-1">TypeScript</label>
<section>

```ts
import { context, propagation, trace } from '@opentelemetry/api';
import {
  defaultResource,
  resourceFromAttributes,
} from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';
import {
  BatchSpanProcessor,
  ConsoleSpanExporter,
  StackContextManager,
  TracerProvider,
} from '@opentelemetry/sdk-trace';
import {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} from '@opentelemetry/core';

const resource = defaultResource().merge(
  resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'service-name-here',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
);

const tracerProvider = new TracerProvider({
  resource,
  spanProcessors: [
    new BatchSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ],
});
trace.setGlobalTracerProvider(tracerProvider);

context.setGlobalContextManager(new StackContextManager().enable());

const propagator = new CompositePropagator({
  propagators: [new W3CBaggagePropagator(), new W3CTraceContextPropagator()],
});
propagation.setGlobalPropagator(propagator);
```

</section>
<input type="radio" name="tabs-78" id="tab-78-2" /><label for="tab-78-2">JavaScript</label>
<section>

```js
const { context, propagation, trace } require('@opentelemetry/api');
const {
  defaultResource,
  resourceFromAttributes,
} require('@opentelemetry/resources');
const {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} require('@opentelemetry/semantic-conventions');
const {
  BatchSpanProcessor,
  ConsoleSpanExporter,
  StackContextManager,
  TracerProvider,
} require('@opentelemetry/sdk-trace');
const {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} require('@opentelemetry/core');

const resource = defaultResource().merge(
  resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'service-name-here',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
);

const tracerProvider = new TracerProvider({
  resource,
  spanProcessors: [
    new BatchSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ]
});
trace.setGlobalTracerProvider(tracerProvider);

context.setGlobalContextManager(new StackContextManager().enable());

const propagator = new CompositePropagator({
  propagators: [
    new W3CBaggagePropagator(),
    new W3CTraceContextPropagator(),
  ],
});
propagation.setGlobalPropagator(propagator);
```

</section>
</div>

웹 애플리케이션의 나머지 부분에서 트레이싱을 사용하려면 이 파일을 웹 애플리케이션과 함께 번들링해야 한다.

이것만으로는 아직 앱에 아무 영향이 없다. 앱이 텔레메트리를 생성하게 하려면 [스팬을 생성](#create-spans)해야 한다.

#### 적절한 스팬 프로세서 선택

Node SDK는 기본적으로 `BatchSpanProcessor`를 사용하며, Web SDK 예제에서도 이 스팬 프로세서를 선택했다. `BatchSpanProcessor`는 스팬을 내보내기 전에 배치로 처리한다. 대체로 애플리케이션에 알맞은 프로세서이다.

반면 `SimpleSpanProcessor`는 스팬을 생성하는 즉시 처리한다. 스팬 5개를 생성하면 코드에서 다음 스팬을 생성하기 전에 각각 처리해 내보낸다는 뜻이다. 배치를 잃는 위험을 피하고 싶거나 개발 중에 OpenTelemetry를 실험할 때 유용할 수 있다. 하지만 특히 스팬을 네트워크로 내보낸다면 오버헤드가 상당할 수 있다. 스팬을 생성하는 호출이 있을 때마다 처리해 네트워크로 보낸 뒤에야 앱 실행이 계속된다.

대부분의 경우에는 `SimpleSpanProcessor`보다 `BatchSpanProcessor`를 사용한다.

<a id="acquiring-a-tracer"></a>

### 트레이서 가져오기

애플리케이션에서 수동 트레이싱 코드를 작성하는 모든 곳에서 `getTracer`를 호출해 트레이서를 가져와야 한다. 예를 들면 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-79" id="tab-79-1" checked /><label for="tab-79-1">TypeScript</label>
<section>

```ts
import { trace } from '@opentelemetry/api';
//...

const tracer = trace.getTracer(
  'instrumentation-scope-name',
  'instrumentation-scope-version',
);

// 이제 'tracer'로 트레이싱할 수 있다!
```

</section>
<input type="radio" name="tabs-79" id="tab-79-2" /><label for="tab-79-2">JavaScript</label>
<section>

```js
const { trace } = require('@opentelemetry/api');
//...

const tracer = trace.getTracer(
  'instrumentation-scope-name',
  'instrumentation-scope-version',
);

// 이제 'tracer'로 트레이싱할 수 있다!
```

</section>
</div>

`instrumentation-scope-name`과 `instrumentation-scope-version` 값은 패키지, 모듈, 클래스 이름처럼 [계측 범위(instrumentation scope)](/docs/concepts/instrumentation-scope/)를 고유하게 식별해야 한다. 이름은 필수이며, 버전은 선택 사항이지만 지정하기를 권장한다.

일반적으로 `tracer` 인스턴스를 앱의 다른 부분에 export하기보다 필요할 때 앱에서 `getTracer`를 호출하기를 권장한다. 이렇게 하면 다른 필수 의존성이 얽혔을 때 생기는 까다로운 애플리케이션 로드 문제를 피하는 데 도움이 된다.

[예제 앱](#example-app)에서는 알맞은 계측 범위로 트레이서를 가져올 수 있는 곳이 두 군데이다.

첫째, _애플리케이션 파일_ `app.ts`(또는 `app.js`)이다.

<div class="otel-tabs">
<input type="radio" name="tabs-80" id="tab-80-1" checked /><label for="tab-80-1">TypeScript</label>
<section>

```ts {6}
/*app.ts*/
import { trace } from '@opentelemetry/api';
import express, { type Express } from 'express';
import { rollTheDice } from './dice';

const tracer = trace.getTracer('dice-server', '0.1.0');

const PORT: number = parseInt(process.env.PORT || '8080');
const app: Express = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
<input type="radio" name="tabs-80" id="tab-80-2" /><label for="tab-80-2">JavaScript</label>
<section>

```js {6}
/*app.js*/
const { trace } = require('@opentelemetry/api');
const express = require('express');
const { rollTheDice } = require('./dice.js');

const tracer = trace.getTracer('dice-server', '0.1.0');

const PORT = parseInt(process.env.PORT || '8080');
const app = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
</div>

둘째, _라이브러리 파일_ `dice.ts`(또는 `dice.js`)이다.

<div class="otel-tabs">
<input type="radio" name="tabs-81" id="tab-81-1" checked /><label for="tab-81-1">TypeScript</label>
<section>

```ts {4}
/*dice.ts*/
import { trace } from '@opentelemetry/api';

const tracer = trace.getTracer('dice-lib');

function rollOnce(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

export function rollTheDice(rolls: number, min: number, max: number) {
  const result: number[] = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}
```

</section>
<input type="radio" name="tabs-81" id="tab-81-2" /><label for="tab-81-2">JavaScript</label>
<section>

```js {4}
/*dice.js*/
const { trace } = require('@opentelemetry/api');

const tracer = trace.getTracer('dice-lib');

function rollOnce(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function rollTheDice(rolls, min, max) {
  const result = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}

module.exports = { rollTheDice };
```

</section>
</div>

<a id="create-spans"></a>

### 스팬 생성

[트레이서](/docs/concepts/signals/traces/#tracer)를 초기화했으니 이제 [스팬](/docs/concepts/signals/traces/#spans)을 생성할 수 있다.

OpenTelemetry JavaScript API는 스팬을 생성하는 두 가지 메서드를 제공한다.

- [`tracer.startSpan`](https://open-telemetry.github.io/opentelemetry-js/interfaces/_opentelemetry_api._opentelemetry_api.Tracer.html#startspan): 컨텍스트에 설정하지 않고 새 스팬을 시작한다.
- [`tracer.startActiveSpan`](https://open-telemetry.github.io/opentelemetry-js/interfaces/_opentelemetry_api._opentelemetry_api.Tracer.html#startactivespan): 새 스팬을 시작하고, 생성한 스팬을 첫 번째 인자로 넘겨 지정한 콜백 함수를 호출한다. 새 스팬은 컨텍스트에 설정되고, 이 컨텍스트는 함수가 실행되는 동안 활성화된다.

대부분의 경우 후자(`tracer.startActiveSpan`)를 사용하는 것이 좋다. 스팬과 해당 컨텍스트를 활성 상태로 설정해 주기 때문이다.

아래 코드는 활성 스팬을 생성하는 방법을 보여준다.

<div class="otel-tabs">
<input type="radio" name="tabs-82" id="tab-82-1" checked /><label for="tab-82-1">TypeScript</label>
<section>

```ts
import { trace, type Span } from '@opentelemetry/api';

/* ... */

export function rollTheDice(rolls: number, min: number, max: number) {
  // 스팬을 생성한다. 스팬은 반드시 닫아야 한다.
  return tracer.startActiveSpan('rollTheDice', (span: Span) => {
    const result: number[] = [];
    for (let i = 0; i < rolls; i++) {
      result.push(rollOnce(min, max));
    }
    // 스팬을 반드시 종료한다!
    span.end();
    return result;
  });
}
```

</section>
<input type="radio" name="tabs-82" id="tab-82-2" /><label for="tab-82-2">JavaScript</label>
<section>

```js
function rollTheDice(rolls, min, max) {
  // 스팬을 생성한다. 스팬은 반드시 닫아야 한다.
  return tracer.startActiveSpan('rollTheDice', (span) => {
    const result = [];
    for (let i = 0; i < rolls; i++) {
      result.push(rollOnce(min, max));
    }
    // 스팬을 반드시 종료한다!
    span.end();
    return result;
  });
}
```

</section>
</div>

여기까지 [예제 앱](#example-app) 안내를 따랐다면 위 코드를 라이브러리 파일 `dice.ts`(또는 `dice.js`)에 복사할 수 있다. 이제 앱에서 스팬이 생성되는 것을 볼 수 있다.

다음과 같이 앱을 시작한 뒤 브라우저나 `curl`로 <http://localhost:8080/rolldice?rolls=12>에 접속해 요청을 보낸다.

<div class="otel-tabs">
<input type="radio" name="tabs-83" id="tab-83-1" checked /><label for="tab-83-1">TypeScript</label>
<section>

```sh
npx tsx --import ./instrumentation.ts app.ts
```

</section>
<input type="radio" name="tabs-83" id="tab-83-2" /><label for="tab-83-2">JavaScript</label>
<section>

```sh
node --import ./instrumentation.mjs app.js
```

</section>
</div>

잠시 뒤 `ConsoleSpanExporter`가 콘솔에 다음과 비슷한 스팬을 출력한다.

```js
{
  resource: {
    attributes: {
      'service.name': 'dice-server',
      'service.version': '0.1.0',
      // ...
    }
  },
  instrumentationScope: { name: 'dice-lib', version: undefined, schemaUrl: undefined },
  traceId: '30d32251088ba9d9bca67b09c43dace0',
  parentSpanContext: undefined,
  traceState: undefined,
  name: 'rollTheDice',
  id: 'cc8a67c2d4840402',
  kind: 0,
  timestamp: 1756165206470000,
  duration: 35.584,
  attributes: {},
  status: { code: 0 },
  events: [],
  links: []
}
```

### 중첩 스팬 만들기

중첩 [스팬](/docs/concepts/signals/traces/#spans)을 사용하면 본질적으로 중첩된
작업을 추적할 수 있다. 예를 들어 아래의 `rollOnce()` 함수는 중첩된 작업을 나타낸다.
다음 샘플은 `rollOnce()`를 추적하는 중첩 스팬을 만든다.

<div class="otel-tabs">
<input type="radio" name="tabs-84" id="tab-84-1" checked /><label for="tab-84-1">TypeScript</label>
<section>

```ts
function rollOnce(i: number, min: number, max: number) {
  return tracer.startActiveSpan(`rollOnce:${i}`, (span: Span) => {
    const result = Math.floor(Math.random() * (max - min + 1) + min);
    span.end();
    return result;
  });
}

export function rollTheDice(rolls: number, min: number, max: number) {
  // 스팬을 생성한다. 스팬은 반드시 닫아야 한다.
  return tracer.startActiveSpan('rollTheDice', (parentSpan: Span) => {
    const result: number[] = [];
    for (let i = 0; i < rolls; i++) {
      result.push(rollOnce(i, min, max));
    }
    // 스팬을 반드시 종료한다!
    parentSpan.end();
    return result;
  });
}
```

</section>
<input type="radio" name="tabs-84" id="tab-84-2" /><label for="tab-84-2">JavaScript</label>
<section>

```js
function rollOnce(i, min, max) {
  return tracer.startActiveSpan(`rollOnce:${i}`, (span) => {
    const result = Math.floor(Math.random() * (max - min + 1) + min);
    span.end();
    return result;
  });
}

function rollTheDice(rolls, min, max) {
  // 스팬을 생성한다. 스팬은 반드시 닫아야 한다.
  return tracer.startActiveSpan('rollTheDice', (parentSpan) => {
    const result = [];
    for (let i = 0; i < rolls; i++) {
      result.push(rollOnce(i, min, max));
    }
    // 스팬을 반드시 종료한다!
    parentSpan.end();
    return result;
  });
}
```

</section>
</div>

이 코드는 *roll*마다 `parentSpan`의 ID를 부모 ID로 가지는 자식 스팬을 생성한다.

```js
{
  traceId: '6469e115dc1562dd768c999da0509615',
  parentSpanContext: {
    traceId: '6469e115dc1562dd768c999da0509615',
    spanId: '38691692d6bc3395',
    // ...
  },
  name: 'rollOnce:0',
  id: '36423bc1ce7532b0',
  timestamp: 1756165362215000,
  duration: 85.667,
  // ...
}
{
  traceId: '6469e115dc1562dd768c999da0509615',
  parentSpanContext: {
    traceId: '6469e115dc1562dd768c999da0509615',
    spanId: '38691692d6bc3395',
    // ...
  },
  name: 'rollOnce:1',
  id: 'ed9bbba2264d6872',
  timestamp: 1756165362215000,
  duration: 16.834,
  // ...
}
{
  traceId: '6469e115dc1562dd768c999da0509615',
  parentSpanContext: undefined,
  name: 'rollTheDice',
  id: '38691692d6bc3395',
  timestamp: 1756165362214000,
  duration: 1022.209,
  // ...
}
```

### 독립 스팬 생성

앞의 예제는 활성 스팬을 생성하는 방법을 보여주었다. 경우에 따라서는 중첩되지 않고 서로 형제 관계인 비활성 스팬을 생성하고 싶을 수 있다.

```js
const doWork = () => {
  const span1 = tracer.startSpan('work-1');
  // 작업 수행
  const span2 = tracer.startSpan('work-2');
  // 작업을 더 수행한다
  const span3 = tracer.startSpan('work-3');
  // 작업을 더 수행한다

  span1.end();
  span2.end();
  span3.end();
};
```

이 예제에서 `span1`, `span2`, `span3`은 형제 스팬이며 어느 것도 현재 활성 스팬으로 간주되지 않는다. 서로 중첩되지 않고 같은 부모를 공유한다.

이런 구조는 함께 묶이지만 개념적으로는 서로 독립적인 작업 단위가 있을 때 유용하다.

### 현재 스팬 가져오기

프로그램 실행 중 특정 시점에 현재(활성) [스팬](/docs/concepts/signals/traces/#spans)으로 작업해야 할 때가 있다.

```js
const activeSpan = opentelemetry.trace.getActiveSpan();

// 활성 스팬으로 작업을 수행하고, 유스케이스에 맞으면 선택적으로 종료한다.
```

### 컨텍스트에서 스팬 가져오기

활성 스팬이 아닐 수도 있는 특정 컨텍스트에서 [스팬](/docs/concepts/signals/traces/#spans)을 가져오는 것도 유용할 수 있다.

```js
const ctx = getContextFromSomewhere();
const span = opentelemetry.trace.getSpan(ctx);

// 가져온 스팬으로 작업을 수행하고, 유스케이스에 맞으면 선택적으로 종료한다.
```

### 속성

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 [`Span`](/docs/concepts/signals/traces/#spans)에 키/값 쌍을 붙여, 추적 중인 현재 작업의 정보를 더 담을 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-85" id="tab-85-1" checked /><label for="tab-85-1">TypeScript</label>
<section>

```ts
function rollOnce(i: number, min: number, max: number) {
  return tracer.startActiveSpan(`rollOnce:${i}`, (span: Span) => {
    const result = Math.floor(Math.random() * (max - min + 1) + min);

    // 스팬에 속성을 추가한다
    span.setAttribute('dicelib.rolled', result.toString());

    span.end();
    return result;
  });
}
```

</section>
<input type="radio" name="tabs-85" id="tab-85-2" /><label for="tab-85-2">JavaScript</label>
<section>

```js
function rollOnce(i, min, max) {
  return tracer.startActiveSpan(`rollOnce:${i}`, (span) => {
    const result = Math.floor(Math.random() * (max - min + 1) + min);

    // 스팬에 속성을 추가한다
    span.setAttribute('dicelib.rolled', result.toString());

    span.end();
    return result;
  });
}
```

</section>
</div>

스팬을 생성할 때 속성을 추가할 수도 있다.

```javascript
tracer.startActiveSpan(
  'app.new-span',
  { attributes: { attribute1: 'value1' } },
  (span) => {
    // 작업을 수행한다...

    span.end();
  },
);
```

<div class="otel-tabs">
<input type="radio" name="tabs-86" id="tab-86-1" checked /><label for="tab-86-1">TypeScript</label>
<section>

```ts
function rollTheDice(rolls: number, min: number, max: number) {
  return tracer.startActiveSpan(
    'rollTheDice',
    { attributes: { 'dicelib.rolls': rolls.toString() } },
    (span: Span) => {
      /* ... */
    },
  );
}
```

</section>
<input type="radio" name="tabs-86" id="tab-86-2" /><label for="tab-86-2">JavaScript</label>
<section>

```js
function rollTheDice(rolls, min, max) {
  return tracer.startActiveSpan(
    'rollTheDice',
    { attributes: { 'dicelib.rolls': rolls.toString() } },
    (span) => {
      /* ... */
    },
  );
}
```

</section>
</div>

#### 시맨틱 속성

HTTP나 데이터베이스 호출처럼 잘 알려진 프로토콜의 작업을 나타내는 스팬에는 시맨틱 컨벤션이 있다. 이런 스팬의 시맨틱 컨벤션은 명세의 [트레이스 시맨틱 컨벤션](/docs/specs/semconv/general/trace/)에 정의되어 있다. 이 가이드의 간단한 예제에서는 소스 코드 속성을 사용할 수 있다.

먼저 시맨틱 컨벤션을 애플리케이션 의존성으로 추가한다.

```shell
npm install --save @opentelemetry/semantic-conventions
```

애플리케이션 파일 맨 위에 다음을 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-87" id="tab-87-1" checked /><label for="tab-87-1">TypeScript</label>
<section>

```ts
import {
  ATTR_CODE_FUNCTION_NAME,
  ATTR_CODE_FILE_PATH,
} from '@opentelemetry/semantic-conventions';
```

</section>
<input type="radio" name="tabs-87" id="tab-87-2" /><label for="tab-87-2">JavaScript</label>
<section>

```js
const {
  ATTR_CODE_FUNCTION_NAME,
  ATTR_CODE_FILE_PATH,
} = require('@opentelemetry/semantic-conventions');
```

</section>
</div>

마지막으로 시맨틱 속성을 포함하도록 파일을 수정한다.

```javascript
const doWork = () => {
  tracer.startActiveSpan('app.doWork', (span) => {
    span.setAttribute(ATTR_CODE_FUNCTION_NAME, 'doWork');
    span.setAttribute(ATTR_CODE_FILE_PATH, __filename);

    // 작업 수행...

    span.end();
  });
};
```

### 스팬 이벤트

[스팬 이벤트](/docs/concepts/signals/traces/#span-events)는 [`Span`](/docs/concepts/signals/traces/#spans)에 붙는 사람이 읽을 수 있는 메시지로, 지속 시간 없이 타임스탬프 하나로 추적할 수 있는 개별 이벤트를 나타낸다. 원시적인 로그라고 생각하면 된다.

```js
span.addEvent('Doing something');

const result = doWork();
```

추가 [속성](/docs/concepts/signals/traces/#attributes)을 넣어 스팬 이벤트를 생성할 수도 있다.

```js
span.addEvent('some log', {
  'log.severity': 'error',
  'log.message': 'Data not found',
  'request.id': requestId,
});
```

### 스팬 링크

[`Span`](/docs/concepts/signals/traces/#spans)은 인과 관계가 있는 다른 스팬을 가리키는 [`Link`](/docs/concepts/signals/traces/#span-links)를 0개 이상 가지고 생성할 수 있다. 하나 이상의 트레이스를 현재 스팬과 연관 짓는 것이 흔한 시나리오이다.

```js
const someFunction = (spanToLinkFrom) => {
  const options = {
    links: [
      {
        context: spanToLinkFrom.spanContext(),
      },
    ],
  };

  tracer.startActiveSpan('app.someFunction', options, (span) => {
    // 작업 수행...

    span.end();
  });
};
```

<a id="span-status"></a>

### 스팬 상태

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-88" id="tab-88-1" checked /><label for="tab-88-1">TypeScript</label>
<section>

```ts
import opentelemetry, { SpanStatusCode } from '@opentelemetry/api';

// ...

tracer.startActiveSpan('app.doWork', (span) => {
  for (let i = 0; i <= Math.floor(Math.random() * 40000000); i += 1) {
    if (i > 10000) {
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: 'Error',
      });
    }
  }

  span.end();
});
```

</section>
<input type="radio" name="tabs-88" id="tab-88-2" /><label for="tab-88-2">JavaScript</label>
<section>

```js
const opentelemetry = require('@opentelemetry/api');

// ...

tracer.startActiveSpan('app.doWork', (span) => {
  for (let i = 0; i <= Math.floor(Math.random() * 40000000); i += 1) {
    if (i > 10000) {
      span.setStatus({
        code: opentelemetry.SpanStatusCode.ERROR,
        message: 'Error',
      });
    }
  }

  span.end();
});
```

</section>
</div>

### 예외 기록

예외가 발생하면 기록하는 것이 좋다. [스팬 상태](#span-status) 설정과 함께 하기를 권장한다.

<div class="otel-tabs">
<input type="radio" name="tabs-89" id="tab-89-1" checked /><label for="tab-89-1">TypeScript</label>
<section>

```ts
import { trace, SpanStatusCode } from '@opentelemetry/api';

// ...

try {
  doWork();
} catch (ex) {
  if (ex instanceof Error) {
    span.recordException(ex);
  }
  span.setStatus({ code: SpanStatusCode.ERROR });
}
```

</section>
<input type="radio" name="tabs-89" id="tab-89-2" /><label for="tab-89-2">JavaScript</label>
<section>

```js
const { SpanStatusCode } = require('@opentelemetry/api');

// ...

try {
  doWork();
} catch (ex) {
  if (ex instanceof Error) {
    span.recordException(ex);
  }
  span.setStatus({ code: SpanStatusCode.ERROR });
}
```

</section>
</div>

### `sdk-trace` 사용과 스팬 컨텍스트 수동 전파

경우에 따라 Node.js SDK와 Web SDK를 모두 사용할 수 없을 수 있다. 초기화 코드를 제외한 가장 큰 차이는, 중첩 스팬을 생성하려면 스팬을 현재 컨텍스트에서 직접 활성 상태로 설정해야 한다는 것이다.

#### `sdk-trace`로 트레이싱 초기화

트레이싱 초기화는 Node.js나 Web SDK에서 하는 방식과 비슷하다.

<div class="otel-tabs">
<input type="radio" name="tabs-90" id="tab-90-1" checked /><label for="tab-90-1">TypeScript</label>
<section>

```ts
import { trace, propagation } from '@opentelemetry/api';
import {
  CompositePropagator,
  W3CTraceContextPropagator,
  W3CBaggagePropagator,
} from '@opentelemetry/core';
import {
  BatchSpanProcessor,
  ConsoleSpanExporter,
  TracerProvider,
} from '@opentelemetry/sdk-trace';

trace.setGlobalTracerProvider(
  new TracerProvider({
    spanProcessors: [
      new BatchSpanProcessor({ exporter: new ConsoleSpanExporter() })
    ],
  }
);

propagation.setGlobalPropagator(
  new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
  }),
);

// 모든 계측 코드에서 접근할 객체이다
const tracer = trace.getTracer('example-basic-tracer-node');
```

</section>
<input type="radio" name="tabs-90" id="tab-90-2" /><label for="tab-90-2">JavaScript</label>
<section>

```js
const { trace, context, propagation } = require('@opentelemetry/api');
const {
  CompositePropagator,
  W3CTraceContextPropagator,
  W3CBaggagePropagator,
} = require('@opentelemetry/core');
const {
  ConsoleSpanExporter,
  BatchSpanProcessor,
  TracerProvider,
} = require('@opentelemetry/sdk-trace');

trace.setGlobalTracerProvider(
  new TracerProvider({
    spanProcessors: [
      new BatchSpanProcessor({ exporter: new ConsoleSpanExporter() }),
    ],
  }),
);

propagation.setGlobalPropagator(
  new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
  }),
);

// 모든 계측 코드에서 접근할 객체이다
const tracer = trace.getTracer('example-basic-tracer-node');
```

</section>
</div>

#### `sdk-trace`로 중첩 스팬 생성

중첩 스팬을 생성하려면 방금 생성한 스팬을 현재 컨텍스트의 활성 스팬으로 설정해야 한다. `startActiveSpan`은 이 작업을 해 주지 않으므로 사용할 필요가 없다.

```javascript
const mainWork = () => {
  const parentSpan = tracer.startSpan('main');

  for (let i = 0; i < 3; i += 1) {
    doWork(parentSpan, i);
  }

  // 부모 스팬을 반드시 종료한다!
  parentSpan.end();
};

const doWork = (parent, i) => {
  // 자식 스팬을 생성하려면 현재(부모) 스팬을 컨텍스트의 활성 스팬으로 표시한 뒤,
  // 그 결과 컨텍스트를 사용해 자식 스팬을 생성해야 한다.
  const ctx = trace.setSpan(context.active(), parent);
  const span = tracer.startSpan(`doWork:${i}`, undefined, ctx);

  // 임의의 작업을 흉내 낸다.
  for (let i = 0; i <= Math.floor(Math.random() * 40000000); i += 1) {
    // empty
  }

  // 이 자식 스팬을 반드시 종료한다! 종료하지 않으면
  // 'doWork' 범위를 넘어 계속 작업을 추적한다!
  span.end();
};
```

`sdk-trace`를 사용해도 그 밖의 모든 API는 Node.js SDK나 Web SDK와 똑같이 동작한다.

<a id="metrics"></a>

## 메트릭

[메트릭](/docs/concepts/signals/metrics/)은 개별 측정값을 집계로 결합하며, 시스템 부하와 관계없이 일정한 양의 데이터를 생성한다. 집계에는 저수준 문제를 진단하는 데 필요한 세부 정보가 없지만, 추세를 파악하고 애플리케이션 런타임 텔레메트리를 제공해 스팬을 보완한다.

### 메트릭 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

앱에서 [메트릭](/docs/concepts/signals/metrics/)을 활성화하려면 [`Meter`](/docs/concepts/signals/metrics/#meter)를 만들 수 있는 초기화된 [`MeterProvider`](/docs/concepts/signals/metrics/#meter-provider)가 필요하다.

`MeterProvider`를 생성하지 않으면 OpenTelemetry 메트릭 API는 no-op 구현을 사용하며 데이터를 생성하지 못한다. 아래에서 설명하는 대로, Node와 브라우저의 모든 SDK 초기화 코드를 담도록 `instrumentation.ts`(또는 `instrumentation.js`) 파일을 수정한다.

<a id="initialize-metrics-nodejs"></a>

#### Node.js

위의 [SDK 초기화](#initialize-the-sdk) 안내를 따랐다면 `MeterProvider`가 이미 설정되어 있다. [미터 가져오기](#acquiring-a-meter)로 넘어가면 된다.

##### `sdk-metrics`로 메트릭 초기화

경우에 따라 [OpenTelemetry SDK for Node.js 전체](https://www.npmjs.com/package/@opentelemetry/sdk-node)를 사용할 수 없거나 사용하고 싶지 않을 수 있다. 브라우저에서 OpenTelemetry JavaScript를 사용하려는 경우도 마찬가지이다.

그런 경우에는 `@opentelemetry/sdk-metrics` 패키지로 메트릭을 초기화할 수 있다.

```shell
npm install @opentelemetry/sdk-metrics
```

트레이싱용으로 이미 만들지 않았다면, 모든 SDK 초기화 코드를 담은 별도의 `instrumentation.ts`(또는 `instrumentation.js`) 파일을 만든다.

<div class="otel-tabs">
<input type="radio" name="tabs-91" id="tab-91-1" checked /><label for="tab-91-1">TypeScript</label>
<section>

```ts
import { metrics } from '@opentelemetry/api';
import {
  ConsoleMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
} from '@opentelemetry/sdk-metrics';
import {
  defaultResource,
  resourceFromAttributes,
} from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';

const resource = defaultResource().merge(
  resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'dice-server',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
);

const metricReader = new PeriodicExportingMetricReader({
  exporter: new ConsoleMetricExporter(),
  // 기본값은 60000ms(60초)이다. 설명을 위해서만 10초로 설정한다.
  exportIntervalMillis: 10000,
});

const myServiceMeterProvider = new MeterProvider({
  resource: resource,
  readers: [metricReader],
});

// 이 MeterProvider를 계측하는 앱의 전역으로 설정한다.
metrics.setGlobalMeterProvider(myServiceMeterProvider);
```

</section>
<input type="radio" name="tabs-91" id="tab-91-2" /><label for="tab-91-2">JavaScript</label>
<section>

```js
const opentelemetry = require('@opentelemetry/api');
const {
  MeterProvider,
  PeriodicExportingMetricReader,
  ConsoleMetricExporter,
} = require('@opentelemetry/sdk-metrics');
const {
  defaultResource,
  resourceFromAttributes,
} = require('@opentelemetry/resources');
const {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} = require('@opentelemetry/semantic-conventions');

const resource = defaultResource().merge(
  resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'service-name-here',
    [ATTR_SERVICE_VERSION]: '0.1.0',
  }),
);

const metricReader = new PeriodicExportingMetricReader({
  exporter: new ConsoleMetricExporter(),

  // 기본값은 60000ms(60초)이다. 설명을 위해서만 10초로 설정한다.
  exportIntervalMillis: 10000,
});

const myServiceMeterProvider = new MeterProvider({
  resource: resource,
  readers: [metricReader],
});

// 이 MeterProvider를 계측하는 앱의 전역으로 설정한다.
opentelemetry.metrics.setGlobalMeterProvider(myServiceMeterProvider);
```

</section>
</div>

앱을 실행할 때 다음과 같이 이 파일을 `--import`해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-92" id="tab-92-1" checked /><label for="tab-92-1">TypeScript</label>
<section>

```sh
npx tsx --import ./instrumentation.ts app.ts
```

</section>
<input type="radio" name="tabs-92" id="tab-92-2" /><label for="tab-92-2">JavaScript</label>
<section>

```sh
node --import ./instrumentation.mjs app.js
```

</section>
</div>

이제 `MeterProvider`를 구성했으므로 `Meter`를 얻을 수 있다.

<a id="acquiring-a-meter"></a>

### 미터 얻기

애플리케이션에서 수동으로 계측한 코드가 있는 곳이면 어디서든 `getMeter`를 호출해 미터를 가져올 수 있다. 예를 들면 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-93" id="tab-93-1" checked /><label for="tab-93-1">TypeScript</label>
<section>

```ts
import opentelemetry from '@opentelemetry/api';

const myMeter = opentelemetry.metrics.getMeter(
  'instrumentation-scope-name',
  'instrumentation-scope-version',
);

// 이제 'meter'로 측정 도구를 생성할 수 있다!
```

</section>
<input type="radio" name="tabs-93" id="tab-93-2" /><label for="tab-93-2">JavaScript</label>
<section>

```js
const opentelemetry = require('@opentelemetry/api');

const myMeter = opentelemetry.metrics.getMeter(
  'instrumentation-scope-name',
  'instrumentation-scope-version',
);

// 이제 'meter'로 측정 도구를 생성할 수 있다!
```

</section>
</div>

`instrumentation-scope-name`과 `instrumentation-scope-version` 값은 패키지, 모듈, 클래스 이름처럼 [계측 범위(instrumentation scope)](/docs/concepts/instrumentation-scope/)를 고유하게 식별해야 한다. 이름은 필수이며, 버전은 선택 사항이지만 지정하기를 권장한다.

일반적으로 미터 인스턴스를 앱의 다른 부분에 export하기보다 필요할 때 앱에서 `getMeter`를 호출하기를 권장한다. 이렇게 하면 다른 필수 의존성이 얽혔을 때 생기는 까다로운 애플리케이션 로드 문제를 피하는 데 도움이 된다.

[예제 앱](#example-app)에서는 알맞은 계측 범위로 미터를 가져올 수 있는 곳이 두 군데이다.

첫째, _애플리케이션 파일_ `app.ts`(또는 `app.js`)이다.

<div class="otel-tabs">
<input type="radio" name="tabs-94" id="tab-94-1" checked /><label for="tab-94-1">TypeScript</label>
<section>

```ts
/*app.ts*/
import { metrics, trace } from '@opentelemetry/api';
import express, { type Express } from 'express';
import { rollTheDice } from './dice';

const tracer = trace.getTracer('dice-server', '0.1.0');
const meter = metrics.getMeter('dice-server', '0.1.0');

const PORT: number = parseInt(process.env.PORT || '8080');
const app: Express = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
<input type="radio" name="tabs-94" id="tab-94-2" /><label for="tab-94-2">JavaScript</label>
<section>

```js
/*app.js*/
const { trace, metrics } = require('@opentelemetry/api');
const express = require('express');
const { rollTheDice } = require('./dice.js');

const tracer = trace.getTracer('dice-server', '0.1.0');
const meter = metrics.getMeter('dice-server', '0.1.0');

const PORT = parseInt(process.env.PORT || '8080');
const app = express();

app.get('/rolldice', (req, res) => {
  const rolls = req.query.rolls ? parseInt(req.query.rolls.toString()) : NaN;
  if (isNaN(rolls)) {
    res
      .status(400)
      .send("Request parameter 'rolls' is missing or not a number.");
    return;
  }
  res.send(JSON.stringify(rollTheDice(rolls, 1, 6)));
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
</div>

둘째, _라이브러리 파일_ `dice.ts`(또는 `dice.js`)이다.

<div class="otel-tabs">
<input type="radio" name="tabs-95" id="tab-95-1" checked /><label for="tab-95-1">TypeScript</label>
<section>

```ts
/*dice.ts*/
import { trace, metrics } from '@opentelemetry/api';

const tracer = trace.getTracer('dice-lib');
const meter = metrics.getMeter('dice-lib');

function rollOnce(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

export function rollTheDice(rolls: number, min: number, max: number) {
  const result: number[] = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}
```

</section>
<input type="radio" name="tabs-95" id="tab-95-2" /><label for="tab-95-2">JavaScript</label>
<section>

```js
/*dice.js*/
const { trace, metrics } = require('@opentelemetry/api');

const tracer = trace.getTracer('dice-lib');
const meter = metrics.getMeter('dice-lib');

function rollOnce(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

function rollTheDice(rolls, min, max) {
  const result = [];
  for (let i = 0; i < rolls; i++) {
    result.push(rollOnce(min, max));
  }
  return result;
}

module.exports = { rollTheDice };
```

</section>
</div>

[미터](/docs/concepts/signals/metrics/#meter)를 초기화했으니 이제 [메트릭 측정 도구(instrument)](/docs/concepts/signals/metrics/#metric-instruments)를 생성할 수 있다.

### 카운터 사용

카운터는 음이 아니며 증가하는 값을 측정하는 데 사용할 수 있다.

[예제 앱](#example-app)에서는 카운터로 주사위를 굴린 횟수를 셀 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-96" id="tab-96-1" checked /><label for="tab-96-1">TypeScript</label>
<section>

```ts
/*dice.ts*/
const counter = meter.createCounter('dice-lib.rolls.counter');

function rollOnce(min: number, max: number) {
  counter.add(1);
  return Math.floor(Math.random() * (max - min + 1) + min);
}
```

</section>
<input type="radio" name="tabs-96" id="tab-96-2" /><label for="tab-96-2">JavaScript</label>
<section>

```js
/*dice.js*/
const counter = meter.createCounter('dice-lib.rolls.counter');

function rollOnce(min, max) {
  counter.add(1);
  return Math.floor(Math.random() * (max - min + 1) + min);
}
```

</section>
</div>

### UpDown 카운터 사용하기

UpDown 카운터는 증가와 감소가 가능하므로 오르내리는 누적값을 관측할 수 있다.

```js
const counter = myMeter.createUpDownCounter('events.counter');

//...

counter.add(1);

//...

counter.add(-1);
```

### 히스토그램 사용하기

히스토그램은 시간에 따른 값의 분포를 측정하는 데 사용한다.

예를 들어 Express의 API 라우트 응답 시간 분포는 다음과 같이 보고한다.

<div class="otel-tabs">
<input type="radio" name="tabs-97" id="tab-97-1" checked /><label for="tab-97-1">TypeScript</label>
<section>

```ts
import express from 'express';

const app = express();

app.get('/', (_req, _res) => {
  const histogram = myMeter.createHistogram('task.duration');
  const startTime = new Date().getTime();

  // API 호출에서 작업을 수행한다

  const endTime = new Date().getTime();
  const executionTime = endTime - startTime;

  // 작업 처리 시간을 기록한다
  histogram.record(executionTime);
});
```

</section>
<input type="radio" name="tabs-97" id="tab-97-2" /><label for="tab-97-2">JavaScript</label>
<section>

```js
const express = require('express');

const app = express();

app.get('/', (_req, _res) => {
  const histogram = myMeter.createHistogram('task.duration');
  const startTime = new Date().getTime();

  // API 호출에서 작업을 수행한다

  const endTime = new Date().getTime();
  const executionTime = endTime - startTime;

  // 작업 처리 시간을 기록한다
  histogram.record(executionTime);
});
```

</section>
</div>

### 관찰 가능(비동기) 카운터 사용하기

관찰 가능 카운터는 합산할 수 있고 음이 아니며 단조 증가하는 값을 측정하는 데 사용할 수 있다.

```js
const events = [];

const addEvent = (name) => {
  events.push(name);
};

const counter = myMeter.createObservableCounter('events.counter');

counter.addCallback((result) => {
  result.observe(events.length);
});

//... calls to addEvent
```

### 관찰 가능(비동기) UpDown 카운터 사용하기

관찰 가능 UpDown 카운터는 증가와 감소가 가능하므로, 합산할 수 있고 음이 아니며 단조 증가하지 않는 누적값을 측정할 수 있다.

```js
const events = [];

const addEvent = (name) => {
  events.push(name);
};

const removeEvent = () => {
  events.pop();
};

const counter = myMeter.createObservableUpDownCounter('events.counter');

counter.addCallback((result) => {
  result.observe(events.length);
});

//... calls to addEvent and removeEvent
```

### 관찰 가능(비동기) 게이지 사용하기

관찰 가능 게이지는 합산할 수 없는 값을 측정할 때 사용해야 한다.

```js
let temperature = 32;

const gauge = myMeter.createObservableGauge('temperature.gauge');

gauge.addCallback((result) => {
  result.observe(temperature);
});

//... temperature variable is modified by a sensor
```

### 측정 도구 설명하기

카운터, 히스토그램 같은 측정 도구를 생성할 때 설명을 붙일 수 있다.

```js
const httpServerResponseDuration = myMeter.createHistogram(
  'http.server.duration',
  {
    description: 'A distribution of the HTTP server response times',
    unit: 'milliseconds',
    valueType: ValueType.INT,
  },
);
```

JavaScript에서 각 구성 항목의 의미는 다음과 같다.

- `description` - 사람이 읽을 수 있는 측정 도구 설명
- `unit` - 값이 나타내는 측정 단위의 설명. 예를 들어 처리 시간을 측정하면 `milliseconds`, 바이트 수를 세면 `bytes`를 사용한다.
- `valueType` - 측정에 사용하는 숫자 값의 종류.

생성하는 각 측정 도구에는 설명을 붙이기를 권장한다.

### 속성 추가하기

메트릭을 생성할 때 속성을 추가할 수 있다.

```js
const counter = myMeter.createCounter('my.counter');

counter.add(1, { 'some.optional.attribute': 'some value' });
```

### 메트릭 뷰 구성

메트릭 뷰(View)를 사용하면 개발자가 Metrics SDK가 노출하는 메트릭을 사용자 정의할 수 있다.

#### 셀렉터

뷰를 생성하려면 먼저 대상 측정 도구를 선택해야 한다. 메트릭에 유효한 셀렉터는 다음과 같다.

- `instrumentType`
- `instrumentName`
- `meterName`
- `meterVersion`
- `meterSchemaUrl`

`instrumentName`(string 타입)으로 선택할 때는 와일드카드를 지원한다. `*`로 모든 측정 도구를 선택하거나, `http*`로 이름이 `http`로 시작하는 모든 측정 도구를 선택할 수 있다.

#### 예시

모든 메트릭 타입에서 속성을 필터링한다.

```js
const limitAttributesView = {
  // 'environment' 속성만 내보낸다
  attributeKeys: ['environment'],
  // 모든 측정 도구에 뷰를 적용한다
  instrumentName: '*',
};
```

미터 이름이 `pubsub`인 모든 측정 도구를 버린다.

```js
const dropView = {
  aggregation: { type: AggregationType.DROP },
  meterName: 'pubsub',
};
```

`http.server.duration`이라는 히스토그램에 명시적 버킷 크기를 정의한다.

```js
const histogramView = {
  aggregation: {
    type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
    options: { boundaries: [0, 1, 5, 10, 15, 20, 25, 30] },
  },
  instrumentName: 'http.server.duration',
  instrumentType: InstrumentType.HISTOGRAM,
};
```

#### 미터 프로바이더에 연결

뷰를 구성한 뒤에는 해당 미터 프로바이더에 연결한다.

```js
const meterProvider = new MeterProvider({
  views: [limitAttributesView, dropView, histogramView],
});
```

<a id="logs"></a>

## 로그

로그 API와 SDK는 현재 개발 중이다.

## 다음 단계

[텔레메트리 데이터를 하나 이상의 텔레메트리 백엔드로 내보내도록](/docs/languages/js/exporters/) 알맞은 익스포터도 구성하는 것이 좋다.
