---
title: Node.js
description: 5분 안에 앱의 텔레메트리를 얻는다!
---

이 페이지에서는 Node.js에서 OpenTelemetry를 시작하는 방법을 설명한다.

[트레이스](/docs/concepts/signals/traces/)와 [메트릭](/docs/concepts/signals/metrics/)을 모두 계측하고 콘솔에 기록하는 방법을 배운다.

:::note
Node.js용 OpenTelemetry 로깅 라이브러리는 아직 개발 중이어서 아래에 예제를 싣지 않았다. 상태에 관한 자세한 내용은 [상태와 릴리스](/docs/languages/js/#status-and-releases)를 참고한다.
:::

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Node.js](https://nodejs.org/en/download/)
- TypeScript를 사용한다면 [TypeScript](https://www.typescriptlang.org/download).

## 예제 애플리케이션

다음 예제는 기본 [Express](https://expressjs.com/) 애플리케이션을 사용한다. Express를 사용하지 않아도 괜찮다. OpenTelemetry JavaScript는 Koa, Nest.JS 같은 다른 웹 프레임워크에서도 사용할 수 있다. 지원하는 프레임워크용 라이브러리 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=js)를 참고한다.

더 자세한 예제는 [examples](https://github.com/open-telemetry/opentelemetry-js/tree/main/examples)를 참고한다.

### 의존성

먼저 새 디렉터리에 빈 `package.json`을 만든다.

```shell
npm init -y
```

다음으로 Express 의존성을 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-66" id="tab-66-1" checked /><label for="tab-66-1">TypeScript</label>
<section>

```sh
npm install express @types/express
npm install -D tsx  # a tool to run TypeScript (.ts) files directly with node
```

</section>
<input type="radio" name="tabs-66" id="tab-66-2" /><label for="tab-66-2">JavaScript</label>
<section>

```sh
npm install express
```

</section>
</div>

### HTTP 서버 만들고 실행하기

`app.ts`(TypeScript를 사용하지 않으면 `app.js`) 파일을 생성하고 다음 코드를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-67" id="tab-67-1" checked /><label for="tab-67-1">TypeScript</label>
<section>

```ts
/*app.ts*/
import express, { Express } from 'express';

const PORT: number = parseInt(process.env.PORT || '8080');
const app: Express = express();

function getRandomNumber(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

app.get('/rolldice', (req, res) => {
  res.send(getRandomNumber(1, 6).toString());
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
<input type="radio" name="tabs-67" id="tab-67-2" /><label for="tab-67-2">JavaScript</label>
<section>

```js
/*app.js*/
const express = require('express');

const PORT = parseInt(process.env.PORT || '8080');
const app = express();

function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

app.get('/rolldice', (req, res) => {
  res.send(getRandomNumber(1, 6).toString());
});

app.listen(PORT, () => {
  console.log(`Listening for requests on http://localhost:${PORT}`);
});
```

</section>
</div>

다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서 <http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

<div class="otel-tabs">
<input type="radio" name="tabs-68" id="tab-68-1" checked /><label for="tab-68-1">TypeScript</label>
<section>

```console
$ npx tsx app.ts
Listening for requests on http://localhost:8080
```

</section>
<input type="radio" name="tabs-68" id="tab-68-2" /><label for="tab-68-2">JavaScript</label>
<section>

```console
$ node app.js
Listening for requests on http://localhost:8080
```

</section>
</div>

## 계측

다음은 OpenTelemetry로 계측한 애플리케이션을 설치하고 초기화해 실행하는 방법이다.

### 추가 의존성

먼저 Node SDK와 자동 계측 패키지를 설치한다.

Node SDK를 사용하면 대부분의 유스케이스에 알맞은 여러 구성 기본값으로 OpenTelemetry를 초기화할 수 있다.

`auto-instrumentations-node` 패키지는 라이브러리에서 호출되는 코드에 해당하는 스팬을 자동으로 생성하는 계측 라이브러리를 설치한다. 여기서는 Express 계측을 제공해 예제 앱이 들어오는 요청마다 스팬을 자동으로 생성하게 한다.

```shell
npm install @opentelemetry/sdk-node \
  @opentelemetry/api \
  @opentelemetry/auto-instrumentations-node \
  @opentelemetry/sdk-metrics \
  @opentelemetry/sdk-trace
```

모든 자동 계측 모듈은 [레지스트리](/ecosystem/registry/?language=js&component=instrumentation)에서 찾을 수 있다.

### 설정

계측 설정과 구성은 애플리케이션 코드보다 _먼저_ 실행해야 한다. 이 작업에 흔히 쓰는 도구가 [--import](https://nodejs.org/api/cli.html#--importmodule) 플래그이다.

계측 설정 코드를 담을 `instrumentation.ts`(TypeScript를 사용하지 않으면 `instrumentation.mjs`) 파일을 생성한다.

:::note
`--import instrumentation.ts`(TypeScript)를 사용하는 다음 예제에는 Node.js v.20 이상이 필요하다. Node.js v.18을 사용한다면 JavaScript 예제를 사용한다.
:::

<div class="otel-tabs">
<input type="radio" name="tabs-69" id="tab-69-1" checked /><label for="tab-69-1">TypeScript</label>
<section>

```ts
/*instrumentation.ts*/
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import {
  PeriodicExportingMetricReader,
  ConsoleMetricExporter,
} from '@opentelemetry/sdk-metrics';

const sdk = new NodeSDK({
  traceExporter: new ConsoleSpanExporter(),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
```

</section>
<input type="radio" name="tabs-69" id="tab-69-2" /><label for="tab-69-2">JavaScript</label>
<section>

```js
/*instrumentation.mjs*/
import { NodeSDK } from '@opentelemetry/sdk-node';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import {
  PeriodicExportingMetricReader,
  ConsoleMetricExporter,
} from '@opentelemetry/sdk-metrics';

const sdk = new NodeSDK({
  traceExporter: new ConsoleSpanExporter(),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new ConsoleMetricExporter(),
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();
```

</section>
</div>

## 계측한 앱 실행

이제 평소처럼 애플리케이션을 실행하되, `--import` 플래그를 사용해 애플리케이션 코드보다 먼저 계측을 로드할 수 있다. `NODE_OPTIONS` 환경 변수에 `--require @opentelemetry/auto-instrumentations-node/register`처럼 충돌하는 다른 `--import`나 `--require` 플래그가 없는지 확인한다.

<div class="otel-tabs">
<input type="radio" name="tabs-70" id="tab-70-1" checked /><label for="tab-70-1">TypeScript</label>
<section>

```console
$ npx tsx --import ./instrumentation.ts app.ts
Listening for requests on http://localhost:8080
```

</section>
<input type="radio" name="tabs-70" id="tab-70-2" /><label for="tab-70-2">JavaScript</label>
<section>

```console
$ node --import ./instrumentation.mjs app.js
Listening for requests on http://localhost:8080
```

</section>
</div>

(참고: 애플리케이션을 JavaScript의 ECMAScript Modules(ESM)로 작성했거나 TypeScript에서 ESM으로 컴파일했다면, 계측을 제대로 지원하려면 로더 훅(hook)이 필요하다. `node --experimental-loader=@opentelemetry/instrumentation/hook.mjs --require ./instrumentation.js app.js`를 사용한다. OpenTelemetry의 ESM 지원에 관한 자세한 내용은 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)를 참고한다.)

웹 브라우저에서 <http://localhost:8080/rolldice>를 열고 페이지를 몇 번 새로 고친다. 잠시 뒤 `ConsoleSpanExporter`가 콘솔에 출력한 스팬을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```js
{
  resource: {
    attributes: {
      'host.arch': 'arm64',
      'host.id': '8FEBBC33-D6DA-57FC-8EF0-1A9C14B919F8',
      'process.pid': 12460,
      // ... 일부 리소스 속성 생략 ...
      'process.runtime.version': '22.17.1',
      'process.runtime.name': 'nodejs',
      'process.runtime.description': 'Node.js',
      'telemetry.sdk.language': 'nodejs',
      'telemetry.sdk.name': 'opentelemetry',
      'telemetry.sdk.version': '2.0.1'
    }
  },
  instrumentationScope: {
    name: '@opentelemetry/instrumentation-express',
    version: '0.52.0',
    schemaUrl: undefined
  },
  traceId: '61e8960c349ca2a3a51289e050fd3b82',
  parentSpanContext: {
    traceId: '61e8960c349ca2a3a51289e050fd3b82',
    spanId: '631b666604f933bc',
    traceFlags: 1,
    traceState: undefined
  },
  traceState: undefined,
  name: 'request handler - /rolldice',
  id: 'd8fcc05ac4f60c99',
  kind: 0,
  timestamp: 1755719307779000,
  duration: 2801.5,
  attributes: {
    'http.route': '/rolldice',
    'express.name': '/rolldice',
    'express.type': 'request_handler'
  },
  status: { code: 0 },
  events: [],
  links: []
}
{
  resource: {
    attributes: {
      'host.arch': 'arm64',
      'host.id': '8FEBBC33-D6DA-57FC-8EF0-1A9C14B919F8',
      'process.pid': 12460,
      // ... 일부 리소스 속성 생략 ...
      'process.runtime.version': '22.17.1',
      'process.runtime.name': 'nodejs',
      'process.runtime.description': 'Node.js',
      'telemetry.sdk.language': 'nodejs',
      'telemetry.sdk.name': 'opentelemetry',
      'telemetry.sdk.version': '2.0.1'
    }
  },
  instrumentationScope: {
    name: '@opentelemetry/instrumentation-http',
    version: '0.203.0',
    schemaUrl: undefined
  },
  traceId: '61e8960c349ca2a3a51289e050fd3b82',
  parentSpanContext: undefined,
  traceState: undefined,
  name: 'GET /rolldice',
  id: '631b666604f933bc',
  kind: 1,
  timestamp: 1755719307777000,
  duration: 4705.75,
  attributes: {
    'http.url': 'http://localhost:8080/rolldice',
    'http.host': 'localhost:8080',
    'net.host.name': 'localhost',
    'http.method': 'GET',
    'http.scheme': 'http',
    'http.target': '/rolldice',
    'http.user_agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:141.0) Gecko/20100101 Firefox/141.0',
    'http.flavor': '1.1',
    'net.transport': 'ip_tcp',
    'net.host.ip': '::ffff:127.0.0.1',
    'net.host.port': 8080,
    'net.peer.ip': '::ffff:127.0.0.1',
    'net.peer.port': 63067,
    'http.status_code': 200,
    'http.status_text': 'OK',
    'http.route': '/rolldice'
  },
  status: { code: 0 },
  events: [],
  links: []
}
```

</details>

생성된 스팬은 `/rolldice` 라우트로 들어온 요청의 수명을 추적한다.

엔드포인트에 요청을 몇 번 더 보낸다. 잠시 뒤 콘솔 출력에서 다음과 같은 메트릭을 볼 수 있다.

<details>
<summary>예시 출력 보기</summary>

```yaml
{
  descriptor: {
    name: 'http.server.duration',
    type: 'HISTOGRAM',
    description: 'Measures the duration of inbound HTTP requests.',
    unit: 'ms',
    valueType: 1,
    advice: {}
  },
  dataPointType: 0,
  dataPoints: [
    {
      attributes: {
        'http.scheme': 'http',
        'http.method': 'GET',
        'net.host.name': 'localhost',
        'http.flavor': '1.1',
        'http.status_code': 200,
        'net.host.port': 8080,
        'http.route': '/rolldice'
      },
      startTime: [ 1755719307, 782000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: {
        min: 1.439792,
        max: 5.775,
        sum: 15.370167,
        buckets: {
          boundaries: [
               0,    5,    10,   25,
              50,   75,   100,  250,
             500,  750,  1000, 2500,
            5000, 7500, 10000
          ],
          counts: [
            0, 5, 1, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            0, 0, 0, 0
          ]
        },
        count: 6
      }
    },
    {
      attributes: {
        'http.scheme': 'http',
        'http.method': 'GET',
        'net.host.name': 'localhost',
        'http.flavor': '1.1',
        'http.status_code': 304,
        'net.host.port': 8080,
        'http.route': '/rolldice'
      },
      startTime: [ 1755719433, 609000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: {
        min: 1.39575,
        max: 1.39575,
        sum: 1.39575,
        buckets: {
          boundaries: [
               0,    5,    10,   25,
              50,   75,   100,  250,
             500,  750,  1000, 2500,
            5000, 7500, 10000
          ],
          counts: [
            0, 1, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            0, 0, 0, 0
          ]
        },
        count: 1
      }
    }
  ]
}
{
  descriptor: {
    name: 'nodejs.eventloop.utilization',
    type: 'OBSERVABLE_GAUGE',
    description: 'Event loop utilization',
    unit: '1',
    valueType: 1,
    advice: {}
  },
  dataPointType: 2,
  dataPoints: [
    {
      attributes: {},
      startTime: [ 1755719362, 939000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: 0.00843049454565211
    }
  ]
}
{
  descriptor: {
    name: 'v8js.gc.duration',
    type: 'HISTOGRAM',
    description: 'Garbage collection duration by kind, one of major, minor, incremental or weakcb.',
    unit: 's',
    valueType: 1,
    advice: { explicitBucketBoundaries: [ 0.01, 0.1, 1, 10 ] }
  },
  dataPointType: 0,
  dataPoints: [
    {
      attributes: { 'v8js.gc.type': 'minor' },
      startTime: [ 1755719303, 5000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: {
        min: 0.0005120840072631835,
        max: 0.0022552499771118163,
        sum: 0.006526499509811401,
        buckets: { boundaries: [ 0.01, 0.1, 1, 10 ], counts: [ 6, 0, 0, 0, 0 ] },
        count: 6
      }
    },
    {
      attributes: { 'v8js.gc.type': 'incremental' },
      startTime: [ 1755719310, 812000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: {
        min: 0.0003403329849243164,
        max: 0.0012867081165313721,
        sum: 0.0016270411014556885,
        buckets: { boundaries: [ 0.01, 0.1, 1, 10 ], counts: [ 2, 0, 0, 0, 0 ] },
        count: 2
      }
    },
    {
      attributes: { 'v8js.gc.type': 'major' },
      startTime: [ 1755719310, 830000000 ],
      endTime: [ 1755719482, 940000000 ],
      value: {
        min: 0.0025888750553131105,
        max: 0.005744750022888183,
        sum: 0.008333625078201293,
        buckets: { boundaries: [ 0.01, 0.1, 1, 10 ], counts: [ 2, 0, 0, 0, 0 ] },
        count: 2
      }
    }
  ]
}
```

</details>

## 다음 단계

자동으로 생성된 계측을 직접 작성한 코드베이스의 [수동 계측](/docs/languages/js/instrumentation/)으로 보강한다. 이렇게 하면 맞춤형 옵저버빌리티 데이터를 얻을 수 있다.

[텔레메트리 데이터를 하나 이상의 텔레메트리 백엔드로 내보내도록](/docs/languages/js/exporters/) 알맞은 익스포터도 구성하는 것이 좋다.

더 복잡한 예제를 살펴보려면 JavaScript 기반 [Payment Service](/docs/demo/services/payment/)와 TypeScript 기반 [Frontend Service](/docs/demo/services/frontend/)가 포함된 [OpenTelemetry Demo](/docs/demo/)를 참고한다.

## 문제 해결

문제가 생겼는가? 진단 로깅을 활성화하면 OpenTelemetry가 올바르게 초기화되었는지 확인할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-71" id="tab-71-1" checked /><label for="tab-71-1">TypeScript</label>
<section>

```ts
/*instrumentation.ts*/
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';

// 문제를 해결하려면 로그 레벨을 DiagLogLevel.DEBUG로 설정한다
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);

// const sdk = new NodeSDK({...
```

</section>
<input type="radio" name="tabs-71" id="tab-71-2" /><label for="tab-71-2">JavaScript</label>
<section>

```js
/*instrumentation.mjs*/
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';

// 문제를 해결하려면 로그 레벨을 DiagLogLevel.DEBUG로 설정한다
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);

// const sdk = new NodeSDK({...
```

</section>
</div>

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다. 애플리케이션이 ESM으로 실행되면 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)에 명시된 대로 로더 훅(hook)을 추가한다.
:::
