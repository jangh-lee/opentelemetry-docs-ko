---
title: 전파
description: JS SDK의 컨텍스트 전파
---

컨텍스트 전파를 사용하면 [시그널](/docs/concepts/signals/)이 어디에서 생성되었는지와 관계없이 서로 연관 지을 수 있다. 컨텍스트 전파는 트레이싱에만 국한되지 않지만, 이를 통해 [트레이스](/docs/concepts/signals/traces/)는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반에 걸쳐 시스템의 인과 정보를 구축할 수 있다.

대부분의 유스케이스에서는 OpenTelemetry를 네이티브로 지원하는 라이브러리나 [계측 라이브러리](/docs/languages/js/libraries/)가 서비스 간 트레이스 컨텍스트를 자동으로 전파한다. 컨텍스트를 수동으로 전파해야 하는 경우는 드물다.

자세한 내용은 [컨텍스트 전파](/docs/concepts/context-propagation/)를 참고한다.

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다. 애플리케이션이 ESM으로 실행되면 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)에 명시된 대로 로더 훅(hook)을 추가한다.
:::

## 자동 컨텍스트 전파

[`@opentelemetry/instrumentation-http`](https://www.npmjs.com/package/@opentelemetry/instrumentation-http)나 [`@opentelemetry/instrumentation-express`](https://www.npmjs.com/package/@opentelemetry/instrumentation-express) 같은 [계측 라이브러리](/docs/languages/js/libraries/)가 서비스 간 컨텍스트를 전파한다.

[시작하기 가이드](/docs/languages/js/getting-started/nodejs/)를 따랐다면 `/rolldice` 엔드포인트를 조회하는 클라이언트 애플리케이션을 만들 수 있다.

:::note
이 예제를 다른 언어의 시작하기 가이드 샘플 애플리케이션과 조합할 수도 있다. 서로 다른 언어로 작성한 애플리케이션 사이에서도 상관관계는 차이 없이 동작한다.
:::

먼저 `dice-client`라는 새 폴더를 만들고 필요한 의존성을 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-103" id="tab-103-1" checked /><label for="tab-103-1">TypeScript</label>
<section>

```sh
npm init -y
npm install undici \
  @opentelemetry/instrumentation-undici \
  @opentelemetry/sdk-node
npm install -D tsx  # a tool to run TypeScript (.ts) files directly with node
```

</section>
<input type="radio" name="tabs-103" id="tab-103-2" /><label for="tab-103-2">JavaScript</label>
<section>

```sh
npm init -y
npm install undici \
  @opentelemetry/instrumentation-undici \
  @opentelemetry/sdk-node
```

</section>
</div>

다음으로 다음 내용의 `client.ts`(또는 `client.js`) 파일을 새로 생성한다.

<div class="otel-tabs">
<input type="radio" name="tabs-104" id="tab-104-1" checked /><label for="tab-104-1">TypeScript</label>
<section>

```ts
/* client.ts */
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  SimpleSpanProcessor,
  ConsoleSpanExporter,
} from '@opentelemetry/sdk-trace';
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici';

const sdk = new NodeSDK({
  spanProcessors: [
    new SimpleSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ],
  instrumentations: [new UndiciInstrumentation()],
});
sdk.start();

import { request } from 'undici';

request('http://localhost:8080/rolldice').then((response) => {
  response.body.json().then((json: any) => console.log(json));
});
```

</section>
<input type="radio" name="tabs-104" id="tab-104-2" /><label for="tab-104-2">JavaScript</label>
<section>

```js
/* instrumentation.mjs */
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  SimpleSpanProcessor,
  ConsoleSpanExporter,
} from '@opentelemetry/sdk-trace';
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici';

const sdk = new NodeSDK({
  spanProcessors: [
    new SimpleSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ],
  instrumentations: [new UndiciInstrumentation()],
});
sdk.start();

const { request } = require('undici');

request('http://localhost:8080/rolldice').then((response) => {
  response.body.json().then((json) => console.log(json));
});
```

</section>
</div>

[시작하기](/docs/languages/js/getting-started/nodejs/)의 계측한 `app.ts`(또는 `app.js`)가 셸 하나에서 실행 중인지 확인한다.

<div class="otel-tabs">
<input type="radio" name="tabs-105" id="tab-105-1" checked /><label for="tab-105-1">TypeScript</label>
<section>

```console
$ npx tsx --import ./instrumentation.ts app.ts
Listening for requests on http://localhost:8080
```

</section>
<input type="radio" name="tabs-105" id="tab-105-2" /><label for="tab-105-2">JavaScript</label>
<section>

```console
$ node --import ./instrumentation.mjs app.js
Listening for requests on http://localhost:8080
```

</section>
</div>

두 번째 셸을 열고 `client.ts`(또는 `client.js`)를 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-106" id="tab-106-1" checked /><label for="tab-106-1">TypeScript</label>
<section>

```shell
npx tsx client.ts
```

</section>
<input type="radio" name="tabs-106" id="tab-106-2" /><label for="tab-106-2">JavaScript</label>
<section>

```shell
node client.js
```

</section>
</div>

두 셸 모두 스팬 정보를 콘솔에 출력해야 한다. 클라이언트 출력은 다음과 비슷하다.

```javascript {7,11}
{
  resource: {
    attributes: {
      // ...
    }
  },
  traceId: 'cccd19c3a2d10e589f01bfe2dc896dc2',
  parentSpanContext: undefined,
  traceState: undefined,
  name: 'GET',
  id: '6f64ce484217a7bf',
  kind: 2,
  timestamp: 1718875320295000,
  duration: 19836.833,
  attributes: {
    'url.full': 'http://localhost:8080/rolldice',
    // ...
  },
  status: { code: 0 },
  events: [],
  links: []
}
```

traceId(`cccd19c3a2d10e589f01bfe2dc896dc2`)와 ID(`6f64ce484217a7bf`)를 눈여겨본다. 두 값 모두 클라이언트 출력에서도 볼 수 있다.

```javascript {6,9}
{
  resource: {
    attributes: {
      // ...
    }
  },
  traceId: 'cccd19c3a2d10e589f01bfe2dc896dc2',
  parentSpanContext: {
    traceId: 'cccd19c3a2d10e589f01bfe2dc896dc2',
    spanId: '6f64ce484217a7bf',
    traceFlags: 1,
    isRemote: true
  },
  traceState: undefined,
  name: 'GET /rolldice',
  id: '027c5c8b916d29da',
  kind: 1,
  timestamp: 1718875320310000,
  duration: 3894.792,
  attributes: {
    'http.url': 'http://localhost:8080/rolldice',
    // ...
  },
  status: { code: 0 },
  events: [],
  links: []
}
```

클라이언트와 서버 애플리케이션이 연결된 스팬을 정상적으로 보고한다. 이제 둘 다 백엔드로 보내면 시각화 화면에 이 의존 관계가 표시된다.

<a id="manual-context-propagation"></a>

## 수동 컨텍스트 전파

앞 절에서 설명한 것처럼 컨텍스트를 자동으로 전파할 수 없는 경우도 있다. 서비스끼리 통신하는 데 사용하는 라이브러리에 맞는 계측 라이브러리가 없을 수 있다. 또는 그런 라이브러리가 있더라도 충족할 수 없는 요구 사항이 있을 수 있다.

컨텍스트를 수동으로 전파해야 할 때는 [context API](/docs/languages/js/context/)를 사용한다.

### 일반 예제

다음 일반 예제는 트레이스 컨텍스트를 수동으로 전파하는 방법을 보여준다.

먼저 보내는 서비스에서 현재 `context`를 주입해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-107" id="tab-107-1" checked /><label for="tab-107-1">TypeScript</label>
<section>

```typescript
// Sending service
import { context, propagation, trace } from '@opentelemetry/api';

// 트레이스 정보를 담을 출력 객체의 인터페이스를 정의한다.
interface Carrier {
  traceparent?: string;
  tracestate?: string;
}

// 그 인터페이스를 따르는 출력 객체를 생성한다.
const output: Carrier = {};

// 컨텍스트의 traceparent와 tracestate를 직렬화해
// 출력 객체에 담는다.
//
// 이 예제는 활성 트레이스 컨텍스트를 사용하지만,
// 시나리오에 알맞은 컨텍스트를 사용하면 된다.
propagation.inject(context.active(), output);

// 출력 객체에서 traceparent와 tracestate 값을 추출한다.
const { traceparent, tracestate } = output;

// 그런 다음 traceparent와 tracestate 데이터를
// 서비스 간 전파에 사용하는 메커니즘에
// 전달하면 된다.
```

</section>
<input type="radio" name="tabs-107" id="tab-107-2" /><label for="tab-107-2">JavaScript</label>
<section>

```js
// Sending service
const { context, propagation } = require('@opentelemetry/api');
const output = {};

// 컨텍스트의 traceparent와 tracestate를 직렬화해
// 출력 객체에 담는다.
//
// 이 예제는 활성 트레이스 컨텍스트를 사용하지만,
// 시나리오에 알맞은 컨텍스트를 사용하면 된다.
propagation.inject(context.active(), output);

const { traceparent, tracestate } = output;
// 그런 다음 traceparent와 tracestate 데이터를
// 서비스 간 전파에 사용하는 메커니즘에
// 전달하면 된다.
```

</section>
</div>

받는 서비스에서는 (예를 들어 파싱한 HTTP 헤더에서) `context`를 추출한 뒤 현재 트레이스 컨텍스트로 설정해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-108" id="tab-108-1" checked /><label for="tab-108-1">TypeScript</label>
<section>

```typescript
// Receiving service
import {
  type Context,
  propagation,
  trace,
  Span,
  context,
} from '@opentelemetry/api';

// 'traceparent'와 'tracestate'를 포함하는 입력 객체의 인터페이스를 정의한다.
interface Carrier {
  traceparent?: string;
  tracestate?: string;
}

// "input"은 'traceparent'와 'tracestate' 키를 가진 객체라고 가정한다.
const input: Carrier = {};

// 'traceparent'와 'tracestate' 데이터를 컨텍스트 객체로 추출한다.
//
// 그런 다음 이 컨텍스트를 트레이스의 활성 컨텍스트로
// 취급할 수 있다.
let activeContext: Context = propagation.extract(context.active(), input);

let tracer = trace.getTracer('app-name');

let span: Span = tracer.startSpan(
  spanName,
  {
    attributes: {},
  },
  activeContext,
);

// 생성한 스팬을 역직렬화한 컨텍스트의 활성 스팬으로 설정한다.
trace.setSpan(activeContext, span);
```

</section>
<input type="radio" name="tabs-108" id="tab-108-2" /><label for="tab-108-2">JavaScript</label>
<section>

```js
// Receiving service
import { context, propagation, trace } from '@opentelemetry/api';

// "input"은 'traceparent'와 'tracestate' 키를 가진 객체라고 가정한다
const input = {};

// 'traceparent'와 'tracestate' 데이터를 컨텍스트 객체로 추출한다.
//
// 그런 다음 이 컨텍스트를 트레이스의 활성 컨텍스트로
// 취급할 수 있다.
let activeContext = propagation.extract(context.active(), input);

let tracer = trace.getTracer('app-name');

let span = tracer.startSpan(
  spanName,
  {
    attributes: {},
  },
  activeContext,
);

// 생성한 스팬을 역직렬화한 컨텍스트의 활성 스팬으로 설정한다.
trace.setSpan(activeContext, span);
```

</section>
</div>

이렇게 역직렬화한 활성 컨텍스트가 있으면, 다른 서비스의 트레이스에 속하는 스팬을 생성할 수 있다.

[Context](/docs/languages/js/context/) API로 역직렬화한 컨텍스트를 다른 방식으로 수정하거나 설정할 수도 있다.

### 사용자 정의 프로토콜 예제

컨텍스트를 수동으로 전파해야 하는 흔한 유스케이스는 서비스 간 통신에 사용자 정의 프로토콜을 쓰는 경우이다. 다음 예제는 기본적인 텍스트 기반 TCP 프로토콜로 직렬화한 객체를 한 서비스에서 다른 서비스로 보낸다.

먼저 `propagation-example`이라는 새 폴더를 만들고 다음과 같이 의존성을 넣어 초기화한다.

```shell
npm init -y
npm install @opentelemetry/api @opentelemetry/sdk-node
```

다음으로 다음 내용의 `client.js`와 `server.js` 파일을 생성한다.

```javascript
// client.js
const net = require('net');
const { context, propagation, trace } = require('@opentelemetry/api');

let tracer = trace.getTracer('client');

// 서버에 접속한다
const client = net.createConnection({ port: 8124 }, () => {
  // 직렬화한 객체를 서버로 보낸다
  let span = tracer.startActiveSpan('send', { kind: 1 }, (span) => {
    const output = {};
    propagation.inject(context.active(), output);
    const { traceparent, tracestate } = output;

    const objToSend = { key: 'value' };

    if (traceparent) {
      objToSend._meta = { traceparent, tracestate };
    }

    client.write(JSON.stringify(objToSend), () => {
      client.end();
      span.end();
    });
  });
});
```

```javascript
// server.js
const net = require('net');
const { context, propagation, trace } = require('@opentelemetry/api');

let tracer = trace.getTracer('server');

const server = net.createServer((socket) => {
  socket.on('data', (data) => {
    const message = data.toString();
    // 클라이언트에서 받은 JSON 객체를 파싱한다
    try {
      const json = JSON.parse(message);
      let activeContext = context.active();
      if (json._meta) {
        activeContext = propagation.extract(context.active(), json._meta);
        delete json._meta;
      }
      span = tracer.startSpan('receive', { kind: 1 }, activeContext);
      trace.setSpan(activeContext, span);
      console.log('Parsed JSON:', json);
    } catch (e) {
      console.error('Error parsing JSON:', e.message);
    } finally {
      span.end();
    }
  });
});

// 8124 포트에서 수신 대기한다
server.listen(8124, () => {
  console.log('Server listening on port 8124');
});
```

첫 번째 셸을 열고 서버를 실행한다.

```console
$ node server.js
Server listening on port 8124
```

그런 다음 두 번째 셸에서 클라이언트를 실행한다.

```shell
node client.js
```

클라이언트는 바로 종료되고 서버는 다음을 출력해야 한다.

```text
Parsed JSON: { key: 'value' }
```

지금까지의 예제는 OpenTelemetry API에만 의존하므로 API 호출은 모두 [no-op 명령](https://en.wikipedia.org/wiki/NOP_(code))이며, 클라이언트와 서버는 OpenTelemetry를 사용하지 않는 것처럼 동작한다.

:::note[중요]
서버와 클라이언트 코드가 라이브러리라면 이 점이 특히 중요하다. 라이브러리는 OpenTelemetry API만 사용해야 하기 때문이다. 이유는 [라이브러리에 계측을 추가하는 방법에 관한 개념 페이지](/docs/concepts/instrumentation/libraries/)를 읽어 본다.
:::

OpenTelemetry를 활성화해 컨텍스트 전파가 동작하는 것을 확인하려면, 다음 내용의 `instrumentation.js` 파일을 추가로 생성한다.

```javascript
// instrumentation.mjs
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ConsoleSpanExporter,
  SimpleSpanProcessor,
} from '@opentelemetry/sdk-trace';

const sdk = new NodeSDK({
  spanProcessors: [
    new SimpleSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ],
});

sdk.start();
```

이 파일을 사용해 서버와 클라이언트를 모두 계측을 활성화한 상태로 실행한다.

```console
$ node --import ./instrumentation.mjs server.js
Server listening on port 8124
```

그리고

```shell
node --import ./instrumentation.mjs client.js
```

클라이언트가 서버에 데이터를 보내고 종료하면 두 셸의 콘솔 출력에서 스팬을 볼 수 있어야 한다.

클라이언트의 출력은 다음과 같다.

```javascript {7,11}
{
  resource: {
    attributes: {
      // ...
    }
  },
  traceId: '4b5367d540726a70afdbaf49240e6597',
  parentId: undefined,
  traceState: undefined,
  name: 'send',
  id: '92f125fa335505ec',
  kind: 1,
  timestamp: 1718879823424000,
  duration: 1054.583,
  // ...
}
```

서버의 출력은 다음과 같다.

```javascript {7,8}
{
  resource: {
    attributes: {
      // ...
    }
  },
  traceId: '4b5367d540726a70afdbaf49240e6597',
  parentId: '92f125fa335505ec',
  traceState: undefined,
  name: 'receive',
  id: '53da0c5f03cb36e5',
  kind: 1,
  timestamp: 1718879823426000,
  duration: 959.541,
  // ...
}
```

[수동 예제](#manual-context-propagation)와 마찬가지로 스팬은 `traceId`와 `id`/`parentId`로 연결된다.

## 다음 단계

전파에 관한 자세한 내용은 [Propagators API 명세](/docs/specs/otel/context/api-propagators/)를 참고한다.
