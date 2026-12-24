---
title: 제로 코드 계측 구성
description: Node.js의 제로 코드 계측을 구성하는 방법을 알아본다
sidebar:
  label: 구성
---

이 모듈은 [환경 변수](/docs/specs/otel/configuration/sdk-environment-variables/)를 설정해 다양하게 구성할 수 있다. 리소스 감지기, 익스포터, 트레이스 컨텍스트 전파 헤더 등 자동 계측 동작의 여러 측면을 필요에 맞게 구성할 수 있다.

## SDK 및 익스포터 구성

[SDK 및 익스포터 구성](/docs/languages/sdk-configuration/)은 환경 변수로 설정할 수 있다.

## SDK 리소스 감지기 구성

기본적으로 이 모듈은 모든 SDK 리소스 감지기를 활성화한다. `OTEL_NODE_RESOURCE_DETECTORS` 환경 변수로 특정 감지기만 활성화하거나 모두 비활성화할 수 있다.

- `env`
- `host`
- `os`
- `process`
- `serviceinstance`
- `container`
- `alibaba`
- `aws`
- `azure`
- `gcp`
- `all` - 모든 리소스 감지기를 활성화한다
- `none` - 리소스 감지를 비활성화한다

예를 들어 `env`와 `host` 감지기만 활성화하려면 다음과 같이 설정한다.

```shell
OTEL_NODE_RESOURCE_DETECTORS=env,host
```

<a id="excluding-instrumentation-libraries"></a>

## 계측 라이브러리 제외

기본적으로 [지원하는 모든 계측 라이브러리](https://github.com/open-telemetry/opentelemetry-js-contrib/blob/main/packages/auto-instrumentations-node/README.md#supported-instrumentations)가 활성화되지만, 환경 변수로 특정 계측을 활성화하거나 비활성화할 수 있다.

### 특정 계측 활성화

`OTEL_NODE_ENABLED_INSTRUMENTATIONS` 환경 변수에 `@opentelemetry/instrumentation-` 접두사를 뺀 계측 라이브러리 이름을 쉼표로 구분해 지정하면 특정 계측만 활성화할 수 있다.

예를 들어 [@opentelemetry/instrumentation-http](https://github.com/open-telemetry/opentelemetry-js/tree/main/experimental/packages/opentelemetry-instrumentation-http)와 [@opentelemetry/instrumentation-express](https://github.com/open-telemetry/opentelemetry-js-contrib/tree/main/packages/instrumentation-express) 계측만 활성화하려면 다음과 같이 한다.

```shell
OTEL_NODE_ENABLED_INSTRUMENTATIONS="http,express"
```

### 특정 계측 비활성화

`OTEL_NODE_DISABLED_INSTRUMENTATIONS` 환경 변수에 `@opentelemetry/instrumentation-` 접두사를 뺀 계측 라이브러리 이름을 쉼표로 구분해 지정하면, 전체 활성화 목록은 유지하면서 특정 계측만 비활성화할 수 있다.

예를 들어 [@opentelemetry/instrumentation-fs](https://github.com/open-telemetry/opentelemetry-js-contrib/tree/main/packages/instrumentation-fs)와 [@opentelemetry/instrumentation-grpc](https://github.com/open-telemetry/opentelemetry-js/tree/main/experimental/packages/opentelemetry-instrumentation-grpc) 계측만 비활성화하려면 다음과 같이 한다.

```shell
OTEL_NODE_DISABLED_INSTRUMENTATIONS="fs,grpc"
```

:::note
두 환경 변수를 모두 설정하면 `OTEL_NODE_ENABLED_INSTRUMENTATIONS`를 먼저 적용한 다음, 그 목록에 `OTEL_NODE_DISABLED_INSTRUMENTATIONS`를 적용한다. 따라서 같은 계측이 두 목록에 모두 있으면 그 계측은 비활성화된다.
:::
