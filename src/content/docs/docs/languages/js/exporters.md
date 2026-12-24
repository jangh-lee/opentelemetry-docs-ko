---
title: 익스포터
description: 텔레메트리 데이터를 처리하고 내보낸다
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [JavaScript 익스포터 목록](/ecosystem/registry/?component=exporter&language=js)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry JavaScript 익스포터와 설정 방법을 다룬다.

:::note
[제로 코드 계측](/docs/zero-code/js/)을 사용한다면 [구성 가이드](/docs/zero-code/js/configuration/)를 따라 익스포터 설정 방법을 알 수 있다.
:::

<a id="otlp"></a>

## OTLP

<a id="collector-setup"></a>

### 컬렉터 설정

:::note
이미 OTLP 컬렉터나 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[OTLP 익스포터 의존성을 설정](#otlp-dependencies)해도 된다.
:::

OTLP 익스포터를 시험하고 검증하려면, 텔레메트리를 콘솔에 바로 출력하는 컬렉터를
도커 컨테이너로 실행할 수 있다.

빈 디렉터리에 다음 내용으로 `collector-config.yaml` 파일을 만든다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318
exporters:
  debug:
    verbosity: detailed
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
    logs:
      receivers: [otlp]
      exporters: [debug]
```

이제 컬렉터를 도커 컨테이너로 실행한다.

```shell
docker run -p 4317:4317 -p 4318:4318 --rm -v $(pwd)/collector-config.yaml:/etc/otelcol/config.yaml otel/opentelemetry-collector
```

이제 이 컬렉터는 OTLP로 텔레메트리를 받을 수 있다. 나중에 텔레메트리를
옵저버빌리티 백엔드로 보내도록
[컬렉터를 구성](/docs/collector/configuration/)할 수도 있다.

<a id="otlp-dependencies"></a>

## 의존성

텔레메트리 데이터를 OTLP 엔드포인트([OpenTelemetry 컬렉터(Collector)](#collector-setup), [Jaeger](#jaeger), [Prometheus](#prometheus) 등)로 보내려면 데이터 전송에 사용할 세 가지 프로토콜 중에서 선택할 수 있다.

- [HTTP/protobuf](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-proto)
- [HTTP/JSON](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-http)
- [gRPC](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-grpc)

먼저 해당 익스포터 패키지를 프로젝트 의존성으로 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-60" id="tab-60-1" checked /><label for="tab-60-1">HTTP/Proto</label>
<section>

```shell
npm install --save @opentelemetry/exporter-trace-otlp-proto \
  @opentelemetry/exporter-metrics-otlp-proto
```

</section>
<input type="radio" name="tabs-60" id="tab-60-2" /><label for="tab-60-2">HTTP/JSON</label>
<section>

```shell
npm install --save @opentelemetry/exporter-trace-otlp-http \
  @opentelemetry/exporter-metrics-otlp-http
```

</section>
<input type="radio" name="tabs-60" id="tab-60-3" /><label for="tab-60-3">gRPC</label>
<section>

```shell
npm install --save @opentelemetry/exporter-trace-otlp-grpc \
  @opentelemetry/exporter-metrics-otlp-grpc
```

</section>
</div>

## Node.js에서 사용하기

다음으로 익스포터가 OTLP 엔드포인트를 가리키도록 구성한다. 예를 들어 [시작하기](/docs/languages/js/getting-started/nodejs/)의 `instrumentation.ts` 파일(JavaScript를 사용하면 `instrumentation.js`)을 다음과 같이 고치면 트레이스와 메트릭을 OTLP(`http/protobuf`)로 내보낼 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-61" id="tab-61-1" checked /><label for="tab-61-1">TypeScript</label>
<section>

```ts
/*instrumentation.ts*/
import * as opentelemetry from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new OTLPTraceExporter({
    // 선택 사항 - 기본 url은 http://localhost:4318/v1/traces이다
    url: '<your-otlp-endpoint>/v1/traces',
    // 선택 사항 - 요청마다 함께 보낼 사용자 정의 헤더 모음이며 기본값은 비어 있다
    headers: {},
  }),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({
        url: '<your-otlp-endpoint>/v1/metrics', // url is optional and can be omitted - default is http://localhost:4318/v1/metrics
        headers: {}, // an optional object containing custom headers to be sent with each request
      }),
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
<input type="radio" name="tabs-61" id="tab-61-2" /><label for="tab-61-2">JavaScript</label>
<section>

```js
/*instrumentation.js*/
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const {
  OTLPTraceExporter,
} = require('@opentelemetry/exporter-trace-otlp-proto');
const {
  OTLPMetricExporter,
} = require('@opentelemetry/exporter-metrics-otlp-proto');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new OTLPTraceExporter({
    // 선택 사항 - 기본 url은 http://localhost:4318/v1/traces이다
    url: '<your-otlp-endpoint>/v1/traces',
    // 선택 사항 - 요청마다 함께 보낼 사용자 정의 헤더 모음이며 기본값은 비어 있다
    headers: {},
  }),
  metricReaders: [
    new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({
        url: '<your-otlp-endpoint>/v1/metrics', // url is optional and can be omitted - default is http://localhost:4318/v1/metrics
        headers: {}, // an optional object containing custom headers to be sent with each request
        concurrencyLimit: 1, // an optional limit on pending requests
      }),
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
</div>

## 브라우저에서 사용하기

브라우저 기반 애플리케이션에서 OTLP 익스포터를 사용할 때는 다음에 유의해야 한다.

1. gRPC로 내보내기는 지원하지 않는다
2. 웹사이트의 [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/)(CSP)가 내보내기를 차단할 수 있다
3. [Cross-Origin Resource Sharing](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)(CORS) 헤더가 내보내기 전송을 허용하지 않을 수 있다
4. 컬렉터를 공용 인터넷에 노출해야 할 수 있다

아래에서는 올바른 익스포터를 사용하는 방법, CSP와 CORS 헤더를 구성하는 방법, 컬렉터를 노출할 때 주의할 점을 설명한다.

### HTTP/JSON 또는 HTTP/protobuf로 OTLP 익스포터 사용하기

[gRPC를 사용하는 OpenTelemetry Collector Exporter](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-grpc)는 Node.js에서만 동작하므로, [HTTP/JSON을 사용하는 OpenTelemetry Collector Exporter](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-http) 또는 [HTTP/protobuf를 사용하는 OpenTelemetry Collector Exporter](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-proto)만 사용할 수 있다.

[HTTP/JSON을 사용하는 OpenTelemetry Collector Exporter](https://www.npmjs.com/package/@opentelemetry/exporter-trace-otlp-http)를 사용한다면 익스포터의 수신 측(컬렉터 또는 옵저버빌리티 백엔드)이 `http/json`을 받는지, 포트를 4318로 설정해 올바른 엔드포인트로 데이터를 내보내는지 확인한다.

### CSP 구성

웹사이트가 Content Security Policy(CSP)를 사용한다면 OTLP 엔드포인트의 도메인이 포함되어 있는지 확인한다. 컬렉터 엔드포인트가 `https://collector.example.com:4318/v1/traces`이면 다음 지시문을 추가한다.

```text
connect-src collector.example.com:4318/v1/traces
```

CSP에 OTLP 엔드포인트가 포함되어 있지 않으면 엔드포인트 요청이 CSP 지시문을 위반한다는 오류 메시지가 표시된다.

<a id="configure-cors-headers"></a>

### CORS 헤더 구성

웹사이트와 컬렉터가 서로 다른 출처에서 호스팅되면 브라우저가 컬렉터로 나가는 요청을 차단할 수 있다. Cross-Origin Resource Sharing(CORS)을 위한 특수 헤더를 구성해야 한다.

OpenTelemetry 컬렉터는 http 기반 리시버가 웹 브라우저의 트레이스를 받을 수 있도록 필요한 헤더를 추가하는 [기능](https://github.com/open-telemetry/opentelemetry-collector/blob/main/config/confighttp/README.md)을 제공한다.

```yaml
receivers:
  otlp:
    protocols:
      http:
        include_metadata: true
        cors:
          allowed_origins:
            - https://foo.bar.com
            - https://*.test.com
          allowed_headers:
            - Example-Header
          max_age: 7200
```

### 컬렉터를 안전하게 노출하기

웹 애플리케이션의 텔레메트리를 받으려면 최종 사용자의 브라우저가 컬렉터로 데이터를 보낼 수 있어야 한다. 웹 애플리케이션을 공용 인터넷에서 접근할 수 있다면 컬렉터도 누구나 접근할 수 있게 해야 한다.

컬렉터를 직접 노출하지 말고 앞에 리버스 프록시(NGINX, Apache HTTP Server 등)를 두기를 권장한다. 리버스 프록시는 SSL 오프로딩, 올바른 CORS 헤더 설정, 그 밖의 웹 애플리케이션 전용 기능을 처리할 수 있다.

아래는 널리 쓰는 NGINX 웹 서버를 시작하는 데 도움이 되는 구성이다.

```nginx
server {
    listen 80 default_server;
    server_name _;
    location / {
        # preflight 요청을 처리한다
        if ($request_method = 'OPTIONS') {
             add_header 'Access-Control-Max-Age' 1728000;
             add_header 'Access-Control-Allow-Origin' 'name.of.your.website.example.com' always;
             add_header 'Access-Control-Allow-Headers' 'Accept,Accept-Language,Content-Language,Content-Type' always;
             add_header 'Access-Control-Allow-Credentials' 'true' always;
             add_header 'Content-Type' 'text/plain charset=UTF-8';
             add_header 'Content-Length' 0;
             return 204;
        }

        add_header 'Access-Control-Allow-Origin' 'name.of.your.website.example.com' always;
        add_header 'Access-Control-Allow-Credentials' 'true' always;
        add_header 'Access-Control-Allow-Headers' 'Accept,Accept-Language,Content-Language,Content-Type' always;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_pass http://collector:4318;
    }
}
```

## 콘솔

개발 중에 계측을 디버깅하거나 값을 로컬에서 확인하려면 텔레메트리 데이터를
콘솔(stdout)에 쓰는 익스포터를 사용할 수 있다.

[시작하기](/docs/languages/js/getting-started/nodejs/)나 [수동 계측](/docs/languages/js/instrumentation/) 가이드를 따랐다면 콘솔 익스포터가 이미 설치되어 있다.

`ConsoleSpanExporter`는 [`@opentelemetry/sdk-trace`](https://www.npmjs.com/package/@opentelemetry/sdk-trace) 패키지에, `ConsoleMetricExporter`는 [`@opentelemetry/sdk-metrics`](https://www.npmjs.com/package/@opentelemetry/sdk-metrics) 패키지에 포함되어 있다.

<a id="jaeger"></a>

## Jaeger

<a id="jaeger-backend-setup"></a>

### 백엔드 설정

[Jaeger](https://www.jaegertracing.io/)는 트레이스 데이터를 받는 OTLP를
네이티브로 지원한다. 16686 포트에서 UI에 접속할 수 있고 4317, 4318 포트에서 OTLP가
활성화된 Jaeger를 도커 컨테이너로 실행할 수 있다.

```shell
docker run --rm \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

<a id="jaeger-usage"></a>

### 사용법

이제 안내에 따라 [OTLP 익스포터](#otlp-dependencies)를 설정한다.

<a id="prometheus"></a>

## 프로메테우스

메트릭 데이터를 [Prometheus](https://prometheus.io/)로 보내려면 다음 중 하나를
선택할 수 있다.

- [Prometheus의 OTLP 리시버를 활성화](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)하고
  [OTLP 익스포터](#otlp)를 사용한다(모범 사례). 또는
- Prometheus 익스포터를 사용한다. 이는 HTTP 서버를 시작해 메트릭을 수집하고 요청
  시 Prometheus 텍스트 형식으로 직렬화하는 `MetricReader`다.

<a id="prometheus-setup"></a>

### 백엔드 설정

Prometheus 서버 백엔드를 실행하고 메트릭 스크레이프를 시작하려면
[Prometheus 시작하기 가이드](https://prometheus.io/docs/prometheus/latest/getting_started/)를
참고한다.

OTLP 리시버를 활성화하려면
[OTLP 리시버 활성화를 위한 Prometheus 가이드](https://prometheus.io/docs/guides/opentelemetry/#enable-the-otlp-receiver)를
참고한다.

<a id="prometheus-dependencies"></a>

## 의존성

[익스포터 패키지](https://www.npmjs.com/package/@opentelemetry/exporter-prometheus)를 애플리케이션 의존성으로 설치한다.

```shell
npm install --save @opentelemetry/exporter-prometheus
```

익스포터를 사용해 Prometheus 백엔드로 데이터를 보내도록 OpenTelemetry 구성을 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-62" id="tab-62-1" checked /><label for="tab-62-1">TypeScript</label>
<section>

```ts
import * as opentelemetry from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';

const sdk = new opentelemetry.NodeSDK({
  metricReaders: [
    new PrometheusExporter({
      port: 9464, // optional - default is 9464
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
<input type="radio" name="tabs-62" id="tab-62-2" /><label for="tab-62-2">JavaScript</label>
<section>

```js
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { PeriodicExportingMetricReader } = require('@opentelemetry/sdk-metrics');
const sdk = new opentelemetry.NodeSDK({
  metricReaders: [
    new PrometheusExporter({
      port: 9464, // optional - default is 9464
    }),
  ],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
</div>

위와 같이 하면 <http://localhost:9464/metrics>에서 메트릭에 접근할 수 있다.
Prometheus나 Prometheus 리시버가 있는 OpenTelemetry 컬렉터가 이 엔드포인트에서
메트릭을 스크레이프할 수 있다.

## Zipkin

<a id="zipkin-setup"></a>

### 백엔드 설정

:::note
이미 Zipkin이나 Zipkin 호환 백엔드를 설정했다면 이 절을 건너뛰고 애플리케이션의
[Zipkin 익스포터 의존성](#zipkin-dependencies)을 설정해도 된다.
:::

다음 명령을 실행해 도커 컨테이너에서 [Zipkin](https://zipkin.io/)을 실행할 수
있다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

<a id="zipkin-dependencies"></a>

## 의존성

트레이스 데이터를 [Zipkin](https://zipkin.io/)으로 보내려면 `ZipkinExporter`를 사용한다.

[익스포터 패키지](https://www.npmjs.com/package/@opentelemetry/exporter-zipkin)를 애플리케이션 의존성으로 설치한다.

```shell
npm install --save @opentelemetry/exporter-zipkin
```

익스포터를 사용해 Zipkin 백엔드로 데이터를 보내도록 OpenTelemetry 구성을 수정한다.

<div class="otel-tabs">
<input type="radio" name="tabs-63" id="tab-63-1" checked /><label for="tab-63-1">TypeScript</label>
<section>

```ts
import * as opentelemetry from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { ZipkinExporter } from '@opentelemetry/exporter-zipkin';

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new ZipkinExporter({}),
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
<input type="radio" name="tabs-63" id="tab-63-2" /><label for="tab-63-2">JavaScript</label>
<section>

```js
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const { ZipkinExporter } = require('@opentelemetry/exporter-zipkin');

const sdk = new opentelemetry.NodeSDK({
  traceExporter: new ZipkinExporter({}),
  instrumentations: [getNodeAutoInstrumentations()],
});
```

</section>
</div>

## 사용자 정의 익스포터

마지막으로 직접 익스포터를 작성할 수도 있다. 자세한 내용은 [API 문서의 SpanExporter 인터페이스](https://open-telemetry.github.io/opentelemetry-js/interfaces/_opentelemetry_sdk-trace.SpanExporter.html)를 참고한다.

## 스팬과 로그 레코드의 배치 처리

OpenTelemetry SDK는 스팬을 하나씩("simple") 또는 배치로 내보낼 수 있는 기본 스팬
및 로그 레코드 프로세서 집합을 제공한다. 배치 처리를 권장하지만, 스팬이나 로그
레코드를 배치로 처리하지 않으려면 다음과 같이 simple 프로세서를 대신 사용할 수
있다.

<div class="otel-tabs">
<input type="radio" name="tabs-64" id="tab-64-1" checked /><label for="tab-64-1">TypeScript</label>
<section>

```ts
/*instrumentation.ts*/
import * as opentelemetry from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { SimpleSpanProcessor } from '@opentelemetry/sdk-trace';

const sdk = new opentelemetry.NodeSDK({
  spanProcessors: [new SimpleSpanProcessor({ exporter })],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
<input type="radio" name="tabs-64" id="tab-64-2" /><label for="tab-64-2">JavaScript</label>
<section>

```js
/*instrumentation.js*/
const opentelemetry = require('@opentelemetry/sdk-node');
const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');
const { SimpleSpanProcessor } = require('@opentelemetry/sdk-trace');

const sdk = new opentelemetry.NodeSDK({
  spanProcessors: [new SimpleSpanProcessor({ exporter })],
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();
```

</section>
</div>
