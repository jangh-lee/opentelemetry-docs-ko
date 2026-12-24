---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [PHP 익스포터 목록](/ecosystem/registry/?component=exporter&language=php)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry PHP 익스포터와 설정 방법을 다룬다.

:::note
[제로 코드 계측](/docs/zero-code/php/)을 사용한다면 [익스포터를 설정하는 제로 코드 구성](/docs/zero-code/php/auto/#configuration)으로 익스포터를 설정할 수 있다.
:::

## OTLP

트레이스 데이터를 OTLP 엔드포인트([컬렉터](/docs/collector/)나 Jaeger 등)로 보내려면 `open-telemetry/exporter-otlp` 패키지와 `psr/http-client-implementation`을 충족하는 HTTP 클라이언트가 필요하다.

```shell
composer require \
  open-telemetry/exporter-otlp \
  php-http/guzzle7-adapter
```

[gRPC](https://grpc.io/) 익스포터를 사용하려면 `open-telemetry/transport-grpc` 패키지와 `grpc` 익스텐션도 설치해야 한다.

```shell
pecl install grpc
composer require open-telemetry/transport-grpc
```

다음으로 OTLP 엔드포인트로 익스포터를 구성한다. 예를 들면 다음과 같다.

<div class="otel-tabs">
<input type="radio" name="tabs-111" id="tab-111-1" checked /><label for="tab-111-1">gRPC</label>
<section>

```php
<?php

require __DIR__ . '/vendor/autoload.php';

use OpenTelemetry\API\Signals;
use OpenTelemetry\Contrib\Grpc\GrpcTransportFactory;
use OpenTelemetry\Contrib\Otlp\OtlpUtil;
use OpenTelemetry\Contrib\Otlp\SpanExporter;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;

$transport = (new GrpcTransportFactory())->create('http://jaeger:4317' . OtlpUtil::method(Signals::TRACE));
$exporter = new SpanExporter($transport);

$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor($exporter)
);
```

</section>
<input type="radio" name="tabs-111" id="tab-111-2" /><label for="tab-111-2">protobuf</label>
<section>

```php
<?php

require __DIR__ . '/vendor/autoload.php';

use OpenTelemetry\Contrib\Otlp\OtlpHttpTransportFactory;
use OpenTelemetry\Contrib\Otlp\SpanExporter;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;

$transport = (new OtlpHttpTransportFactory())->create('http://jaeger:4318/v1/traces', 'application/x-protobuf');
$exporter = new SpanExporter($transport);

$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor($exporter)
);
```

</section>
<input type="radio" name="tabs-111" id="tab-111-3" /><label for="tab-111-3">JSON</label>
<section>

```php
<?php

require __DIR__ . '/vendor/autoload.php';

use OpenTelemetry\Contrib\Otlp\OtlpHttpTransportFactory;
use OpenTelemetry\Contrib\Otlp\SpanExporter;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;

$transport = (new OtlpHttpTransportFactory())->create('http://jaeger:4318/v1/traces', 'application/json');
$exporter = new SpanExporter($transport);

$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor($exporter)
);
$tracer = $tracerProvider->getTracer('io.opentelemetry.contrib.php');
$tracer->spanBuilder('example')->startSpan()->end();
```

</section>
<input type="radio" name="tabs-111" id="tab-111-4" /><label for="tab-111-4">NDJSON</label>
<section>

```php
<?php

require __DIR__ . '/vendor/autoload.php';

use OpenTelemetry\Contrib\Otlp\OtlpHttpTransportFactory;
use OpenTelemetry\Contrib\Otlp\SpanExporter;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;

$transport = (new OtlpHttpTransportFactory())->create('http://jaeger:4318/v1/traces', 'application/x-ndjson');
$exporter = new SpanExporter($transport);

$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor($exporter)
);
$tracer = $tracerProvider->getTracer('io.opentelemetry.contrib.php');
$tracer->spanBuilder('example')->startSpan()->end();
```

</section>
</div>

그런 다음 다음 코드를 덧붙여 스팬을 생성한다.

```php
$tracer = $tracerProvider->getTracer('io.opentelemetry.contrib.php');
$tracer
  ->spanBuilder('example')
  ->startSpan()
  ->end();
```

위 예제를 시험해 보려면 도커 컨테이너에서 [Jaeger](https://www.jaegertracing.io/)를 실행하면 된다.

```shell
docker run -d --name jaeger \
  -p 5778:5778 \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

## Zipkin

[Zipkin](https://zipkin.io/)으로 트레이스를 시각화한다면 먼저 설정해야 한다. 도커 컨테이너로 로컬에서 실행하는 방법은 다음과 같다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

익스포터 패키지를 애플리케이션 의존성으로 설치한다.

```shell
composer require open-telemetry/exporter-zipkin
```

Zipkin 익스포터를 사용해 Zipkin 백엔드로 데이터를 보내도록 예제를 수정한다.

```php
$transport = \OpenTelemetry\SDK\Common\Export\Http\PsrTransportFactory::discover()
    ->create('http://zipkin:9411/api/v2/spans', 'application/json');
$zipkinExporter = new ZipkinExporter($transport);
$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor($zipkinExporter)
);
$tracer = $tracerProvider->getTracer('io.opentelemetry.contrib.php');
```

## 내보내기 지연 최소화

대부분의 PHP 런타임은 동기 방식이며 블로킹한다. 텔레메트리 데이터를 보내면 사용자가 HTTP 응답을 받는 것이 [지연될 수 있다](/docs/specs/otel/performance/#shutdown-and-explicit-flushing-could-block).

`fastcgi`를 사용한다면 사용자 응답을 보낸 뒤 `fastcgi_finish_request()`를 호출할 수 있다. 그러면 텔레메트리 데이터 전송이 지연되어도 요청 처리가 막히지 않는다.

특히 외부 백엔드나 클라우드 기반 백엔드로 텔레메트리 데이터를 느리게 전송하는 영향을 최소화하려면, [OpenTelemetry 컬렉터](/docs/collector/)를 [에이전트](/docs/collector/deploy/agent/)로 사용하는 것을 고려한다. 에이전트는 텔레메트리 데이터를 빠르게 받아 둔 뒤 배치로 백엔드에 보낼 수 있다.
