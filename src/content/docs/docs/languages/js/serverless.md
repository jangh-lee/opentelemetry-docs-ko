---
title: 서버리스
description: OpenTelemetry JavaScript로 서버리스 함수를 계측한다
---

이 가이드는 OpenTelemetry 계측 라이브러리로 서버리스 함수 트레이싱을 시작하는 방법을 보여준다.

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다.
:::

## AWS Lambda

:::note
[커뮤니티가 제공하는 Lambda 레이어](/docs/platforms/faas/lambda-auto-instrument/)를 사용하면 AWS Lambda 함수를 자동으로 계측할 수도 있다.
:::

다음은 OpenTelemetry와 Lambda 래퍼를 사용해 AWS Lambda 함수를 수동으로 계측하고, 구성한 백엔드로 트레이스를 보내는 방법이다.

바로 꽂아 쓰는 방식에 관심이 있다면 [OpenTelemetry Lambda Layers](https://github.com/open-telemetry/opentelemetry-lambda)를 참고한다.

### 의존성

먼저 빈 `package.json`을 만든다.

```sh
npm init -y
```

그런 다음 필요한 의존성을 설치한다.

```sh
npm install \
  @opentelemetry/api \
  @opentelemetry/auto-instrumentations-node \
  @opentelemetry/exporter-trace-otlp-http \
  @opentelemetry/instrumentation \
  @opentelemetry/sdk-trace
```

### AWS Lambda 래퍼 코드

이 파일에는 트레이싱을 활성화하는 모든 OpenTelemetry 로직이 들어 있다. 다음 코드를 `lambda-wrapper.js`로 저장한다.

```javascript
/* lambda-wrapper.js */

const api = require('@opentelemetry/api');
const {
  BatchSpanProcessor,
  TracerProvider,
} = require('@opentelemetry/sdk-trace');
const {
  OTLPTraceExporter,
} = require('@opentelemetry/exporter-trace-otlp-http');
const { registerInstrumentations } = require('@opentelemetry/instrumentation');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} = require('@opentelemetry/core');
const {
  AsyncLocalStorageContextManager,
} = require('@opentelemetry/context-async-hooks');

api.diag.setLogger(new api.DiagConsoleLogger(), api.DiagLogLevel.ALL);

const exporter = new OTLPTraceExporter({ url: '<backend_url>' });
const tracerProvider = new TracerProvider({
  spanProcessors: [new BatchSpanProcessor({ exporter })],
});
api.trace.setGlobalTracerProvider(tracerProvider);

api.context.setGlobalContextManager(
  new AsyncLocalStorageContextManager().enable(),
);

api.propagation.setGlobalPropagator(
  new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
  }),
);

registerInstrumentations({
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-aws-lambda': {
        disableAwsContextPropagation: true,
      },
    }),
  ],
});
```

`<backend_url>`은 모든 트레이스를 내보낼 원하는 백엔드의 URL로 바꾼다. 아직 설정한 백엔드가 없다면 [Jaeger](https://www.jaegertracing.io/)나 [Zipkin](https://zipkin.io/)을 살펴본다.

`disableAwsContextPropagation`이 true로 설정되어 있다는 점에 유의한다. Lambda 계측은 기본적으로 X-Ray 컨텍스트 헤더를 사용하려 하는데, 이 함수에 active tracing이 활성화되어 있지 않으면 샘플링되지 않은 컨텍스트가 만들어지고 `NonRecordingSpan`이 생성되기 때문이다.

자세한 내용은 계측 [문서](https://www.npmjs.com/package/@opentelemetry/instrumentation-aws-lambda)를 참고한다.

### AWS Lambda 함수 핸들러

Lambda 래퍼를 만들었으니 Lambda 함수 역할을 하는 간단한 핸들러를 만든다. 다음 코드를 `handler.js`로 저장한다.

```javascript
/* handler.js */

'use strict';

const https = require('https');

function getRequest() {
  const url = 'https://opentelemetry.io/';

  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      resolve(res.statusCode);
    });

    req.on('error', (err) => {
      reject(new Error(err));
    });
  });
}

exports.handler = async (event) => {
  try {
    const result = await getRequest();
    return {
      statusCode: result,
    };
  } catch (error) {
    return {
      statusCode: 400,
      body: error.message,
    };
  }
};
```

### 배포

Lambda 함수를 배포하는 방법은 여러 가지이다.

- [AWS Console](https://aws.amazon.com/console/)
- [AWS CLI](https://aws.amazon.com/cli/)
- [Serverless Framework](https://github.com/serverless/serverless)
- [Terraform](https://github.com/hashicorp/terraform)

여기서는 Serverless Framework를 사용한다. 자세한 내용은 [Serverless Framework 설정 가이드](https://www.serverless.com/framework/docs/getting-started)를 참고한다.

`serverless.yml`이라는 파일을 생성한다.

```yaml
service: lambda-otel-native
frameworkVersion: '3'
provider:
  name: aws
  runtime: nodejs14.x
  region: '<your-region>'
  environment:
    NODE_OPTIONS: --require lambda-wrapper
functions:
  lambda-otel-test:
    handler: handler.hello
```

OpenTelemetry가 제대로 동작하려면 `lambda-wrapper.js`가 다른 모든 파일보다 먼저 포함되어야 한다. `NODE_OPTIONS` 설정이 이를 보장한다.

Serverless Framework를 사용하지 않고 Lambda 함수를 배포한다면 AWS Console UI에서 이 환경 변수를 직접 추가해야 한다.

마지막으로 다음 명령을 실행해 프로젝트를 AWS에 배포한다.

```shell
serverless deploy
```

이제 AWS Console UI에서 새로 배포한 Lambda 함수를 호출할 수 있다. Lambda 함수 호출과 관련된 스팬을 볼 수 있어야 한다.

### 백엔드 확인

이제 백엔드에서 Lambda 함수의 OpenTelemetry가 생성한 트레이스를 볼 수 있어야 한다!

## GCP 함수

다음은 Google Cloud Platform(GCP) UI를 사용해 [HTTP 트리거 함수](https://docs.cloud.google.com/run/docs/write-functions)를 계측하는 방법이다.

### 함수 생성

GCP에 로그인해 함수를 둘 프로젝트를 만들거나 선택한다. 사이드 메뉴에서 *Serverless*로 이동해 *Cloud Functions*를 선택한다. 다음으로 *Create Function*을 클릭하고, 환경으로 [2nd generation](https://cloud.google.com/blog/products/serverless/cloud-functions-2nd-generation-now-generally-available)을 선택한 뒤, 함수 이름을 입력하고 리전을 선택한다.

### otelwrapper용 환경 변수 설정

닫혀 있으면 _Runtime, build, connections and security settings_ 메뉴를 열고 아래로 스크롤해 다음 값의 환경 변수 `NODE_OPTIONS`를 추가한다.

```shell
--require ./otelwrapper.js
```

### 런타임 선택

다음 화면(_Code_)에서 런타임으로 Node.js 16 버전을 선택한다.

### OTel 래퍼 생성

서비스를 계측하는 데 사용할 `otelwrapper.js` 파일을 새로 생성한다. `SERVICE_NAME`을 입력하고 `<address for your backend>`를 설정해야 한다.

```javascript
/* otelwrapper.js */

const { resourceFromAttributes } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME } = require('@opentelemetry/semantic-conventions');
const api = require('@opentelemetry/api');
const {
  BatchSpanProcessor,
  TracerProvider,
} = require('@opentelemetry/sdk-trace');
const {
  OTLPTraceExporter,
} = require('@opentelemetry/exporter-trace-otlp-http');
const { registerInstrumentations } = require('@opentelemetry/instrumentation');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} = require('@opentelemetry/core');
const {
  AsyncLocalStorageContextManager,
} = require('@opentelemetry/context-async-hooks');

api.diag.setLogger(new api.DiagConsoleLogger(), api.DiagLogLevel.ALL);

const collectorOptions = {
  url: '<address for your backend>',
};

const tracerProvider = new TracerProvider({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: '<your function name>',
  }),
  spanProcessors: [
    new BatchSpanProcessor({
      exporter: new OTLPTraceExporter(collectorOptions),
    }),
  ],
});
api.trace.setGlobalTracerProvider(tracerProvider);

api.context.setGlobalContextManager(
  new AsyncLocalStorageContextManager().enable(),
);

api.propagation.setGlobalPropagator(
  new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
  }),
);

registerInstrumentations({
  instrumentations: [getNodeAutoInstrumentations()],
});
```

### 패키지 의존성 추가

`package.json`에 다음을 추가한다.

```json
{
  "dependencies": {
    "@google-cloud/functions-framework": "^3.0.0",
    "@opentelemetry/api": "^1.9.0",
    "@opentelemetry/auto-instrumentations-node": "^0.80.0",
    "@opentelemetry/exporter-trace-otlp-http": "^0.222.0",
    "@opentelemetry/instrumentation": "^0.222.0",
    "@opentelemetry/sdk-trace": "^2.11.0",
    "@opentelemetry/resources": "^2.11.0",
    "@opentelemetry/semantic-conventions": "^1.43.0"
  }
}
```

### 함수에 HTTP 호출 추가

다음 코드는 외부 호출을 보여주기 위해 OpenTelemetry 웹사이트를 호출한다.

```javascript
/* index.js */
const functions = require('@google-cloud/functions-framework');
const https = require('https');

functions.http('helloHttp', (req, res) => {
  let url = 'https://opentelemetry.io/';
  https
    .get(url, (response) => {
      res.send(`Response ${response.body}!`);
    })
    .on('error', (e) => {
      res.send(`Error ${e}!`);
    });
});
```

### 백엔드

GCP VM에서 OTel 컬렉터를 실행한다면 트레이스를 보낼 수 있도록 [VPC access connector를 생성](https://cloud.google.com/vpc/docs/configure-serverless-vpc-access)해야 할 가능성이 높다.

### 배포

UI에서 Deploy를 선택하고 배포가 준비될 때까지 기다린다.

### 테스트

test 탭의 cloud shell에서 함수를 테스트할 수 있다.
