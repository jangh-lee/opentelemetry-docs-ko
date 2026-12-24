---
title: PHP 제로 코드 계측
sidebar:
  label: 자동 계측
---

## 요구 사항

PHP 자동 계측에는 다음이 필요하다.

- PHP 8.0 이상
- [OpenTelemetry PHP extension](https://github.com/open-telemetry/opentelemetry-php-instrumentation)
- [Composer 오토로딩](https://getcomposer.org/doc/01-basic-usage.md#autoloading)
- [OpenTelemetry SDK](https://packagist.org/packages/open-telemetry/sdk)
- 하나 이상의
  [계측 라이브러리](/ecosystem/registry/?component=instrumentation&language=php)
- [구성](#configuration)

<a id="install-the-opentelemetry-extension"></a>

## OpenTelemetry 익스텐션 설치

:::note[중요]
OpenTelemetry 익스텐션만 설치해서는 트레이스가 생성되지 않는다.
:::

익스텐션은 pecl, [pickle](https://github.com/FriendsOfPHP/pickle), [PIE](https://github.com/php/pie), [php-extension-installer](https://github.com/mlocati/docker-php-extension-installer)(도커 전용)로 설치할 수 있다. 일부 Linux 패키지 관리자에는 패키지로 만든 익스텐션도 있다.

### Linux 패키지

RPM 및 APK 패키지는 다음에서 제공한다.

- [Remi 리포지터리](https://blog.remirepo.net/pages/PECL-extensions-RPM-status) -
  RPM
- [Alpine Linux](https://pkgs.alpinelinux.org/packages?name=*pecl-opentelemetry) -
  APK(현재
  [_testing_ 브랜치](https://wiki.alpinelinux.org/wiki/Repositories#Testing)에
  있음)

<div class="otel-tabs">
<input type="radio" name="tabs-157" id="tab-157-1" checked /><label for="tab-157-1">RPM</label>
<section>

```sh
#this example is for CentOS 7. The PHP version can be changed by
#enabling remi-<version>, eg "yum config-manager --enable remi-php83"
yum update -y
yum install -y epel-release yum-utils
yum install -y http://rpms.remirepo.net/enterprise/remi-release-7.rpm
yum-config-manager --enable remi-php81
yum install -y php php-pecl-opentelemetry

php --ri opentelemetry
```

</section>
<input type="radio" name="tabs-157" id="tab-157-2" /><label for="tab-157-2">APK</label>
<section>

```sh
#At the time of writing, PHP 8.1 was the default PHP version. You may need to
#change "php81" if the default changes. You can alternatively choose a PHP
#version with "apk add php<version>", eg "apk add php83".
echo "@testing https://dl-cdn.alpinelinux.org/alpine/edge/testing" >> /etc/apk/repositories
apk add php php81-pecl-opentelemetry@testing
php --ri opentelemetry
```

</section>
</div>

### PECL

1. 개발 환경을 설정한다. 소스에서 설치하려면 적절한 개발 환경과 몇 가지 의존성이
   필요하다.

   <div class="otel-tabs">
   <input type="radio" name="tabs-158" id="tab-158-1" checked /><label for="tab-158-1">Linux (apt)</label>
   <section>

   ```sh
   sudo apt-get install gcc make autoconf
   ```

   </section>
   <input type="radio" name="tabs-158" id="tab-158-2" /><label for="tab-158-2">macOS (homebrew)</label>
   <section>

   ```sh
   brew install gcc make autoconf
   ```

   </section>
   </div>

2. 익스텐션을 빌드하고 설치한다. 환경을 설정했으면 익스텐션을 설치할 수 있다.

   <div class="otel-tabs">
   <input type="radio" name="tabs-159" id="tab-159-1" checked /><label for="tab-159-1">pecl</label>
   <section>

   ```sh
   pecl install opentelemetry
   ```

   </section>
   <input type="radio" name="tabs-159" id="tab-159-2" /><label for="tab-159-2">pickle</label>
   <section>

   ```sh
   php pickle.phar install opentelemetry
   ```

   </section>
   <input type="radio" name="tabs-159" id="tab-159-3" /><label for="tab-159-3">php-extension-installer (docker)</label>
   <section>

   ```sh
   install-php-extensions opentelemetry
   ```

   </section>
   </div>

3. 익스텐션을 `php.ini` 파일에 추가한다.

   ```ini
   [opentelemetry]
   extension=opentelemetry.so
   ```

4. 익스텐션이 설치되고 활성화되었는지 확인한다.

   ```sh
   php -m | grep opentelemetry
   ```

## SDK와 계측 라이브러리 설치

익스텐션을 설치했으니 OpenTelemetry SDK와 하나 이상의 계측 라이브러리를 설치한다.

흔히 쓰는 여러 PHP 라이브러리에 자동 계측을 사용할 수 있다. 전체 목록은 [packagist의 계측 라이브러리](https://packagist.org/search/?query=open-telemetry&tags=instrumentation)를 참고한다.

애플리케이션이 Slim Framework와 PSR-18 HTTP 클라이언트를 사용하고, OTLP 프로토콜로 트레이스를 내보낸다고 가정한다.

그러면 SDK, 익스포터, 그리고 Slim Framework와 PSR-18용 자동 계측 패키지를 설치한다.

```shell
composer require \
    open-telemetry/sdk \
    open-telemetry/exporter-otlp \
    open-telemetry/opentelemetry-auto-slim \
    open-telemetry/opentelemetry-auto-psr18
```

<a id="configuration"></a>

## 구성

OpenTelemetry SDK와 함께 사용할 때는 환경 변수나 `php.ini` 파일로 자동 계측을 구성할 수 있다.

### 환경 구성

```sh
OTEL_PHP_AUTOLOAD_ENABLED=true \
OTEL_SERVICE_NAME=your-service-name \
OTEL_TRACES_EXPORTER=otlp \
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf \
OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318 \
OTEL_PROPAGATORS=baggage,tracecontext \
php myapp.php
```

### php.ini 구성

`php.ini`나 PHP가 처리하는 다른 `ini` 파일에 다음을 추가한다.

```ini
OTEL_PHP_AUTOLOAD_ENABLED="true"
OTEL_SERVICE_NAME=your-service-name
OTEL_TRACES_EXPORTER=otlp
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318
OTEL_PROPAGATORS=baggage,tracecontext
```

## 애플리케이션 실행

위 항목을 모두 설치하고 구성했으면 평소처럼 애플리케이션을 시작한다.

OpenTelemetry 컬렉터(Collector)로 내보낸 트레이스는 설치한 계측 라이브러리와 애플리케이션 안에서 실행된 코드 경로에 따라 달라진다. 앞의 예시처럼 Slim Framework와 PSR-18 계측 라이브러리를 사용하면 다음과 같은 스팬이 보인다.

- HTTP 트랜잭션을 나타내는 루트 스팬
- 실행된 액션의 스팬
- PSR-18 클라이언트가 보낸 HTTP 트랜잭션마다 스팬 하나

PSR-18 클라이언트 계측은 송신 HTTP 요청에 [분산 트레이싱](/docs/concepts/context-propagation/#propagation) 헤더를 추가한다.

## 동작 방식

:::note[선택 사항]
빠르게 시작하기만 하면 되고 애플리케이션에 적합한 계측 라이브러리가 있으면 이 섹션은 건너뛰어도 된다.
:::

이 익스텐션을 사용하면 클래스와 메서드에 대해 PHP 코드로 observer 함수를 등록하고, 관찰 대상 메서드의 실행 전후에 그 함수를 실행할 수 있다.

프레임워크나 애플리케이션에 맞는 계측 라이브러리가 없으면 직접 작성할 수 있다. 다음 예시는 계측할 코드를 보여 준 뒤, OpenTelemetry 익스텐션으로 그 코드의 실행을 트레이싱하는 방법을 설명한다.

```php
<?php

use OpenTelemetry\API\Instrumentation\CachedInstrumentation;
use OpenTelemetry\API\Trace\Span;
use OpenTelemetry\API\Trace\StatusCode;
use OpenTelemetry\Context\Context;

require 'vendor/autoload.php';

/* The class to be instrumented */
class DemoClass
{
    public function run(): void
    {
        echo 'Hello, world';
    }
}

/* The auto-instrumentation code */
OpenTelemetry\Instrumentation\hook(
    class: DemoClass::class,
    function: 'run',
    pre: static function (DemoClass $demo, array $params, string $class, string $function, ?string $filename, ?int $lineno) {
        static $instrumentation;
        $instrumentation ??= new CachedInstrumentation('example');
        $span = $instrumentation->tracer()->spanBuilder('democlass-run')->startSpan();
        Context::storage()->attach($span->storeInContext(Context::getCurrent()));
    },
    post: static function (DemoClass $demo, array $params, $returnValue, ?Throwable $exception) {
        $scope = Context::storage()->scope();
        $scope->detach();
        $span = Span::fromContext($scope->context());
        if ($exception) {
            $span->recordException($exception);
            $span->setStatus(StatusCode::STATUS_ERROR);
        }
        $span->end();
    }
);

/* Run the instrumented code, which will generate a trace */
$demo = new DemoClass();
$demo->run();
```

앞의 예시는 `DemoClass`를 정의한 다음 `run` 메서드에 `pre`와 `post` 훅(hook) 함수를 등록한다. 훅 함수는 `DemoClass::run()` 메서드가 실행될 때마다 전후에 실행된다. `pre` 함수는 스팬을 시작해 활성화하고, `post` 함수는 스팬을 종료한다.

`DemoClass::run()`이 예외를 던지면 `post` 함수는 예외 전파에 영향을 주지 않고 예외를 기록한다.

## 다음 단계

앱이나 서비스에 자동 계측을 구성한 뒤에는 사용자 정의 텔레메트리 데이터를 수집하려고 [수동 계측](/docs/languages/php/instrumentation/)을 추가할 수 있다.

더 많은 예시는 [opentelemetry-php-contrib/examples](https://github.com/open-telemetry/opentelemetry-php-contrib/tree/main/examples)를 참고한다.
