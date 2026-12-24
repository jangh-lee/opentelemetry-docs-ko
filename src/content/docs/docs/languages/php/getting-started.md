---
title: 시작하기
description: PHP용 OpenTelemetry를 설치하고 실행해 본다.
---

PHP용 OpenTelemetry로 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 생성하고 내보낼 수 있다.

이 페이지에서는 PHP에서 OpenTelemetry를 시작하는 방법을 설명한다. 간단한 "주사위 굴리기" 애플리케이션을 만든 다음, 제로 코드 계측과 코드 기반 계측을 모두 적용해 [트레이스](/docs/concepts/signals/traces/)를 생성하고 콘솔로 내보낸다. 이어서 [로그](/docs/concepts/signals/logs/)도 몇 개 내보내 콘솔로 보낸다.

## 사전 요구 사항

OpenTelemetry의 제로 코드 계측에는 PHP 8.0 이상이 필요하다. 다만 수동 계측은 PHP 7.4에서도 동작한다.

다음 항목이 설치되어 있는지 확인한다.

- [PHP 8.0+](https://www.php.net/)
- [PECL](https://pecl.php.net/)
- [composer](https://getcomposer.org/)

시작하기 전에 셸에서 둘 다 사용할 수 있는지 확인한다.

```sh
php -v
composer -v
```

## 예제 애플리케이션

다음 예시는 기본적인 [Slim Framework](https://www.slimframework.com/) 애플리케이션을 사용한다. Slim을 쓰지 않아도 괜찮다. OpenTelemetry PHP는 WordPress, Symfony, Laravel 같은 다른 웹 프레임워크와도 함께 쓸 수 있다. 지원하는 프레임워크용 라이브러리 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=php)를 참고한다.

### 의존성

빈 디렉터리에서 최소한의 `composer.json` 파일을 초기화한다.

```sh
composer init \
  --no-interaction \
  --require slim/slim:"^4" \
  --require slim/psr7:"^1"
composer update
```

### HTTP 서버 만들고 실행하기

같은 디렉터리에 다음 내용으로 `index.php` 파일을 만든다.

```php
<?php
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;

require __DIR__ . '/vendor/autoload.php';

$app = AppFactory::create();

$app->get('/rolldice', function (Request $request, Response $response) {
    $result = random_int(1,6);
    $response->getBody()->write(strval($result));
    return $response;
});

$app->run();
```

PHP 내장 웹 서버로 애플리케이션을 실행한다.

```shell
php -S localhost:8080
```

웹 브라우저에서 <http://localhost:8080/rolldice>를 열어 정상 동작하는지 확인한다.

## 제로 코드 계측 추가

다음으로 OpenTelemetry PHP 익스텐션을 사용해 애플리케이션을 [자동 계측](/docs/zero-code/php/)한다.

1. 익스텐션은 소스에서 빌드하므로 빌드 도구 몇 가지를 설치해야
   한다.

   <div class="otel-tabs">
   <input type="radio" name="tabs-112" id="tab-112-1" checked /><label for="tab-112-1">Linux (apt)</label>
   <section>

   ```sh
   sudo apt-get install gcc make autoconf
   ```

   </section>
   <input type="radio" name="tabs-112" id="tab-112-2" /><label for="tab-112-2">macOS (homebrew)</label>
   <section>

   ```sh
   brew install gcc make autoconf
   ```

   </section>
   </div>

2. `PECL`로 익스텐션을 빌드한다.

   ```sh
   pecl install opentelemetry
   ```

   :::note
   익스텐션을 설치하는 다른 방법은 [제로 코드 계측](/docs/zero-code/php/auto/#install-the-opentelemetry-extension)에 자세히 설명되어 있다.
   :::

3. 익스텐션을 `php.ini` 파일에 추가한다.

   ```ini
   [opentelemetry]
   extension=opentelemetry.so
   ```

4. 익스텐션이 설치되고 활성화되었는지 확인한다.

   ```sh
   php --ri opentelemetry
   ```

5. 코드의 자동 계측에 필요한 의존성을 애플리케이션에 추가로
   설치한다.

   ```sh
   composer config allow-plugins.php-http/discovery false
   composer require \
     open-telemetry/sdk \
     open-telemetry/opentelemetry-auto-slim
   ```

OpenTelemetry PHP 익스텐션을 설정하고 계측 라이브러리를 설치했으니 이제 애플리케이션을 실행해 트레이스를 생성할 수 있다.

```sh
env OTEL_PHP_AUTOLOAD_ENABLED=true \
    OTEL_TRACES_EXPORTER=console \
    OTEL_METRICS_EXPORTER=none \
    OTEL_LOGS_EXPORTER=none \
    php -S localhost:8080
```

웹 브라우저에서 <http://localhost:8080/rolldice>를 열고 페이지를 몇 번 새로 고친다. 잠시 후 콘솔에 스팬이 출력된다.

<details>
<summary>예시 출력 보기</summary>

```json
[
  {
    "name": "GET /rolldice",
    "context": {
      "trace_id": "16d7c6da7c021c574205736527816eb7",
      "span_id": "268e52331de62e33",
      "trace_state": ""
    },
    "resource": {
      "service.name": "__root__",
      "service.version": "1.0.0+no-version-set",
      "telemetry.sdk.name": "opentelemetry",
      "telemetry.sdk.language": "php",
      "telemetry.sdk.version": "1.0.0beta10",
      "telemetry.auto.version": "1.0.0beta5",
      "process.runtime.name": "cli-server",
      "process.runtime.version": "8.2.6",
      "process.pid": 24435,
      "process.executable.path": "/bin/php",
      "process.owner": "php",
      "os.type": "darwin",
      "os.description": "22.4.0",
      "os.name": "Darwin",
      "os.version": "Darwin Kernel Version 22.4.0: Mon Mar  6 20:59:28 PST 2023; root:xnu-8796.101.5~3/RELEASE_ARM64_T6000",
      "host.name": "OPENTELEMETRY-PHP",
      "host.arch": "arm64"
    },
    "parent_span_id": "",
    "kind": "KIND_SERVER",
    "start": 1684749478068582482,
    "end": 1684749478072715774,
    "attributes": {
      "code.function": "handle",
      "code.namespace": "Slim\\App",
      "code.filepath": "/vendor/slim/slim/Slim/App.php",
      "code.lineno": 197,
      "http.url": "http://localhost:8080/rolldice",
      "http.method": "GET",
      "http.request_content_length": "",
      "http.scheme": "http",
      "http.status_code": 200,
      "http.flavor": "1.1",
      "http.response_content_length": ""
    },
    "status": {
      "code": "Unset",
      "description": ""
    },
    "events": [],
    "links": []
  }
]
```

</details>

## 수동 계측 추가

### 트레이스

수동 트레이싱에는 `TracerProvider`가 필요하다. 설정하는 방법은 여러 가지가 있다. 이 예시에서는 전역에서 사용할 수 있는 자동 로드된 TracerProvider를 사용한다.

`index.php`를 다음 코드로 바꾼다.

```php
<?php

use OpenTelemetry\API\Globals;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Factory\AppFactory;

require __DIR__ . '/vendor/autoload.php';

$tracer = Globals::tracerProvider()->getTracer('demo');

$app = AppFactory::create();

$app->get('/rolldice', function (Request $request, Response $response) use ($tracer) {
    $span = $tracer
        ->spanBuilder('manual-span')
        ->startSpan();
    $result = random_int(1,6);
    $response->getBody()->write(strval($result));
    $span
        ->addEvent('rolled dice', ['result' => $result])
        ->end();
    return $response;
});

$app->run();
```

내장 웹 서버를 다시 시작하고 <http://localhost:8080/rolldice>에 접속한다. 비슷한 출력이 나오지만 `manual-span`이라는 새 스팬이 추가된다.

수동 스팬의 `parent_span_id`는 "{closure}" 스팬의 `context.span_id`와 같은 값이라는 점에 유의한다. 수동 계측과 자동 계측은 내부적으로 같은 API를 사용하므로 함께 잘 동작한다.

### 로깅

이제 로깅을 추가해 보자. 널리 쓰이는 `monolog` 로깅 라이브러리를 사용하며, 로그를 OpenTelemetry 형식으로 내보내는 핸들러를 이용한다.

먼저 의존성을 더 설치한다.

```shell
composer require \
  monolog/monolog \
  open-telemetry/opentelemetry-logger-monolog
```

`index.php` 파일을 다음 코드로 바꾼다.

```php
<?php

use Monolog\Logger;
use OpenTelemetry\API\Globals;
use OpenTelemetry\Contrib\Logs\Monolog\Handler;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Log\LogLevel;
use Slim\Factory\AppFactory;

require __DIR__ . '/vendor/autoload.php';

$loggerProvider = Globals::loggerProvider();
$handler = new Handler(
    $loggerProvider,
    LogLevel::INFO
);
$monolog = new Logger('otel-php-monolog', [$handler]);

$app = AppFactory::create();

$app->get('/rolldice', function (Request $request, Response $response) use ($monolog) {
    $result = random_int(1,6);
    $response->getBody()->write(strval($result));
    $monolog->info('dice rolled', ['result' => $result]);
    return $response;
});

$app->run();
```

다음 명령으로 내장 웹 서버를 시작한다(`OTEL_LOGS_EXPORTER`가 바뀐 점에 유의한다).

```shell
env OTEL_PHP_AUTOLOAD_ENABLED=true \
    OTEL_TRACES_EXPORTER=console \
    OTEL_METRICS_EXPORTER=none \
    OTEL_LOGS_EXPORTER=console \
    php -S localhost:8080
```

이번에 <http://localhost:8080/rolldice>에 접속하면 앞에서처럼 자동 계측 트레이스가 보이고, monolog 핸들러가 생성한 로그 레코드도 함께 보인다.

로그 출력에 `trace_id`와 `span_id`가 추가되었고, 이 값은 로그 메시지가 생성된 시점의 활성 스팬과 일치한다.

<details>
<summary>예시 출력 보기</summary>

```json
[
    {
        "name": "{closure}",
        "context": {
            "trace_id": "8b046fc5d43864058b6a5a18e0dfce3f",
            "span_id": "9cf24c78c6868bfe",
            "trace_state": ""
        },
        "resource": {
            "service.name": "__root__",
            "service.version": "1.0.0+no-version-set",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.language": "php",
            "telemetry.sdk.version": "1.0.0beta11",
            "telemetry.auto.version": "1.0.0beta6",
            "process.runtime.name": "cli-server",
            "process.runtime.version": "8.0.27",
            "process.pid": 2672,
            "process.executable.path": "\/usr\/local\/bin\/php",
            "process.owner": "root",
            "os.type": "linux",
            "os.description": "5.15.0-75-generic",
            "os.name": "Linux",
            "os.version": "#82-Ubuntu SMP Tue Jun 6 23:10:23 UTC 2023",
            "host.name": "f2c0afe83ea9",
            "host.arch": "x86_64"
        },
        "parent_span_id": "df2199a615085705",
        "kind": "KIND_INTERNAL",
        "start": 1687323704059486500,
        "end": 1687323704060820769,
        "attributes": {
            "code.function": "__invoke",
            "code.namespace": "Slim\\Handlers\\Strategies\\RequestResponse",
            "code.filepath": "\/usr\/src\/myapp\/vendor\/slim\/slim\/Slim\/Handlers\/Strategies\/RequestResponse.php",
            "code.lineno": 28
        },
        "status": {
            "code": "Unset",
            "description": ""
        },
        "events": [],
        "links": []
    }
]
[
    {
        "name": "GET \/rolldice",
        "context": {
            "trace_id": "8b046fc5d43864058b6a5a18e0dfce3f",
            "span_id": "df2199a615085705",
            "trace_state": ""
        },
        "resource": {
            "service.name": "__root__",
            "service.version": "1.0.0+no-version-set",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.language": "php",
            "telemetry.sdk.version": "1.0.0beta11",
            "telemetry.auto.version": "1.0.0beta6",
            "process.runtime.name": "cli-server",
            "process.runtime.version": "8.0.27",
            "process.pid": 2672,
            "process.executable.path": "\/usr\/local\/bin\/php",
            "process.owner": "root",
            "os.type": "linux",
            "os.description": "5.15.0-75-generic",
            "os.name": "Linux",
            "os.version": "#82-Ubuntu SMP Tue Jun 6 23:10:23 UTC 2023",
            "host.name": "f2c0afe83ea9",
            "host.arch": "x86_64"
        },
        "parent_span_id": "",
        "kind": "KIND_SERVER",
        "start": 1687323704058191192,
        "end": 1687323704060981779,
        "attributes": {
            "code.function": "handle",
            "code.namespace": "Slim\\App",
            "code.filepath": "\/usr\/src\/myapp\/vendor\/slim\/slim\/Slim\/App.php",
            "code.lineno": 197,
            "http.url": "http:\/\/localhost:8080\/rolldice",
            "http.method": "GET",
            "http.request_content_length": "",
            "http.scheme": "http",
            "http.status_code": 200,
            "http.flavor": "1.1",
            "http.response_content_length": ""
        },
        "status": {
            "code": "Unset",
            "description": ""
        },
        "events": [],
        "links": []
    }
]
{
    "resource": {
        "attributes": {
            "service.name": "__root__",
            "service.version": "1.0.0+no-version-set",
            "telemetry.sdk.name": "opentelemetry",
            "telemetry.sdk.language": "php",
            "telemetry.sdk.version": "1.0.0beta11",
            "telemetry.auto.version": "1.0.0beta6",
            "process.runtime.name": "cli-server",
            "process.runtime.version": "8.0.27",
            "process.pid": 2672,
            "process.executable.path": "\/usr\/local\/bin\/php",
            "process.owner": "root",
            "os.type": "linux",
            "os.description": "5.15.0-75-generic",
            "os.name": "Linux",
            "os.version": "#82-Ubuntu SMP Tue Jun 6 23:10:23 UTC 2023",
            "host.name": "f2c0afe83ea9",
            "host.arch": "x86_64"
        },
        "dropped_attributes_count": 0
    },
    "scope": {
        "name": "monolog",
        "version": null,
        "attributes": [],
        "dropped_attributes_count": 0,
        "schema_url": null,
        "logs": [
            {
                "timestamp": 1687323704059648000,
                "observed_timestamp": 1687323704060784128,
                "severity_number": 9,
                "severity_text": "INFO",
                "body": "dice rolled",
                "trace_id": "8b046fc5d43864058b6a5a18e0dfce3f",
                "span_id": "9cf24c78c6868bfe",
                "trace_flags": 1,
                "attributes": {
                    "channel": "otel-php-monolog",
                    "context": {
                        "result": 4
                    }
                },
                "dropped_attributes_count": 0
            }
        ]
    }
}
```

</details>

## 다음 단계

더 알아보려면 다음을 참고한다.

- 텔레메트리 데이터에 다른 [익스포터](/docs/languages/php/exporters/)를 사용해 이 예시를 실행한다.
- 직접 만든 앱 중 하나에 [제로 코드 계측](/docs/zero-code/php/)을 적용해 본다.
- [수동 계측](/docs/languages/php/instrumentation/)을 더 알아보고
  [예시](https://github.com/open-telemetry/opentelemetry-php/tree/main/examples)를 몇 가지 실행해 본다.
- PHP 기반
  [Quote Service](/docs/demo/services/quote/)가 포함된 [OpenTelemetry Demo](/docs/demo/)를 살펴본다.
