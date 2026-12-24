---
title: 계측 라이브러리 사용하기
description: 앱이 의존하는 라이브러리를 계측하는 방법
sidebar:
  label: 라이브러리
---

앱을 개발할 때 작업 속도를 높이려고 서드파티 라이브러리와 프레임워크를 사용할 수
있다. 이때 OpenTelemetry로 앱을 계측한다면, 사용하는 서드파티 라이브러리와
프레임워크에 트레이스, 로그, 메트릭을 직접 추가하는 데 시간을 더 들이고 싶지 않을
것이다.

많은 라이브러리와 프레임워크는 이미 OpenTelemetry를 지원하거나 OpenTelemetry
[계측](/docs/concepts/instrumentation/libraries/)으로 지원되므로, 옵저버빌리티
백엔드로 내보낼 수 있는 텔레메트리를 생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측한다면, 다음
안내에 따라 의존성에 네이티브 계측 라이브러리와 계측 라이브러리를 사용하는 방법을
알아본다.

## 네이티브로 계측된 라이브러리 사용

라이브러리가 OpenTelemetry 지원을 기본 제공한다면, 앱에 OpenTelemetry SDK를
추가하고 설정하는 것만으로 그 라이브러리가 내보내는 트레이스, 메트릭, 로그를 얻을
수 있다.

라이브러리에 따라 계측을 위한 추가 구성이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

