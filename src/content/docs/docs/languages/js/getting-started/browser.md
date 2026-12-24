---
title: 브라우저
description: 브라우저 앱에 OpenTelemetry를 추가하는 방법을 알아본다
---

:::caution
브라우저용 클라이언트 계측은 **실험적**이며 대부분 **명세되지 않았다**. 도움을 주고 싶다면 [Browser SIG](https://github.com/open-telemetry/opentelemetry-browser)에 연락한다.
:::

이 가이드는 아래의 예제 애플리케이션을 사용하지만, 직접 만든 애플리케이션을 계측하는 단계도 비슷하다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Node.js](https://nodejs.org/en/download/)
- TypeScript를 사용한다면 [TypeScript](https://www.typescriptlang.org/download).

## 예제 애플리케이션

이 가이드는 매우 간단하다. 더 복잡한 예제는 [examples/opentelemetry-web](https://github.com/open-telemetry/opentelemetry-js/tree/main/examples/opentelemetry-web)을 참고한다.

다음 파일을 빈 디렉터리에 복사하고 이름을 `index.html`로 한다.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Document Load Instrumentation Example</title>
    <base href="/" />
    <!--
      https://www.w3.org/TR/trace-context/
      Set the `traceparent` in the server's HTML template code. It should be
      dynamically generated server side to have the server's request trace ID,
      a parent span ID that was set on the server's request span, and the trace
      flags to indicate the server's sampling decision
      (01 = sampled, 00 = not sampled).
      '{version}-{traceId}-{spanId}-{sampleDecision}'
    -->
    <meta
      name="traceparent"
      content="00-ab42124a3c573678d4d8b21ba52df3bf-d21f7bc17caa5aba-01"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    Example of using Web Tracer with document load instrumentation with console
    exporter and collector exporter
  </body>
</html>
```

### 설치

브라우저에서 트레이스를 생성하려면 `@opentelemetry/sdk-trace`와 계측 `@opentelemetry/instrumentation-document-load`가 필요하다.

```shell
npm init -y
npm install @opentelemetry/api \
  @opentelemetry/core \
  @opentelemetry/sdk-trace \
  @opentelemetry/context-zone \
  @opentelemetry/instrumentation \
  @opentelemetry/instrumentation-document-load
```

### 초기화와 구성

TypeScript로 코딩한다면 다음 명령을 실행한다.

```shell
tsc --init
```

그런 다음 [parcel](https://parceljs.org/)을 설치한다. parcel은 (여러 기능 가운데) TypeScript로 작업할 수 있게 해 준다.

```shell
npm install --save-dev parcel
```

앱을 작성할 언어에 맞춰 `.ts` 또는 `.js` 확장자를 가진 `document-load`라는 빈 코드 파일을 생성한다. HTML의 `</body>` 닫는 태그 바로 앞에 다음 코드를 추가한다.

<div class="otel-tabs">
<input type="radio" name="tabs-65" id="tab-65-1" checked /><label for="tab-65-1">TypeScript</label>
<section>

```html
<script type="module" src="document-load.ts"></script>
```

</section>
<input type="radio" name="tabs-65" id="tab-65-2" /><label for="tab-65-2">JavaScript</label>
<section>

```html
<script type="module" src="document-load.js"></script>
```

</section>
</div>

document load 타이밍을 트레이싱해 OpenTelemetry 스팬으로 출력하는 코드를 추가한다.

### 트레이서 프로바이더 생성

`document-load.ts|js`에 다음 코드를 추가해 트레이서 프로바이더를 생성한다. 이 프로바이더가 document load를 트레이싱하는 계측을 가져온다.

```js
/* document-load.ts|js file - the code snippet is the same for both the languages */
import { context, propagation, trace } from '@opentelemetry/api';
import { TracerProvider } from '@opentelemetry/sdk-trace';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} from '@opentelemetry/core';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { DocumentLoadInstrumentation } from '@opentelemetry/instrumentation-document-load';

const tracerProvider = new TracerProvider();
trace.setGlobalTracerProvider(tracerProvider);

const contextManager = new ZoneContextManager().enable();
context.setGlobalContextManager(contextManager);

const propagator = new CompositePropagator({
  propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
});
propagation.setGlobalPropagator(propagator);

registerInstrumentations({
  instrumentations: [new DocumentLoadInstrumentation()],
});
```

이제 parcel로 앱을 빌드한다.

```shell
npx parcel index.html
```

그리고 개발 웹 서버(예: `http://localhost:1234`)를 열어 코드가 동작하는지 확인한다.

아직 트레이스는 출력되지 않는다. 출력하려면 익스포터를 추가해야 한다.

### 익스포터 생성

다음 예제에서는 모든 스팬을 콘솔에 출력하는 `ConsoleSpanExporter`를 사용한다.

트레이스를 시각화하고 분석하려면 트레이싱 백엔드로 내보내야 한다. 백엔드와 익스포터를 설정하려면 [이 안내](/docs/languages/js/exporters/)를 따른다.

리소스를 더 효율적으로 쓰려면 `BatchSpanProcessor`로 스팬을 배치로 내보내는 것도 좋다.

트레이스를 콘솔로 내보내려면 `document-load.ts|js`를 다음 코드 조각과 같게 수정한다.

```js
/* document-load.ts|js file - the code is the same for both the languages */
import { context, propagation, trace } from '@opentelemetry/api';
import {
  ConsoleSpanExporter,
  SimpleSpanProcessor,
  TracerProvider,
} from '@opentelemetry/sdk-trace';
import { ZoneContextManager } from '@opentelemetry/context-zone';
import {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} from '@opentelemetry/core';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { DocumentLoadInstrumentation } from '@opentelemetry/instrumentation-document-load';

const tracerProvider = new TracerProvider({
  spanProcessors: [
    new SimpleSpanProcessor({ exporter: new ConsoleSpanExporter() }),
  ],
});
trace.setGlobalTracerProvider(tracerProvider);

const contextManager = new ZoneContextManager().enable();
context.setGlobalContextManager(contextManager);

const propagator = new CompositePropagator({
  propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
});
propagation.setGlobalPropagator(propagator);

registerInstrumentations({
  instrumentations: [new DocumentLoadInstrumentation()],
});
```

이제 애플리케이션을 다시 빌드하고 브라우저를 다시 연다. 개발자 도구의 콘솔에서 트레이스가 내보내지는 것을 볼 수 있다.

```json
{
  "traceId": "ab42124a3c573678d4d8b21ba52df3bf",
  "parentId": "cfb565047957cb0d",
  "name": "documentFetch",
  "id": "5123fc802ffb5255",
  "kind": 0,
  "timestamp": 1606814247811266,
  "duration": 9390,
  "attributes": {
    "component": "document-load",
    "http.response_content_length": 905
  },
  "status": {
    "code": 0
  },
  "events": [
    {
      "name": "fetchStart",
      "time": [1606814247, 811266158]
    },
    {
      "name": "domainLookupStart",
      "time": [1606814247, 811266158]
    },
    {
      "name": "domainLookupEnd",
      "time": [1606814247, 811266158]
    },
    {
      "name": "connectStart",
      "time": [1606814247, 811266158]
    },
    {
      "name": "connectEnd",
      "time": [1606814247, 811266158]
    },
    {
      "name": "requestStart",
      "time": [1606814247, 819101158]
    },
    {
      "name": "responseStart",
      "time": [1606814247, 819791158]
    },
    {
      "name": "responseEnd",
      "time": [1606814247, 820656158]
    }
  ]
}
```

### 계측 추가

Ajax 요청, 사용자 상호작용 등을 계측하려면 추가 계측 라이브러리를 더해 등록한다.

```sh
npm install @opentelemetry/instrumentation-user-interaction \
  @opentelemetry/instrumentation-xml-http-request \
```

```javascript
import { UserInteractionInstrumentation } from '@opentelemetry/instrumentation-user-interaction';
import { XMLHttpRequestInstrumentation } from '@opentelemetry/instrumentation-xml-http-request';

registerInstrumentations({
  instrumentations: [
    new DocumentLoadInstrumentation(),
    new UserInteractionInstrumentation(),
    new XMLHttpRequestInstrumentation(),
  ],
});
```

## 웹용 메타 패키지

가장 많이 쓰는 계측을 한 번에 활용하려면 [OpenTelemetry 웹용 메타 패키지](https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-web)를 사용하면 된다
