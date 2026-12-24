---
title: 전파
description: PHP API의 컨텍스트 전파
---

컨텍스트 전파를 사용하면 [시그널](/docs/concepts/signals/)이 어디에서 생성되었는지와 관계없이 서로 연관 지을 수 있다. 컨텍스트 전파는 트레이싱에만 국한되지 않지만, 이를 통해 [트레이스](/docs/concepts/signals/traces/)는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반에 걸쳐 시스템의 인과 정보를 구축할 수 있다.

대부분의 유스케이스에서는 OpenTelemetry를 네이티브로 지원하는 라이브러리나 [계측 라이브러리](/docs/languages/php/libraries/)가 서비스 간 트레이스 컨텍스트를 자동으로 전파한다. 컨텍스트를 직접 전파해야 하는 경우는 드물다.

자세한 내용은 [컨텍스트 전파](/docs/concepts/context-propagation/)를 참고한다.

전파(propagation)는 서비스와 프로세스 사이에서 데이터를 옮기는 메커니즘이다. 트레이싱에만 국한되지 않지만, 전파를 통해 트레이스는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반의 시스템 인과 정보를 만들 수 있다.

OpenTelemetry는 [W3C Trace Context](https://www.w3.org/TR/trace-context/) HTTP 헤더를 사용해 원격 서비스로 컨텍스트를 전파하는 텍스트 기반 방식을 제공한다.

## 자동 컨텍스트 전파

가장 널리 쓰이는 일부 프레임워크, 라이브러리, PHP 익스텐션에는 자동 계측이 있다. 그중 상당수는 들어오는 요청이나 나가는 요청(또는 둘 다)의 컨텍스트 전파를 수행하며, [레지스트리](/ecosystem/registry/?language=php&component=instrumentation)나 [Packagist](https://packagist.org/packages/open-telemetry/)에서 찾을 수 있다.

:::note
컨텍스트는 자동 계측이나 계측 라이브러리를 사용해 전파한다. 직접 전파할 수도 있지만 PHP 자동 계측과 계측 라이브러리는 충분히 검증되었고 사용하기도 더 쉽다.
:::

### 들어오는 요청

컨텍스트 전파는 여러 방법으로 자동 처리할 수 있다.

- 지원되는 PHP 프레임워크(예: Laravel, Symfony, Slim)를 해당 자동 계측
  패키지와 함께 사용한다
- 코드에서 [PSR-15](https://www.php-fig.org/psr/psr-15/)
  `RequestHandlerInterface`를 구현하고 해당 자동 계측 패키지를 함께
  사용한다
- 실험적 기능인 [auto root span](/docs/languages/php/sdk/#configuration)을 사용한다

### 나가는 요청

HTTP 클라이언트와 인터페이스용 자동 계측 패키지는 나가는 HTTP 요청에 W3C tracecontext 헤더를 자동으로 주입한다.

<a id="manual-context-propagation"></a>

## 수동 컨텍스트 전파

경우에 따라서는 계측 라이브러리로 컨텍스트를 전파할 수 없다. 서비스 간 통신에 사용하는 라이브러리에 맞는 계측 라이브러리가 없을 수 있다. 또는 계측 라이브러리가 있더라도 충족할 수 없는 요구 사항이 있을 수 있다.

컨텍스트를 직접 전파해야 할 때는 컨텍스트 API를 사용한다.

다음 코드 조각은 나가는 HTTP 요청의 예시다.

```php
$request = new Request('GET', 'http://localhost:8080/resource');
$outgoing = $tracer->spanBuilder('/resource')->setSpanKind(SpanKind::CLIENT)->startSpan();
$outgoing->setAttribute(TraceAttributes::HTTP_METHOD, $request->getMethod());
$outgoing->setAttribute(TraceAttributes::HTTP_URL, (string) $request->getUri());

$carrier = [];
TraceContextPropagator::getInstance()->inject($carrier);
foreach ($carrier as $name => $value) {
    $request = $request->withAddedHeader($name, $value);
}
try {
    $response = $client->send($request);
} finally {
    $outgoing->end();
}
```

마찬가지로 텍스트 기반 방식을 사용해 들어오는 요청에서 W3C Trace Context를 읽는다. 다음은 들어오는 HTTP 요청을 처리하는 예시다.

```php
$request = ServerRequestCreator::createFromGlobals();
$context = TraceContextPropagator::getInstance()->extract($request->getHeaders());
$root = $tracer->spanBuilder('HTTP ' . $request->getMethod())
    ->setStartTimestamp((int) ($request->getServerParams()['REQUEST_TIME_FLOAT'] * 1e9))
    ->setParent($context)
    ->setSpanKind(SpanKind::KIND_SERVER)
    ->startSpan();
$scope = $root->activate();
try {
    /* do stuff */
} finally {
    $root->end();
    $scope->detach();
}
```

## 다음 단계

전파에 관한 자세한 내용은 [Propagators API 명세](/docs/specs/otel/context/api-propagators/)를 참고한다.