- [Next.js 계측](https://nextjs.org/docs/app/building-your-application/optimizing/open-telemetry)
- [SvelteKit 계측](https://svelte.dev/docs/kit/observability)

:::note[도움을 기다립니다]
OpenTelemetry를 네이티브로 통합한 JavaScript 라이브러리를 알고 있다면 [알려 주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용

라이브러리가 OpenTelemetry를 기본 제공하지 않는다면
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어 [Express 계측 라이브러리](https://www.npmjs.com/package/@opentelemetry/instrumentation-express)는 들어오는 HTTP 요청을 바탕으로 [스팬](/docs/concepts/signals/traces/#spans)을 자동으로 생성한다.

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다. 애플리케이션이 ESM으로 실행되면 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)에 명시된 대로 로더 훅(hook)을 추가한다.
:::

### 설정

각 계측 라이브러리는 NPM 패키지이다. 예를 들어 들어오고 나가는 HTTP 트래픽을 계측하는 [instrumentation-express](https://www.npmjs.com/package/@opentelemetry/instrumentation-express)와 [instrumentation-http](https://www.npmjs.com/package/@opentelemetry/instrumentation-http) 계측 라이브러리는 다음과 같이 설치한다.

```sh
npm install --save @opentelemetry/instrumentation-http @opentelemetry/instrumentation-express
```

OpenTelemetry JavaScript는 모든 Node.js 또는 웹 기반 계측 라이브러리를 패키지 하나로 묶은 메타패키지 [auto-instrumentation-node](https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-node)와 [auto-instrumentation-web](https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-web)도 정의한다. 최소한의 노력으로 모든 라이브러리에 자동 생성 텔레메트리를 추가하는 편리한 방법이다.

<div class="otel-tabs">
<input type="radio" name="tabs-98" id="tab-98-1" checked /><label for="tab-98-1">Node.js</label>
<section>

```shell
npm install --save @opentelemetry/auto-instrumentations-node
```

</section>
<input type="radio" name="tabs-98" id="tab-98-2" /><label for="tab-98-2">Browser</label>
<section>

```shell
npm install --save @opentelemetry/auto-instrumentations-web
```

</section>
</div>

이 메타패키지를 사용하면 의존성 그래프가 커진다. 필요한 계측 라이브러리를 정확히 알고 있다면 개별 계측 라이브러리를 사용한다.

<a id="registration"></a>

### 등록

필요한 계측 라이브러리를 설치한 뒤 OpenTelemetry SDK for Node.js에 등록한다. [시작하기](/docs/languages/js/getting-started/nodejs/)를 따랐다면 이미 메타패키지를 사용하고 있다. [수동 계측을 위한 SDK 초기화](/docs/languages/js/instrumentation/#initialize-tracing) 안내를 따랐다면 `instrumentation.ts`(또는 `instrumentation.js`)를 다음과 같이 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-99" id="tab-99-1" checked /><label for="tab-99-1">TypeScript</label>
<section>

```typescript
/*instrumentation.ts*/
...
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  ...
  // 모든 계측 패키지를 등록한다
  instrumentations: [getNodeAutoInstrumentations()]
});

sdk.start()
```

</section>
<input type="radio" name="tabs-99" id="tab-99-2" /><label for="tab-99-2">JavaScript</label>
<section>

```javascript
/*instrumentation.js*/
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

const sdk = new NodeSDK({
  ...
  // 모든 계측 패키지를 등록한다
  instrumentations: [getNodeAutoInstrumentations()]
});
```

</section>
</div>

개별 계측 라이브러리를 비활성화하려면 다음과 같이 변경한다.

<div class="otel-tabs">
<input type="radio" name="tabs-100" id="tab-100-1" checked /><label for="tab-100-1">TypeScript</label>
<section>

```typescript
/*instrumentation.ts*/
...
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';

const sdk = new NodeSDK({
  ...
  // 모든 계측 패키지를 등록한다
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': {
        enabled: false,
      },
    }),
  ],
});

sdk.start()
```

</section>
<input type="radio" name="tabs-100" id="tab-100-2" /><label for="tab-100-2">JavaScript</label>
<section>

```javascript
/*instrumentation.js*/
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

const sdk = new NodeSDK({
  ...
  // 모든 계측 패키지를 등록한다
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': {
        enabled: false,
      },
    }),
  ],
});
```

</section>
</div>

개별 계측 라이브러리만 로드하려면 `[getNodeAutoInstrumentations()]`를 필요한 라이브러리 목록으로 바꾼다.

<div class="otel-tabs">
<input type="radio" name="tabs-101" id="tab-101-1" checked /><label for="tab-101-1">TypeScript</label>
<section>

```typescript
/*instrumentation.ts*/
...
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express";

const sdk = new NodeSDK({
  ...
  instrumentations: [
    // Express 계측은 HTTP 계층이 계측되어 있어야 한다
    new HttpInstrumentation(),
    new ExpressInstrumentation(),
  ]
});

sdk.start()
```

</section>
<input type="radio" name="tabs-101" id="tab-101-2" /><label for="tab-101-2">JavaScript</label>
<section>

```javascript
/*instrumentation.js*/
const { HttpInstrumentation } = require("@opentelemetry/instrumentation-http");
const { ExpressInstrumentation } = require("@opentelemetry/instrumentation-express");

const sdk = new NodeSDK({
  ...
  instrumentations: [
    // Express 계측은 HTTP 계층이 계측되어 있어야 한다
    new HttpInstrumentation(),
    new ExpressInstrumentation(),
  ]
});
```

</section>
</div>

### 구성

일부 계측 라이브러리는 추가 구성 옵션을 제공한다.

예를 들어 [Express 계측](https://github.com/open-telemetry/opentelemetry-js-contrib/tree/main/packages/instrumentation-express#express-instrumentation-options)은 지정한 미들웨어를 무시하거나, 요청 훅(hook)으로 자동 생성된 스팬을 보강하는 방법을 제공한다.

<div class="otel-tabs">
<input type="radio" name="tabs-102" id="tab-102-1" checked /><label for="tab-102-1">TypeScript</label>
<section>

```typescript
import { Span } from '@opentelemetry/api';
import {
  ATTR_HTTP_REQUEST_METHOD,
  ATTR_URL_FULL,
} from '@opentelemetry/semantic-conventions';
import {
  ExpressInstrumentation,
  ExpressLayerType,
  ExpressRequestInfo,
} from '@opentelemetry/instrumentation-express';

const expressInstrumentation = new ExpressInstrumentation({
  requestHook: function (span: Span, info: ExpressRequestInfo) {
    if (info.layerType === ExpressLayerType.REQUEST_HANDLER) {
      span.setAttribute(ATTR_HTTP_REQUEST_METHOD, info.request.method);
      span.setAttribute(ATTR_URL_FULL, info.request.baseUrl);
    }
  },
});
```

</section>
<input type="radio" name="tabs-102" id="tab-102-2" /><label for="tab-102-2">JavaScript</label>
<section>

```javascript
/*instrumentation.js*/
const {
  ATTR_HTTP_REQUEST_METHOD,
  ATTR_URL_FULL,
} = require('@opentelemetry/semantic-conventions');
const {
  ExpressInstrumentation,
  ExpressLayerType,
} = require('@opentelemetry/instrumentation-express');

const expressInstrumentation = new ExpressInstrumentation({
  requestHook: function (span, info) {
    if (info.layerType === ExpressLayerType.REQUEST_HANDLER) {
      span.setAttribute(ATTR_HTTP_REQUEST_METHOD, info.request.method);
      span.setAttribute(ATTR_URL_FULL, info.request.baseUrl);
    }
  },
});
```

</section>
</div>

고급 구성은 각 계측 라이브러리의 문서를 참고해야 한다.

### 사용할 수 있는 계측 라이브러리

사용할 수 있는 계측 목록은 [레지스트리](/ecosystem/registry/?language=js&component=instrumentation)에서 확인한다.

## 라이브러리 네이티브 계측

라이브러리에 네이티브 계측을 추가하려면 다음 문서를 검토한다.

- 개념 페이지 [라이브러리](/docs/concepts/instrumentation/libraries/)는 언제, 무엇을 계측할지에 대한 통찰을 제공한다
- [수동 계측](/docs/languages/js/instrumentation/)은 라이브러리의 트레이스, 메트릭, 로그를 생성하는 데 필요한 코드 예제를 제공한다
- Node.js와 브라우저용 [계측 구현 가이드](https://github.com/open-telemetry/opentelemetry-js-contrib/blob/main/GUIDELINES.md)는 라이브러리 계측을 만드는 JavaScript 전용 모범 사례를 담고 있다.

## 계측 라이브러리 만들기

애플리케이션에 기본으로 옵저버빌리티가 갖춰져 있는 것이 가장 좋지만, 항상 가능하거나 바람직하지는 않다. 이런 경우에는 인터페이스 래핑, 라이브러리 전용 콜백 구독, 기존 텔레메트리를 OpenTelemetry 모델로 변환하기 같은 메커니즘으로 계측 호출을 주입하는 계측 라이브러리를 만들 수 있다.

이런 라이브러리를 만들려면 Node.js와 브라우저용 [계측 구현 가이드](https://github.com/open-telemetry/opentelemetry-js-contrib/blob/main/GUIDELINES.md)를 따른다.
