---
title: 계측
description: OpenTelemetry PHP의 수동 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

<a id="example-app"></a>

## 예제 앱 준비

이 안내에서는 PHP 코드를 계측하는 방법을 익힐 수 있도록 [시작하기](/docs/languages/php/getting-started/)의 예시 앱을 수정한 버전을 사용한다.

직접 만든 앱이나 라이브러리를 계측하려면 안내를 따르면서 과정을 자신의 코드에 맞게 조정한다.

<a id="example-app-dependencies"></a>

### 의존성

빈 디렉터리에서 다음 내용으로 최소한의 `composer.json` 파일을 초기화한다.

```shell
composer init \
  --no-interaction \
  --require slim/slim:"^4" \
  --require slim/psr7:"^1" \
  --require monolog/monolog:"^3"
composer update
```

### HTTP 서버 만들고 실행하기

라이브러리 계측과 독립 실행 앱 계측의 차이를 분명히 보이기 위해 주사위 굴리기를
라이브러리 파일로 분리하고, 앱 파일에서 이를 의존성으로 가져온다.

`dice.php`라는 라이브러리 파일을 만들고 다음 코드를 추가한다.

```php
<?php
class Dice {

    private $tracer;

    function __construct() {
    }

    public function roll($rolls) {
        $result = [];
        for ($i = 0; $i < $rolls; $i++) {
            $result[] = $this->rollOnce();
        }
        return $result;
    }

    private function rollOnce() {
      $result = random_int(1, 6);
      return $result;
    }
}
```

`index.php`라는 앱 파일을 만들고 다음 코드를 추가한다.

```php
<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Log\LogLevel;
use Slim\Factory\AppFactory;
use Monolog\Logger;
use Monolog\Level;
use Monolog\Handler\StreamHandler;

require __DIR__ . '/vendor/autoload.php';

require('dice.php');

$logger = new Logger('dice-server');
$logger->pushHandler(new StreamHandler('php://stdout', Level::INFO));

$app = AppFactory::create();

$dice = new Dice();

$app->get('/rolldice', function (Request $request, Response $response) use ($logger, $dice) {
    $params = $request->getQueryParams();
    if(isset($params['rolls'])) {
        $result = $dice->roll($params['rolls']);
        if (isset($params['player'])) {
          $logger->info("A player is rolling the dice.", ['player' => $params['player'], 'result' => $result]);
        } else {
          $logger->info("Anonymous player is rolling the dice.", ['result' => $result]);
        }
        $response->getBody()->write(json_encode($result));
    } else {
        $response->withStatus(400)->getBody()->write("Please enter a number of rolls");
    }
    return $response;
});

$app->run();
```

동작하는지 확인하려면 다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서 <http://localhost:8080/rolldice?rolls=12>를 연다.

```shell
php -S localhost:8080
```

## 계측 설정

### 의존성

OpenTelemetry API 패키지를 설치한다.

```shell
composer require open-telemetry/api open-telemetry/sem-conv
```

<a id="initialize-the-sdk"></a>

### SDK 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

PHP용 OpenTelemetry SDK를 사용하려면 `psr/http-client-implementation`과 `psr/http-factory-implementation` 의존성을 충족하는 패키지가 필요하다. 여기서는 둘 다 제공하는 Guzzle을 사용한다.

```sh
composer require guzzlehttp/guzzle
```

이제 OpenTelemetry SDK와 OTLP 익스포터를 설치할 수 있다.

```sh
composer require \
  open-telemetry/sdk \
  open-telemetry/exporter-otlp
```

애플리케이션 개발자라면 애플리케이션에서 가능한 한 이른 시점에 `OpenTelemetry SDK` 인스턴스를 구성해야 한다. 여기서는 `Sdk::builder()` 메서드를 사용하고 프로바이더를 전역으로 등록한다.

프로바이더는 `TracerProvider::builder()`, `LoggerProvider::builder()`, `MeterProvider::builder()` 메서드를 사용해 만들 수 있다.

