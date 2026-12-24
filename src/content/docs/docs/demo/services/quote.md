---
title: Quote 서비스
sidebar:
  label: Quote
---

이 서비스는 배송할 품목 수를 바탕으로 배송비를 계산한다. quote 서비스는 Shipping 서비스가 HTTP로 호출한다.

Quote 서비스는 Slim 프레임워크와, 의존성 주입(Dependency Injection)을 관리하는 php-di로 구현한다.

다른 프레임워크를 사용하면 PHP 계측 방법이 다를 수 있다.

[Quote 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/quote/)

## 트레이스

### 트레이싱 초기화하기

이 데모에서 OpenTelemetry SDK는 composer 오토로딩의 일부로 수행되는 SDK 오토로딩 과정에서 자동으로 생성된다.

이 기능은 환경 변수 `OTEL_PHP_AUTOLOAD_ENABLED=true`를 설정해 활성화한다.

```php
require __DIR__ . '/../vendor/autoload.php';
```

`Tracer`를 생성하거나 가져오는 방법은 여러 가지다. 이 예시에서는 위에서 SDK 오토로딩의 일부로 초기화한 전역 트레이서 프로바이더에서 가져온다.

```php
$tracer = Globals::tracerProvider()->getTracer('manual-instrumentation');
```

### 스팬 직접 생성하기

스팬은 `Tracer`로 직접 생성할 수 있다. 이렇게 만든 스팬은 기본적으로 현재 실행 컨텍스트의 활성 스팬의 자식이 된다.

```php
$span = Globals::tracerProvider()
    ->getTracer('manual-instrumentation')
    ->spanBuilder('calculate-quote')
    ->setSpanKind(SpanKind::KIND_INTERNAL)
    ->startSpan();
/* calculate quote */
$span->end();
```

### 스팬 속성 추가하기

`OpenTelemetry\API\Trace\Span`을 사용해 현재 스팬을 가져올 수 있다.

```php
$span = Span::getCurrent();
```

스팬에 속성을 추가하려면 스팬 객체의 `setAttribute`를 사용한다. `calculateQuote` 함수에서는 `childSpan`에 속성 2개를 추가한다.

```php
$childSpan->setAttribute('app.quote.items.count', $numberOfItems);
$childSpan->setAttribute('app.quote.cost.total', $quote);
```

### 스팬 이벤트 추가하기

스팬 이벤트를 추가하려면 스팬 객체의 `addEvent`를 사용한다. `getquote` 라우트에서 스팬 이벤트를 추가한다. 일부 이벤트에는 추가 속성이 있고, 일부에는 없다.

속성 없이 스팬 이벤트를 추가하는 예시는 다음과 같다.

```php
$span->addEvent('Received get quote request, processing it');
```

추가 속성과 함께 스팬 이벤트를 추가하는 예시는 다음과 같다.

```php
$span->addEvent('Quote processed, response sent back', [
    'app.quote.cost.total' => $payload
]);
```

## 메트릭

이 데모에서는 배치 트레이스 프로세서와 로그 프로세서가 메트릭을 생성한다. 이 메트릭은 내보낸 스팬이나 로그 수, 큐 한도, 큐 사용량 같은 프로세서의 내부 상태를 나타낸다.

환경 변수 `OTEL_PHP_INTERNAL_METRICS_ENABLED`를 `true`로 설정하면 메트릭을 활성화할 수 있다.

생성한 견적 수를 세는 수동 메트릭도 생성하며, 여기에는 품목 수 속성이 포함된다.

카운터는 전역으로 구성한 Meter Provider에서 생성하며, 견적을 생성할 때마다 증가한다.

```php
static $counter;
$counter ??= Globals::meterProvider()
    ->getMeter('quotes')
    ->createCounter('quotes', 'quotes', 'number of quotes calculated');
$counter->add(1, ['number_of_items' => $numberOfItems]);
```

메트릭은 누적되며 `OTEL_METRIC_EXPORT_INTERVAL`에 설정한 값에 따라 주기적으로 내보낸다.

## 로그

quote 서비스는 견적을 계산한 뒤 로그 메시지를 남긴다. Monolog 로깅 패키지는 Monolog 로그를 OpenTelemetry 형식으로 변환하는 [로그 브리지](/docs/concepts/signals/logs/#log-appender--bridge)로 구성되어 있다. 이 로거로 보낸 로그는 전역으로 구성한 OpenTelemetry 로거를 통해 내보내진다.
