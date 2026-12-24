---
title: Frontend
---

frontend는 사용자에게 UI를 제공하고, UI나 다른 클라이언트가 사용하는 API도 제공한다. 애플리케이션은 React 웹 UI와 API 라우트를 제공하기 위해 [Next.JS](https://nextjs.org/)를 기반으로 한다.

[Frontend 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend/)

<a id="server-instrumentation"></a>

## 서버 계측

Node.js 애플리케이션을 시작할 때 Node required 모듈을 사용해 SDK와 자동 계측을 초기화하는 것이 좋다. OpenTelemetry Node.js SDK를 초기화할 때 사용할 자동 계측 라이브러리를 선택적으로 지정하거나, 인기 있는 프레임워크 대부분을 포함하는 `getNodeAutoInstrumentations()` 함수를 사용한다. `utils/telemetry/Instrumentation.js` 파일에는 OTLP 내보내기, 리소스 속성, 서비스 이름에 관한 표준 [OpenTelemetry 환경 변수](/docs/specs/otel/configuration/sdk-environment-variables/)를 바탕으로 SDK와 자동 계측을 초기화하는 데 필요한 모든 코드가 들어 있다. 트레이스, 메트릭, 로그는 protobuf 인코딩을 사용하는 OTLP/HTTP로 `OTEL_EXPORTER_OTLP_ENDPOINT`에 내보낸다. 이 값의 기본값은 OpenTelemetry 컬렉터의 OTLP/HTTP 포트(`4318`)다.

```javascript
const { NodeSDK } = require('@opentelemetry/sdk-node');
const {
  BaggageSpanProcessor,
} = require('@opentelemetry/baggage-span-processor');
// ... 지면상 다른 require() 호출은 생략했다.

const BAGGAGE_SPAN_ATTRIBUTES = ['session.id', 'enduser.id'];

const sdk = new NodeSDK({
  instrumentations: getNodeAutoInstrumentations(),
  spanProcessors: [
    new BaggageSpanProcessor((key) => BAGGAGE_SPAN_ATTRIBUTES.includes(key)),
    new BatchSpanProcessor({ exporter: new OTLPTraceExporter() }),
  ],
  logRecordProcessors: [
    new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() }),
  ],
  metricReaders: [
    new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() }),
  ],
  resourceDetectors: [
    containerDetector,
    envDetector,
    hostDetector,
    osDetector,
    processDetector,
    alibabaCloudEcsDetector,
    awsEksDetector,
    awsEc2Detector,
    gcpDetector,
  ],
});

sdk.start();
```

`BaggageSpanProcessor`는 브라우저가 보낸 `session.id`와 `enduser.id` 배기지(baggage) 항목을 모든 서버 스팬에 복사한다. 이렇게 하면 요청의 서버 스팬이 요청을 시작한 브라우저 스팬과 같은 세션을 담는다.

Node required 모듈은 `--require` 커맨드라인 인자로 로드한다. `package.json`의 `scripts.start` 섹션에서 지정하고 `npm start`로 애플리케이션을 시작하면 된다.

```json
"scripts": {
  "start": "node --require ./Instrumentation.js server.js",
},
```

## 트레이스

### 스팬 예외와 상태

스팬 객체의 `recordException` 함수를 사용하면 처리한 오류의 전체 스택 트레이스를 담은 스팬 이벤트를 만들 수 있다. 예외를 기록할 때는 스팬 상태도 그에 맞게 설정해야 한다. `utils/telemetry/InstrumentationMiddleware.ts` 파일의 `NextApiHandler` 함수에 있는 catch 블록에서 이를 볼 수 있으며, 이 함수는 HTTP 자동 계측이 만든 활성 스팬을 가져온다.

```typescript
const span = trace.getSpan(context.active()) as Span;
// ...
span.recordException(error as Exception);
span.setStatus({ code: SpanStatusCode.ERROR });
```

## 브라우저 계측

frontend가 제공하는 웹 UI는 웹 브라우저용으로도 계측되어 있다. OpenTelemetry 계측은 `pages/_app.tsx`의 Next.js App 컴포넌트에 포함되어 있으며, 여기서 계측을 임포트하고 초기화한다.

```typescript
import FrontendTracer from '../utils/telemetry/FrontendTracer';

if (typeof window !== 'undefined') {
  FrontendTracer();
  // ... 지면상 OpenFeature 설정은 생략했다.
}
```

`utils/telemetry/FrontendTracer.ts` 파일은 `@opentelemetry/browser-sdk`의 `startBrowserSdk`를 사용해 [OpenTelemetry 브라우저 SDK](https://github.com/open-telemetry/opentelemetry-browser)를 초기화한다. 브라우저 SDK가 트레이서 프로바이더와 로거 프로바이더, 전파자, 컨텍스트 매니저, OTLP/HTTP 배치 프로세서를 관리하므로 이들을 직접 조립할 필요가 없다. 계측은 `@opentelemetry/browser-instrumentation` 패키지에서 가져온다.

브라우저는 다음을 생성한다.

- fetch, XHR, 문서 로드의 **스팬**.
- 클릭, web vitals, 오류, 콘솔 메시지, 내비게이션 같은 사용자 동작과 리소스, 내비게이션, 요소, 긴 애니메이션 프레임 타이밍의 **이벤트**(OTLP 로그로 내보냄).

스팬은 `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`로, 이벤트는 `NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT`로 내보낸다. 두 값은 모두 `PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`와 `PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` 환경 변수에서 채워지며, 이 변수들은 OpenTelemetry 컬렉터로 전달하는 frontend-proxy의 `/otlp-http` 라우트를 가리킨다. 합성 요청의 경우에는 [배기지](#baggage)에서 설명하듯 두 값이 컬렉터를 직접 가리킨다. fetch, XHR, 리소스 타이밍 계측은 두 내보내기 URL을 모두 무시하므로 SDK가 자신의 내보내기를 트레이싱하지 않는다.

각 스팬과 로그 레코드는 다음을 추가하는 프로세서로 보강한다.

- `session.id`: 브라우저 SDK 세션 매니저에서 가져온다.
- 현재 페이지 URL 같은 문서 속성.
- `enduser.id`: 데모 세션 사용자 ID. `EnduserIdProcessor`와 `EnduserIdLogRecordProcessor`를 통해 추가한다.

load generator가 보낸 브라우저 요청을 표시하기 위해 fetch 계측과 XHR 계측에 `applyCustomAttributesOnSpan` 구성 함수를 설정한다. 이 함수는 `IS_SYNTHETIC_REQUEST` 값으로 `demo.synthetic_request` 속성을 설정하므로 모든 브라우저 측 요청 스팬에 이 속성이 포함된다.

```typescript
import { ConsoleInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/console';
import { DocumentLoadInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/document-load';
import { FetchInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/fetch';
import { XhrInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/xhr';
// ... 지면상 다른 계측 임포트는 생략했다.
import { startBrowserSdk } from '@opentelemetry/browser-sdk';
import { browserDetector } from '@opentelemetry/browser-sdk/browser-detector';
import {
  createDocumentLogRecordProcessor,
  createDocumentSpanProcessor,
  createLocationDocumentProvider,
} from '@opentelemetry/browser-sdk/document';
import {
  createSessionLogRecordProcessor,
  createSessionSpanProcessor,
} from '@opentelemetry/browser-sdk/session';
import { sessionManager } from './BrowserSession';
import { EnduserIdLogRecordProcessor } from './EnduserIdLogRecordProcessor';
import { EnduserIdProcessor } from './EnduserIdProcessor';

const {
  NEXT_PUBLIC_OTEL_SERVICE_NAME = '',
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT = '',
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT = '',
  IS_SYNTHETIC_REQUEST = '',
} = typeof window !== 'undefined' ? window.ENV : {};

const tracesUrl =
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ||
  'http://localhost:4318/v1/traces';
const logsUrl =
  NEXT_PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT ||
  'http://localhost:4318/v1/logs';
const exportUrls = [tracesUrl, logsUrl];

const batchProcessorConfig = { scheduledDelayMillis: 500 };

const FrontendTracer = async () => {
  await sessionManager.start();

  const documentProvider = createLocationDocumentProvider();

  const sdk = startBrowserSdk({
    serviceName: NEXT_PUBLIC_OTEL_SERVICE_NAME,
    resourceAttributes: browserDetector.detect().attributes,
    traces: {
      processors: [
        createSessionSpanProcessor(sessionManager),
        createDocumentSpanProcessor(documentProvider),
        new EnduserIdProcessor(),
      ],
      exportConfig: { url: tracesUrl },
      batchProcessorConfig,
    },
    logs: {
      processors: [
        createSessionLogRecordProcessor(sessionManager),
        createDocumentLogRecordProcessor(documentProvider),
        new EnduserIdLogRecordProcessor(),
      ],
      exportConfig: { url: logsUrl },
      batchProcessorConfig,
    },
    instrumentations: [
      new ConsoleInstrumentation(),
      // ... 지면상 다른 이벤트 계측은 생략했다.
      new DocumentLoadInstrumentation(),
      new FetchInstrumentation({
        propagateTraceHeaderCorsUrls: [/.*/],
        ignoreUrls: exportUrls,
        applyCustomAttributesOnSpan(span) {
          span.setAttribute('demo.synthetic_request', IS_SYNTHETIC_REQUEST);
        },
      }),
      new XhrInstrumentation({
        propagateTraceHeaderCorsUrls: [/.*/],
        ignoreUrls: exportUrls,
        applyCustomAttributesOnSpan(span) {
          span.setAttribute('demo.synthetic_request', IS_SYNTHETIC_REQUEST);
        },
      }),
    ],
  });

  if (sdk.invalidConfig) {
    throw new Error(
      'Browser SDK failed to start due to an invalid configuration',
    );
  }
};

export default FrontendTracer;
```

### 브라우저 세션

`utils/telemetry/BrowserSession.ts` 파일은 브라우저 SDK가 사용하는 세션 매니저를 생성한다. 세션 ID는 로컬 스토리지에 저장되며, 30분 동안 활동이 없거나 최대 4시간이 지나면 교체된다.

```typescript
import {
  createDefaultSessionIdGenerator,
  createLocalStorageSessionStore,
  createSessionManager,
} from '@opentelemetry/browser-sdk/session';

export const sessionManager = createSessionManager({
  sessionIdGenerator: createDefaultSessionIdGenerator(),
  sessionStore: createLocalStorageSessionStore(),
  maxDuration: 4 * 60 * 60,
  inactivityTimeout: 30 * 60,
});
```

## 메트릭

TBD

## 로그

서버에서 frontend는 [Pino](https://getpino.io/)로 로깅한다. 로거는 `utils/telemetry/logger.ts`에서 생성하며, `getNodeAutoInstrumentations()`에 포함된 Pino 계측이 로그 레코드를 Node.js SDK의 `BatchLogRecordProcessor`와 OTLP 로그 익스포터로 보내면서 활성 트레이스와 연관 짓는다. `utils/telemetry/InstrumentationMiddleware.ts`의 `NextApiHandler` 함수는 모든 API 요청을 로그로 남기고, checkout API 라우트는 접수한 주문과 실패를 로그로 남긴다.

```typescript
logger.info(
  {
    [ATTR_HTTP_REQUEST_METHOD]: request.method,
    [ATTR_URL_PATH]: urlPath,
    [ATTR_HTTP_RESPONSE_STATUS_CODE]: httpStatus,
  },
  'API request completed',
);
```

브라우저 SDK가 생성하는 브라우저 이벤트에는 본문이나 심각도 텍스트 없이 이벤트 이름과 속성만 담긴다. 로그 UI에서 읽기 쉽도록 OpenTelemetry 컬렉터는 로그 파이프라인의 `transform/browser_events` 프로세서를 사용해 이벤트 이름으로 로그 본문을 설정하고, 심각도 번호에서 심각도 텍스트를 도출한다.

<a id="baggage"></a>

## 배기지

frontend는 OpenTelemetry 배기지를 사용해 요청이 합성 요청(load generator에서 온 요청)인지 확인한다. 페이지를 서버에서 렌더링할 때 `pages/_document.tsx`는 `synthetic_request` 배기지 항목을 읽는다. 합성 요청이면 브라우저 내보내기 엔드포인트가 frontend-proxy 대신 컬렉터의 OTLP/HTTP 포트를 직접 가리키고, `IS_SYNTHETIC_REQUEST`가 `true`로 설정되어 브라우저 SDK가 요청 스팬에 `demo.synthetic_request` 속성을 추가한다.

배기지 항목이 설정되었는지 확인하려면 `propagation` API로 Baggage 헤더를 파싱하고, `baggage` API로 항목을 가져오거나 설정할 수 있다.

```typescript
const baggage = propagation.getBaggage(context.active());
const isSyntheticRequest =
  baggage?.getEntry('synthetic_request')?.value === 'true';

const otlpTracesEndpoint = isSyntheticRequest
  ? `http://${OTEL_COLLECTOR_HOST}:4318/v1/traces`
  : PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
```

배기지는 브라우저 세션을 백엔드로 전파하는 데도 사용한다. 각 API 호출 전에 `gateways/Api.gateway.ts`는 브라우저 SDK 세션 매니저의 `session.id` 항목과 데모 세션 사용자 ID의 `enduser.id` 항목을 설정한다. 서버에서는 [서버 계측](#server-instrumentation)에서 설명하듯 `BaggageSpanProcessor`가 두 항목을 서버 스팬에 복사한다.

```typescript
const baggage = propagation.getActiveBaggage() || propagation.createBaggage();
const sessionId = sessionManager.getSessionId();
let newBaggage = baggage.setEntry(AttributeNames.ENDUSER_ID, { value: userId });
if (sessionId) {
  newBaggage = newBaggage.setEntry(AttributeNames.SESSION_ID, {
    value: sessionId,
  });
}
const newContext = propagation.setBaggage(context.active(), newBaggage);
```
