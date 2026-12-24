---
title: 리소스
description: 애플리케이션 환경에 관한 정보를 텔레메트리에 추가한다
---

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 엔티티를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 프로세스 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트(Deployment) 이름이 있을 수 있다. 이 네 속성은 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

아래에서는 Node.js SDK로 리소스 감지를 설정하는 방법을 소개한다.

## 준비

[시작하기 - Node.js](/docs/languages/js/getting-started/nodejs/)의 안내를 따라 `package.json`, `app.js`(또는 `app.ts`), `instrumentation.mjs`(또는 `instrumentation.ts`) 파일을 준비한다.

:::note
OpenTelemetry 문서는 컴파일한 애플리케이션이 [CommonJS](https://nodejs.org/api/modules.html#modules-commonjs-modules)로 실행된다고 가정한다. 애플리케이션이 ESM으로 실행되면 [ESM 지원 문서](https://github.com/open-telemetry/opentelemetry-js/blob/main/doc/esm-support.md)에 명시된 대로 로더 훅(hook)을 추가한다.
:::

## 프로세스와 환경 리소스 감지

Node.js SDK는 기본적으로 [프로세스 및 프로세스 런타임 리소스](/docs/specs/semconv/resource/process/)를 감지하고 환경 변수 `OTEL_RESOURCE_ATTRIBUTES`에서 속성을 가져온다. 계측 파일에서 진단 로깅을 켜면 무엇을 감지하는지 확인할 수 있다.

```javascript
// 문제를 해결하려면 로그 레벨을 DiagLogLevel.DEBUG로 설정한다
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
```

`OTEL_RESOURCE_ATTRIBUTES`에 값을 설정해 애플리케이션을 실행한다. 예를 들어 [호스트](/docs/specs/semconv/resource/host/)를 식별하도록 `host.name`을 설정한다.

```console
$ env OTEL_RESOURCE_ATTRIBUTES="host.name=localhost" \
  node --import ./instrumentation.mjs app.js
@opentelemetry/api: Registered a global for diag v1.2.0.
...
Listening for requests on http://localhost:8080
EnvDetector found resource. Resource { attributes: { 'host.name': 'localhost' } }
ProcessDetector found resource. Resource {
  attributes: {
    'process.pid': 12345,
    'process.executable.name': 'node',
    'process.command': '/app.js',
    'process.command_line': '/bin/node /app.js',
    'process.runtime.version': '16.17.0',
    'process.runtime.name': 'nodejs',
    'process.runtime.description': 'Node.js'
  }
}
...
```

## 환경 변수로 리소스 추가하기

위 예시에서 SDK는 프로세스를 감지하고, 환경 변수로 설정한 `host.name=localhost` 속성도 자동으로 추가했다.

아래에서는 리소스를 자동으로 감지하게 하는 방법을 안내한다. 하지만 필요한 리소스의 감지기가 없을 수도 있다. 그런 경우에는 환경 변수 `OTEL_RESOURCE_ATTRIBUTES`로 필요한 값을 주입한다. 또한 환경 변수 `OTEL_SERVICE_NAME`으로 `service.name` 리소스 속성 값을 설정할 수 있다. 예를 들어 다음 스크립트는 [서비스](/docs/specs/semconv/resource/#service), [호스트](/docs/specs/semconv/resource/host/), [OS](/docs/specs/semconv/resource/os/) 리소스 속성을 추가한다.

```console
$ env OTEL_SERVICE_NAME="app.js" OTEL_RESOURCE_ATTRIBUTES="service.namespace=tutorial,service.version=1.0,service.instance.id=`uuidgen`,host.name=${HOSTNAME},host.type=`uname -m`,os.name=`uname -s`,os.version=`uname -r`" \
  node --import ./instrumentation.mjs app.js
...
EnvDetector found resource. Resource {
  attributes: {
    'service.name': 'app.js',
    'service.namespace': 'tutorial',
    'service.version': '1.0',
    'service.instance.id': '46D99F44-27AB-4006-9F57-3B7C9032827B',
    'host.name': 'myhost',
    'host.type': 'arm64',
    'os.name': 'linux',
    'os.version': '6.0'
  }
}
...
```

## 코드에서 리소스 추가하기

사용자 정의 리소스는 코드에서도 구성할 수 있다. `NodeSDK`는 리소스를 설정하는 구성 옵션을 제공한다. 예를 들어 계측 파일을 다음과 같이 수정하면 `service.*` 속성이 설정된다.

```javascript
...
const { resourceFromAttributes } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
...
const sdk = new opentelemetry.NodeSDK({
  ...
  resource: resourceFromAttributes({
    [ ATTR_SERVICE_NAME ]: "yourServiceName",
    [ ATTR_SERVICE_VERSION ]: "1.0",
  })
  ...
});
...
```

:::note
리소스 속성을 환경 변수와 코드 양쪽에 설정하면 환경 변수로 설정한 값이 우선한다.
:::

## 컨테이너 리소스 감지

같은 설정(`package.json`, `app.js`, 디버깅을 켠 `instrumentation.mjs`)을 사용하고, 같은 디렉터리에 다음 내용의 `Dockerfile`을 둔다.

```dockerfile
FROM node:latest
WORKDIR /usr/src/app
COPY package.json ./
RUN npm install
COPY . .
EXPOSE 8080
CMD [ "node", "--import", "./instrumentation.mjs", "app.js" ]
```

<kbd>Ctrl + C</kbd>(`SIGINT`)로 도커 컨테이너를 중지할 수 있도록 `app.js` 맨 아래에 다음을 추가한다.

```javascript
process.on('SIGINT', function () {
  process.exit();
});
```

컨테이너 ID를 자동으로 감지하려면 다음 의존성을 추가로 설치한다.

```sh
npm install @opentelemetry/resource-detector-container
```

다음으로 `instrumentation.mjs`를 다음과 같이 수정한다.

```javascript
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const { diag, DiagConsoleLogger, DiagLogLevel } = require('@opentelemetry/api');
const {
  containerDetector,
} = require('@opentelemetry/resource-detector-container');

// 문제를 해결하려면 로그 레벨을 DiagLogLevel.DEBUG로 설정한다
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new opentelemetry.tracing.ConsoleSpanExporter(),
  instrumentations: [getNodeAutoInstrumentations()],
  resourceDetectors: [containerDetector],
});

sdk.start();
```

도커 이미지를 빌드한다.

```sh
docker build . -t nodejs-otel-getting-started
```

도커 컨테이너를 실행한다.

```sh
$ docker run --rm -p 8080:8080 nodejs-otel-getting-started
@opentelemetry/api: Registered a global for diag v1.2.0.
...
Listening for requests on http://localhost:8080
DockerCGroupV1Detector found resource. Resource {
  attributes: {
    'container.id': 'fffbeaf682f32ef86916f306ff9a7f88cc58048ab78f7de464da3c3201db5c54'
  }
}
```

감지기가 `container.id`를 추출했다. 하지만 이 예시에서는 프로세스 속성과 환경 변수로 설정한 속성이 빠져 있는 것을 알 수 있다! 이를 해결하려면 `resourceDetectors` 목록을 설정할 때 `envDetector`와 `processDetector` 감지기도 지정해야 한다.

```javascript
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const { diag, DiagConsoleLogger, DiagLogLevel } = require('@opentelemetry/api');
const {
  containerDetector,
} = require('@opentelemetry/resource-detector-container');
const { envDetector, processDetector } = require('@opentelemetry/resources');

// 문제를 해결하려면 로그 레벨을 DiagLogLevel.DEBUG로 설정한다
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new opentelemetry.tracing.ConsoleSpanExporter(),
  instrumentations: [getNodeAutoInstrumentations()],
  // 필요한 감지기를 모두 여기에 추가해야 한다!
  resourceDetectors: [envDetector, processDetector, containerDetector],
});

sdk.start();
```

이미지를 다시 빌드하고 컨테이너를 다시 실행한다.

```shell
docker run --rm -p 8080:8080 nodejs-otel-getting-started
@opentelemetry/api: Registered a global for diag v1.2.0.
...
Listening for requests on http://localhost:8080
EnvDetector found resource. Resource { attributes: {} }
ProcessDetector found resource. Resource {
  attributes: {
    'process.pid': 1,
    'process.executable.name': 'node',
    'process.command': '/usr/src/app/app.js',
    'process.command_line': '/usr/local/bin/node /usr/src/app/app.js',
    'process.runtime.version': '18.9.0',
    'process.runtime.name': 'nodejs',
    'process.runtime.description': 'Node.js'
  }
}
DockerCGroupV1Detector found resource. Resource {
  attributes: {
    'container.id': '654d0670317b9a2d3fc70cbe021c80ea15339c4711fb8e8b3aa674143148d84e'
  }
}
...
```

## 다음 단계

구성에 추가할 수 있는 리소스 감지기가 더 있다. 예를 들어 [클라우드](/docs/specs/semconv/resource/cloud/) 환경이나 [배포](/docs/specs/semconv/resource/deployment-environment/)에 관한 정보를 얻을 수 있다. 자세한 내용은 [opentelemetry-js-contrib 리포지터리의 `resource-detector-*` 패키지](https://github.com/open-telemetry/opentelemetry-js-contrib/tree/main/packages)를 참고한다.
