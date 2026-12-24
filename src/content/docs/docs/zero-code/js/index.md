---
title: JavaScript 제로 코드 계측
description: 소스 코드를 전혀 수정하지 않고 애플리케이션에서 텔레메트리를 수집한다
sidebar:
  label: JavaScript
---

JavaScript 제로 코드 계측은 코드를 바꾸지 않고 모든 Node.js 애플리케이션을 계측해, 널리 쓰이는 여러 라이브러리와 프레임워크에서 텔레메트리 데이터를 수집하는 방법을 제공한다.

## 준비

다음 명령을 실행해 필요한 패키지를 설치한다.

```shell
npm install --save @opentelemetry/api
npm install --save @opentelemetry/auto-instrumentations-node
```

`@opentelemetry/api`와 `@opentelemetry/auto-instrumentations-node` 패키지는 API, SDK, 계측 도구를 설치한다.

## 모듈 구성

이 모듈은 다양하게 구성할 수 있다.

한 가지 방법은 `env`를 사용해 CLI에서 환경 변수를 설정해 모듈을 구성하는 것이다.

```shell
env OTEL_TRACES_EXPORTER=otlp OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=your-endpoint \
node --require @opentelemetry/auto-instrumentations-node/register app.js
```

또는 `export`로 환경 변수를 설정할 수 있다.

```shell
export OTEL_TRACES_EXPORTER="otlp"
export OTEL_EXPORTER_OTLP_ENDPOINT="your-endpoint"
export OTEL_NODE_RESOURCE_DETECTORS="env,host,os"
export OTEL_SERVICE_NAME="your-service-name"
export NODE_OPTIONS="--require @opentelemetry/auto-instrumentations-node/register"
node app.js
```

기본적으로 모든 SDK [리소스 감지기](/docs/languages/js/resources/)를 사용한다. `OTEL_NODE_RESOURCE_DETECTORS` 환경 변수로 특정 감지기만 활성화하거나 모두 비활성화할 수 있다.

전체 구성 옵션은 [모듈 구성](/docs/zero-code/js/configuration/)을 참고한다.

## 지원하는 라이브러리와 프레임워크

널리 쓰이는 여러 Node.js 라이브러리가 자동으로 계측된다. 전체 목록은 [지원하는 계측](https://github.com/open-telemetry/opentelemetry-js-contrib/tree/main/packages/auto-instrumentations-node#supported-instrumentations)을 참고한다.

## 문제 해결

`OTEL_LOG_LEVEL` 환경 변수를 다음 중 하나로 설정해 로그 수준을 지정할 수 있다.

- `none`
- `error`
- `warn`
- `info`
- `debug`
- `verbose`
- `all`

기본 수준은 `info`다.

:::note
- 프로덕션 환경에서는 `OTEL_LOG_LEVEL`을 `info`로 설정하는 것을 권장한다.
- 로그는 환경이나 디버그 수준에 관계없이 항상 `console`로 보낸다.
- 디버그 로그는 매우 장황하며 애플리케이션 성능에 악영향을 줄 수 있다. 디버그
  로깅은 필요할 때만 활성화한다.
:::