[예시 앱](#example-app)의 경우 다음 내용으로 `instrumentation.php`라는 파일을 만든다.

```php
<?php

use OpenTelemetry\API\Globals;
use OpenTelemetry\API\Logs\EventLogger;
use OpenTelemetry\API\Logs\LogRecord;
use OpenTelemetry\API\Trace\Propagation\TraceContextPropagator;
use OpenTelemetry\Contrib\Otlp\LogsExporter;
use OpenTelemetry\Contrib\Otlp\MetricExporter;
use OpenTelemetry\Contrib\Otlp\SpanExporter;
use OpenTelemetry\SDK\Common\Attribute\Attributes;
use OpenTelemetry\SDK\Common\Export\Stream\StreamTransportFactory;
use OpenTelemetry\SDK\Logs\LoggerProvider;
use OpenTelemetry\SDK\Logs\Processor\SimpleLogRecordProcessor;
use OpenTelemetry\SDK\Metrics\MeterProvider;
use OpenTelemetry\SDK\Metrics\MetricReader\ExportingReader;
use OpenTelemetry\SDK\Resource\ResourceInfo;
use OpenTelemetry\SDK\Resource\ResourceInfoFactory;
use OpenTelemetry\SDK\Sdk;
use OpenTelemetry\SDK\Trace\Sampler\AlwaysOnSampler;
use OpenTelemetry\SDK\Trace\Sampler\ParentBased;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;
use OpenTelemetry\SemConv\Attributes\ServiceAttributes;
use OpenTelemetry\SemConv\Incubating\Attributes\DeploymentIncubatingAttributes;
use OpenTelemetry\SemConv\Incubating\Attributes\ServiceIncubatingAttributes;

require 'vendor/autoload.php';

$resource = ResourceInfoFactory::emptyResource()->merge(ResourceInfo::create(Attributes::create([
    ServiceIncubatingAttributes::SERVICE_NAMESPACE => 'demo',
    ServiceAttributes::SERVICE_NAME => 'test-application',
    ServiceAttributes::SERVICE_VERSION => '0.1',
    DeploymentIncubatingAttributes::DEPLOYMENT_ENVIRONMENT_NAME => 'development',
])));
$spanExporter = new SpanExporter(
    (new StreamTransportFactory())->create('php://stdout', 'application/json')
);

$logExporter = new LogsExporter(
    (new StreamTransportFactory())->create('php://stdout', 'application/json')
);

$reader = new ExportingReader(
    new MetricExporter(
        (new StreamTransportFactory())->create('php://stdout', 'application/json')
    )
);

$meterProvider = MeterProvider::builder()
    ->setResource($resource)
    ->addReader($reader)
    ->build();

$tracerProvider = TracerProvider::builder()
    ->addSpanProcessor(
        new SimpleSpanProcessor($spanExporter)
    )
    ->setResource($resource)
    ->setSampler(new ParentBased(new AlwaysOnSampler()))
    ->build();

$loggerProvider = LoggerProvider::builder()
    ->setResource($resource)
    ->addLogRecordProcessor(
        new SimpleLogRecordProcessor($logExporter)
    )
    ->build();

Sdk::builder()
    ->setTracerProvider($tracerProvider)
    ->setMeterProvider($meterProvider)
    ->setLoggerProvider($loggerProvider)
    ->setPropagator(TraceContextPropagator::getInstance())
    ->setAutoShutdown(true)
    ->buildAndRegisterGlobal();
```

애플리케이션 파일 `index.php` 맨 위에 이 코드를 포함한다.

```php
<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Log\LogLevel;
use Slim\Factory\AppFactory;
use Monolog\Logger;
use Monolog\Handler\StreamHandler;

require __DIR__ . '/vendor/autoload.php';

require('dice.php');
require('instrumentation.php');

// ...
```

이 예시는 디버깅과 로컬 개발을 위해 텔레메트리를 콘솔로 내보낸다. 수동 계측 설정을 마친 뒤에는 [앱의 텔레메트리 데이터를 내보낼](/docs/languages/php/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내야 한다.

이 예시에서는 SDK의 필수 기본 속성인 `service.name`도 설정한다. 이 속성에는 서비스의 논리적 이름이 담긴다. 또한 선택 사항이지만 적극 권장되는 `service.version` 속성도 설정하며, 여기에는 서비스 API 또는 구현의 버전이 담긴다.

리소스 속성을 설정하는 다른 방법도 있다. 자세한 내용은 [리소스](/docs/languages/php/resources/)를 참고한다.

#### 전역 프로바이더

이어지는 예시에서는 대부분 `OpenTelemetry\API\Globals`를 통해 전역으로 등록된 프로바이더를 가져온다.

```php
$tracerProvider = \OpenTelemetry\API\Globals::tracerProvider();
$meterProvider = \OpenTelemetry\API\Globals::meterProvider();
$loggerProvider = \OpenTelemetry\API\Globals::loggerProvider();
```

#### 종료

PHP 프로세스가 끝날 때 각 프로바이더의 `shutdown()` 메서드를 실행해 대기열에 쌓인 텔레메트리를 플러시하는 것이 중요하다. 위 예시에서는 `setAutoShutdown(true)`로 이를 처리했다.

`ShutdownHandler`를 사용해 각 프로바이더의 종료 함수를 PHP 종료 과정의 일부로 등록할 수도 있다.

```php
\OpenTelemetry\SDK\Common\Util\ShutdownHandler::register([$tracerProvider, 'shutdown']);
\OpenTelemetry\SDK\Common\Util\ShutdownHandler::register([$meterProvider, 'shutdown']);
\OpenTelemetry\SDK\Common\Util\ShutdownHandler::register([$loggerProvider, 'shutdown']);
```

## 트레이스

### 트레이싱 초기화

:::note[라이브러리를 계측하는 경우에는 **이 단계를 건너뛴다**.]

:::

앱에서 [트레이싱](/docs/concepts/signals/traces/)을 활성화하려면
[`Tracer`](/docs/concepts/signals/traces/#tracer)를 만들 수 있게 해 주는
[`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)가 초기화되어
있어야 한다.

`TracerProvider`를 만들지 않으면 OpenTelemetry 트레이싱 API는 아무 작업도 하지
않는(no-op) 구현을 사용하므로 데이터가 생성되지 않는다.

위의 [SDK 초기화](#initialize-the-sdk) 안내를 따랐다면 `TracerProvider`가 이미 설정되어 있다. [트레이서 가져오기](#acquiring-a-tracer)로 넘어가면 된다.

<a id="acquiring-a-tracer"></a>

### 트레이서 얻기

애플리케이션에서 수동 트레이싱 코드를 작성하는 모든 곳에서 `getTracer`를 호출해 트레이서를 가져와야 한다. 예를 들면 다음과 같다.

```php
$tracerProvider = Globals::tracerProvider();
$tracer = $tracerProvider->getTracer(
  'instrumentation-scope-name', //name (required)
  'instrumentation-scope-version', //version
  'http://example.com/my-schema', //schema url
  ['foo' => 'bar'] //attributes
);
```

`instrumentation-scope-name`과 `instrumentation-scope-version` 값은 패키지, 모듈, 클래스 이름처럼 [계측 범위(instrumentation scope)](/docs/concepts/instrumentation-scope/)를 고유하게 식별해야 한다. 이름은 필수이며, 버전은 선택 사항이지만 지정하기를 권장한다.

일반적으로 `tracer` 인스턴스를 앱의 다른 부분에 export하기보다 필요할 때 앱에서 `getTracer`를 호출하기를 권장한다. 이렇게 하면 다른 필수 의존성이 얽혔을 때 생기는 까다로운 애플리케이션 로드 문제를 피하는 데 도움이 된다.

[예제 앱](#example-app)에서는 알맞은 계측 범위로 트레이서를 가져올 수 있는 곳이 두 군데이다.

첫째, _애플리케이션 파일_ `index.php`에서는 다음과 같이 한다.

```php
<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Log\LogLevel;
use Slim\Factory\AppFactory;
use Monolog\Logger;
use Monolog\Handler\StreamHandler;
use OpenTelemetry\API\Globals;

require __DIR__ . '/vendor/autoload.php';

require('dice.php');
require('instrumentation.php');

$tracerProvider = Globals::tracerProvider();
$tracer = $tracerProvider->getTracer(
  'dice-server',
  '0.1.0',
  'https://opentelemetry.io/schemas/1.24.0'
);

$logger = new Logger('dice-server');
$logger->pushHandler(new StreamHandler('php://stdout', Logger::INFO));

$app = AppFactory::create();

$dice = new Dice();

$app->get('/rolldice', function (Request $request, Response $response) use ($logger, $dice, $tracer) {
// ...
}
```

둘째, _라이브러리 파일_ `dice.php`에서는 다음과 같이 한다.

```php
<?php
use OpenTelemetry\API\Globals;
use OpenTelemetry\SemConv\TraceAttributes;

class Dice {

    private $tracer;

    function __construct() {
        $tracerProvider = Globals::tracerProvider();
        $this->tracer = $tracerProvider->getTracer(
          'dice-lib',
          '0.1.0',
          'https://opentelemetry.io/schemas/1.24.0'
        );
    }

    public function roll($rolls) {
        $result = [];
        for ($i = 0; $i < $rolls; $i++) {
            $result[] = $this->rollOnce();
        }
        return $result;
    }

    private function rollOnce() {
      $result = random_int(1, 6);
      return $result;
    }
}
```

### 스팬 만들기

[트레이서](/docs/concepts/signals/traces/#tracer)를 초기화했으니 이제 [스팬](/docs/concepts/signals/traces/#spans)을 생성할 수 있다.

아래 코드는 스팬을 만드는 방법을 보여준다.

```php
<?php
public function roll($rolls) {
    $span = $this->tracer->spanBuilder("rollTheDice")->startSpan();
    $result = [];
    for ($i = 0; $i < $rolls; $i++) {
        $result[] = $this->rollOnce();
    }
    $span->end();
    return $result;
}
```

스팬은 반드시 `end()`해야 한다. 그러지 않으면 내보내지지 않는다.

여기까지 [예시 앱](#example-app)으로 안내를 따라왔다면 위 코드를 라이브러리 파일 `dice.php`에 복사하면 된다. 이제 앱에서 내보낸 스팬을 볼 수 있다.

다음과 같이 앱을 시작한 뒤 브라우저나 `curl`로 <http://localhost:8080/rolldice?rolls=12>에 접속해 요청을 보낸다.

```sh
php -S localhost:8080
```

잠시 후 `SpanExporter`가 콘솔에 출력한 스팬이 다음과 비슷하게 보인다.

```json
{
  "resourceSpans": [
    {
      "resource": {
        "attributes": [
          {
            "key": "service.namespace",
            "value": {
              "stringValue": "demo"
            }
          },
          {
            "key": "service.name",
            "value": {
              "stringValue": "test-application"
            }
          },
          {
            "key": "service.version",
            "value": {
              "stringValue": "0.1"
            }
          },
          {
            "key": "deployment.environment",
            "value": {
              "stringValue": "development"
            }
          }
        ]
      },
      "scopeSpans": [
        {
          "scope": {
            "name": "dice-lib",
            "version": "0.1.0"
          },
          "spans": [
            {
              "traceId": "007a1e7a89f21f98b600d288b7d65390",
              "spanId": "c32797fc72c252d2",
              "flags": 1,
              "name": "rollTheDice",
              "kind": 1,
              "startTimeUnixNano": "1706111239077485365",
              "endTimeUnixNano": "1706111239077735657",
              "status": {}
            }
          ],
          "schemaUrl": "https://opentelemetry.io/schemas/1.24.0"
        }
      ]
    }
  ]
}
```

### 중첩 스팬 만들기

중첩 [스팬](/docs/concepts/signals/traces/#spans)을 사용하면 본질적으로 중첩된
작업을 추적할 수 있다. 예를 들어 아래의 `rollOnce()` 함수는 중첩된 작업을 나타낸다.
다음 샘플은 `rollOnce()`를 추적하는 중첩 스팬을 만든다.

```php
private function rollOnce() {
    $parent = OpenTelemetry\API\Trace\Span::getCurrent();
    $scope = $parent->activate();
    try {
        $span = $this->tracer->spanBuilder("rollTheDice")->startSpan();
        $result = random_int(1, 6);
        $span->end();
    } finally {
        $scope->detach();
    }
    return $result;
}
```

스코프를 활성화했다면 _반드시_ 활성 스코프를 `detach`해야 한다.

### 현재 스팬 가져오기

위 예시에서는 다음 메서드로 현재 스팬을 가져왔다.

```php
$span = OpenTelemetry\API\Trace\Span::getCurrent();
```

### 컨텍스트에서 스팬 가져오기

활성 스팬이 아닐 수도 있는 특정 컨텍스트에서 [스팬](/docs/concepts/signals/traces/#spans)을 가져오는 것도 유용할 수 있다.

```php
$span = OpenTelemetry\API\Trace\Span::fromContext($context);
```

<a id="span-attributes"></a>

### 스팬 속성

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 [`Span`](/docs/concepts/signals/traces/#spans)에 키/값 쌍을 붙여, 추적 중인 현재 작업의 정보를 더 담을 수 있다.

```php
private function rollOnce() {
    $parent = OpenTelemetry\API\Trace\Span::getCurrent();
    $scope = $parent->activate();
    try {
        $span = $this->tracer->spanBuilder("rollTheDice")->startSpan();
        $result = random_int(1, 6);
        $span->setAttribute('dicelib.rolled', $result);
        $span->end();
    } finally {
        $scope->detach();
    }
    return $result;
}
```

#### 시맨틱 속성

HTTP나 데이터베이스 호출처럼 잘 알려진 프로토콜의 작업을 나타내는 스팬에는 시맨틱 컨벤션이 있다. 이런 스팬의 시맨틱 컨벤션은 명세의 [트레이스 시맨틱 컨벤션](/docs/specs/semconv/general/trace/)에 정의되어 있다. 이 가이드의 간단한 예제에서는 소스 코드 속성을 사용할 수 있다.

먼저 시맨틱 컨벤션을 애플리케이션 의존성으로 추가한다.

```shell
composer require open-telemetry/sem-conv
```

파일 맨 위에 다음을 추가한다.

```php
use OpenTelemetry\SemConv\Attributes\CodeAttributes;
```

마지막으로 시맨틱 속성을 포함하도록 파일을 수정한다.

```php
$span->setAttribute(CodeAttributes::CODE_FUNCTION_NAME, 'rollOnce');
$span->setAttribute(CodeAttributes::CODE_FILE_PATH, __FILE__);
```

### 이벤트가 있는 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)에는 이름이 있는 이벤트([스팬 이벤트](/docs/concepts/signals/traces/#span-events))를 붙일 수 있다. 이벤트는 0개 이상의 [스팬 속성](#span-attributes)을 담을 수 있고, 각 속성은 타임스탬프와 자동으로 짝지어지는 key:value 맵이다.

```php
$span->addEvent("Init");
...
$span->addEvent("End");
```

```php
$eventAttributes = Attributes::create([
    "operation" => "calculate-pi",
    "result" => 3.14159,
]);
$span->addEvent("End Computation", $eventAttributes);
```

### 링크가 있는 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)은
[스팬 링크](/docs/concepts/signals/traces/#span-links)를 통해 인과 관계가 있는 다른
스팬 0개 이상과 연결할 수 있다. 링크는 여러 시작 스팬이 하나의 스팬을 시작한 배치
작업을 표현하는 데 사용할 수 있으며, 각 시작 스팬은 배치에서 처리되는 들어온 항목
하나를 나타낸다.

```php
$span = $tracer->spanBuilder("span-with-links")
    ->addLink($parentSpan1->getContext())
    ->addLink($parentSpan2->getContext())
    ->addLink($parentSpan3->getContext())
    ->addLink($remoteSpanContext)
    ->startSpan();
```

원격 프로세스에서 컨텍스트를 읽는 방법은 [컨텍스트 전파](/docs/languages/php/propagation/)를 참고한다.

### 스팬 상태 설정과 예외 기록

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

예외가 발생하면 기록해 두는 것이 좋다.
[스팬 상태 설정](/docs/specs/otel/trace/api/#set-status)과 함께 하는 것을 권장한다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```php
$span = $tracer->spanBuilder("my-span")->startSpan();
try {
  // 실패할 수 있는 작업 수행
  throw new \Exception('uh-oh');
} catch (\Throwable $t) {
  $span->setStatus(\OpenTelemetry\API\Trace\StatusCode::STATUS_ERROR, "Something bad happened!");
  //This will capture things like the current stack trace in the span.
  $span->recordException($t, ['exception.escaped' => true]);
  throw $t;
} finally {
  $span->end();
}
```

### 스팬 프로세서

OpenTelemetry는 여러 가지 스팬 프로세서를 제공한다. `SimpleSpanProcessor`는 종료된 스팬을 즉시 익스포터로 전달하고, `BatchSpanProcessor`는 스팬을 배치로 묶어 주기적으로 보낸다.

```php
$tracerProvider = TracerProvider::builder()
  ->addSpanProcessor(new SimpleSpanProcessor(new ConsoleSpanExporterFactory()->create()))
  ->build();
```

### 전송 방식

모든 익스포터에는 텔레메트리 데이터 전송을 담당하는 `Transport`가 필요하다.

- `PsrTransport` - PSR-18 클라이언트를 사용해 HTTP로 데이터를 보낸다
- `StreamTransport` - 스트림을 사용해 데이터를 보낸다(예: 파일이나 `stdout`)
- `GrpcTransport` - gRPC를 사용해 protobuf로 인코딩한 데이터를 보낸다

### 익스포터(Exporter)

[익스포터](/docs/languages/php/exporters/)를 참고한다.

## 메트릭

OpenTelemetry로 애플리케이션에서 여러 종류의 메트릭을 측정하고 기록할 수 있으며, 이 메트릭은 OpenTelemetry 컬렉터(Collector) 같은 메트릭 서비스로 [푸시](/docs/specs/otel/metrics/sdk/#push-metric-exporter)할 수 있다.

- 카운터
- 비동기 카운터
- 히스토그램
- 비동기 게이지
- up/down 카운터
- 비동기 up/down 카운터

미터의 종류와 사용법은 [메트릭 개념](/docs/concepts/signals/metrics/) 문서에서 설명한다.

### 설정

먼저 `MeterProvider`를 만든다.

```php
<?php

use OpenTelemetry\SDK\Metrics\MetricExporter\ConsoleMetricExporterFactory;
use OpenTelemetry\SDK\Metrics\MeterProvider;
use OpenTelemetry\SDK\Metrics\MetricReader\ExportingReader;

require 'vendor/autoload.php';

$reader = new ExportingReader((new ConsoleMetricExporterFactory())->create());

$meterProvider = MeterProvider::builder()
    ->addReader($reader)
    ->build();
```

### 동기 미터

동기 미터는 데이터가 바뀔 때 직접 값을 갱신해야 한다.

```php
$up_down = $meterProvider
    ->getMeter('demo_meter')
    ->createUpDownCounter('queued', 'jobs', 'The number of jobs enqueued');
//jobs come in
$up_down->add(5);
//job completed
$up_down->add(-1);
//more jobs come in
$up_down->add(2);

$meterProvider->forceFlush();
```

동기 메트릭은 미터 프로바이더에서 `forceFlush()`나 `shutdown()`이 호출될 때 내보내진다.

<details>
<summary>출력 보기</summary>

```json
{
  "resourceMetrics": [
    {
      "resource": {},
      "scopeMetrics": [
        {
          "scope": { "name": "demo_meter" },
          "metrics": [
            {
              "name": "queued",
              "description": "The number of jobs enqueued",
              "unit": "jobs",
              "sum": {
                "dataPoints": [
                  {
                    "startTimeUnixNano": "1687332126443709851",
                    "timeUnixNano": "1687332126445544432",
                    "asInt": "6"
                  }
                ],
                "aggregationTemporality": "AGGREGATION_TEMPORALITY_DELTA"
              }
            }
          ]
        }
      ]
    }
  ]
}
```

</details>

### 비동기 미터

비동기 미터는 `ObservableGauge`처럼 `observable`하다. observable/비동기 미터를 등록할 때는 콜백 함수를 하나 이상 제공한다. 콜백 함수는 [주기적으로 내보내는 메트릭 리더](/docs/specs/otel/metrics/sdk/#periodic-exporting-metricreader)의 `collect()` 메서드가 호출될 때마다, 예를 들면 이벤트 루프 타이머에 따라 호출된다. 콜백은 미터의 현재 데이터를 반환하는 역할을 한다.

이 예시에서는 `$reader->collect()`가 실행될 때마다 콜백이 실행된다.

```php
$queue = [
    'job1',
    'job2',
    'job3',
];
$meterProvider
    ->getMeter('demo_meter')
    ->createObservableGauge('queued', 'jobs', 'The number of jobs enqueued')
    ->observe(static function (ObserverInterface $observer) use (&$queue): void {
        $observer->observe(count($queue));
    });
$reader->collect();
array_pop($queue);
$reader->collect();
```

<details>
<summary>출력 보기</summary>

```json
{"resourceMetrics":[{"resource":{},"scopeMetrics":[{"scope":{"name":"demo_meter"},"metrics":[{"name":"queued","description":"The number of jobs enqueued","unit":"jobs","gauge":{"dataPoints":[{"startTimeUnixNano":"1687331630161510994","timeUnixNano":"1687331630162989144","asInt":"3"}]}}]}]}]}
{"resourceMetrics":[{"resource":{},"scopeMetrics":[{"scope":{"name":"demo_meter"},"metrics":[{"name":"queued","description":"The number of jobs enqueued","unit":"jobs","gauge":{"dataPoints":[{"startTimeUnixNano":"1687331630161510994","timeUnixNano":"1687331631164759171","asInt":"2"}]}}]}]}]}
```

</details>

## 로그

로깅은 성숙하고 널리 자리 잡은 기능이므로 이 시그널에 대한 [OpenTelemetry의 접근 방식](/docs/concepts/signals/logs/)은 조금 다르다.

OpenTelemetry 로거는 직접 사용하도록 설계된 것이 아니라 기존 로깅 라이브러리에 통합해 쓰도록 설계되었다. 이 방식으로 애플리케이션 로그의 일부 또는 전부를 [컬렉터](/docs/collector/) 같은 OpenTelemetry 호환 서비스로 보낼지 선택할 수 있다.

### 설정

먼저 `LoggerProvider`를 만든다.

```php
<?php

use OpenTelemetry\API\Logs\EventLogger;
use OpenTelemetry\API\Logs\LogRecord;
use OpenTelemetry\Contrib\Otlp\LogsExporter;
use OpenTelemetry\SDK\Common\Export\Stream\StreamTransportFactory;
use OpenTelemetry\SDK\Logs\LoggerProvider;
use OpenTelemetry\SDK\Logs\Processor\SimpleLogRecordProcessor;
use OpenTelemetry\SDK\Resource\ResourceInfoFactory;

require 'vendor/autoload.php';

$exporter = new LogsExporter(
    (new StreamTransportFactory())->create('php://stdout', 'application/json')
);

$loggerProvider = LoggerProvider::builder()
    ->addLogRecordProcessor(new SimpleLogRecordProcessor($exporter))
    ->setResource(ResourceInfoFactory::emptyResource())
    ->build();
```

### 이벤트 로깅

`EventLogger`는 `Logger`를 사용해 로그 이벤트를 내보낼 수 있다.

```php
$logger = $loggerProvider->getLogger('demo', '1.0', 'http://schema.url', [/*attributes*/]);
$eventLogger = new EventLogger($logger, 'my-domain');
$record = (new LogRecord('hello world'))
    ->setSeverityText('INFO')
    ->setAttributes([/*attributes*/]);

$eventLogger->logEvent('foo', $record);
```

<details>
<summary>출력 예시 보기</summary>

```json
{
  "resourceLogs": [
    {
      "resource": {},
      "scopeLogs": [
        {
          "scope": {
            "name": "demo",
            "version": "1.0"
          },
          "logRecords": [
            {
              "observedTimeUnixNano": "1687496730010009088",
              "severityText": "INFO",
              "body": {
                "stringValue": "hello world"
              },
              "attributes": [
                {
                  "key": "event.name",
                  "value": {
                    "stringValue": "foo"
                  }
                },
                {
                  "key": "event.domain",
                  "value": {
                    "stringValue": "my-domain"
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

</details>

### 서드파티 로깅 라이브러리 통합

#### Monolog

[monolog 핸들러](https://packagist.org/packages/open-telemetry/opentelemetry-logger-monolog)를 사용하면 monolog 로그를 OpenTelemetry를 지원하는 리시버로 보낼 수 있다. 먼저 monolog 라이브러리와 핸들러를 설치한다.

```shell
composer require \
  monolog/monolog \
  open-telemetry/opentelemetry-logger-monolog
```

위의 로깅 예시에 이어서 작성한다.

```php
$handler = new \OpenTelemetry\Contrib\Logs\Monolog\Handler(
    $loggerProvider,
    \Psr\Log\LogLevel::ERROR,
);
$monolog = new \Monolog\Logger('example', [$handler]);

$monolog->info('hello, world');
$monolog->error('oh no', [
    'foo' => 'bar',
    'exception' => new \Exception('something went wrong'),
]);
```

<details>
<summary>출력 예시 보기</summary>

```json
{
  "resourceLogs": [
    {
      "resource": {},
      "scopeLogs": [
        {
          "scope": {
            "name": "monolog"
          },
          "logRecords": [
            {
              "timeUnixNano": "1687496945597429000",
              "observedTimeUnixNano": "1687496945598242048",
              "severityNumber": "SEVERITY_NUMBER_ERROR",
              "severityText": "ERROR",
              "body": {
                "stringValue": "oh no"
              },
              "attributes": [
                {
                  "key": "channel",
                  "value": {
                    "stringValue": "example"
                  }
                },
                {
                  "key": "context",
                  "value": {
                    "arrayValue": {
                      "values": [
                        {
                          "stringValue": "bar"
                        },
                        {
                          "arrayValue": {
                            "values": [
                              {
                                "stringValue": "Exception"
                              },
                              {
                                "stringValue": "something went wrong"
                              },
                              {
                                "intValue": "0"
                              },
                              {
                                "stringValue": "/usr/src/myapp/logging.php:31"
                              }
                            ]
                          }
                        }
                      ]
                    }
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

</details>

## 오류 처리

기본적으로 OpenTelemetry는 PHP의 [`error_log`](https://www.php.net/manual/en/function.error-log.php) 함수로 오류와 경고를 기록한다. 로그 상세 레벨은 `OTEL_LOG_LEVEL` 설정으로 조절하거나 끌 수 있다.

`OTEL_PHP_LOG_DESTINATION` 변수로 로그가 기록될 대상을 제어하거나 오류 로깅을 완전히 끌 수 있다. 유효한 값은 `default`, `error_log`, `stderr`, `stdout`, `psr3`, `none`이다. `default`(또는 변수를 설정하지 않은 경우)는 PSR-3 로거가 구성되어 있지 않으면 `error_log`를 사용한다.

```php
$logger = new \Example\Psr3Logger(LogLevel::INFO);
\OpenTelemetry\API\LoggerHolder::set($logger);
```

더 세밀한 제어나 특수한 경우를 처리하려면 PSR-3 로거에 사용자 정의 핸들러와 필터를 적용할 수 있다(로거가 이 기능을 제공하는 경우).

## 다음 단계

[텔레메트리 데이터를 내보낼](/docs/languages/php/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
