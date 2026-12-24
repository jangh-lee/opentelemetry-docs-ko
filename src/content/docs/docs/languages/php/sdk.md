---
title: SDK
---

OpenTelemetry SDK는 API의 동작하는 구현을 제공하며, 여러 방법으로 설정하고 구성할 수 있다.

## 수동 설정

SDK를 직접 설정하면 SDK 구성을 가장 세밀하게 제어할 수 있다.

```php
<?php
$exporter = new InMemoryExporter();
$meterProvider = new NoopMeterProvider();
$tracerProvider =  new TracerProvider(
    new BatchSpanProcessor(
        $exporter,
        Clock::getDefault(),
        2048, //max queue size
        5000, //scheduled delay millis
        5000, //export timeout
        1024, //max batch size
        true, //auto flush
        $meterProvider
    )
);
```

## SDK 빌더

SDK 빌더는 SDK의 일부를 구성할 수 있는 편리한 인터페이스를 제공한다. 다만 수동 설정이 지원하는 기능을 모두 지원하지는 않는다.

```php
<?php

$spanExporter = new InMemoryExporter(); //mock exporter for demonstration purposes

$meterProvider = MeterProvider::builder()
    ->addReader(
        new ExportingReader(new MetricExporter((new StreamTransportFactory())->create(STDOUT, 'application/x-ndjson'), /*Temporality::CUMULATIVE*/))
    )
    ->build();

$tracerProvider = TracerProvider::builder()
    ->addSpanProcessor(
        (new BatchSpanProcessorBuilder($spanExporter))
            ->setMeterProvider($meterProvider)
            ->build()
    )
    ->build();

$loggerProvider = LoggerProvider::builder()
    ->addLogRecordProcessor(
        new SimpleLogsProcessor(
            (new ConsoleExporterFactory())->create()
        )
    )
    ->setResource(ResourceInfo::create(Attributes::create(['foo' => 'bar'])))
    ->build();

Sdk::builder()
    ->setTracerProvider($tracerProvider)
    ->setLoggerProvider($loggerProvider)
    ->setMeterProvider($meterProvider)
    ->setPropagator(TraceContextPropagator::getInstance())
    ->setAutoShutdown(true)
    ->buildAndRegisterGlobal();
```

## 자동 로딩

SDK는 composer 자동 로딩의 일부로 자동 구성하고 전역 등록할 수 있다. 이를 위한 유일한 요구 사항은 `OTEL_PHP_AUTOLOAD_ENABLED=true`를 설정하는 것이다. 구성은 여러 방법으로 제공할 수 있다.

### 환경 구성

[SDK 구성](/docs/languages/sdk-configuration/)에 정리된 필수 구성이나 기본값이 아닌 구성은 환경 변수(또는 대응하는 `php.ini` 설정)로 제공할 수 있다.

예를 들면 다음과 같다.

```shell
OTEL_PHP_AUTOLOAD_ENABLED=true \
OTEL_EXPORTER_OTLP_PROTOCOL=grpc \
OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4317 \
php example.php
```

```php
<?php
require 'vendor/autoload.php'; //sdk autoloading happens as part of composer initialization

$tracer = OpenTelemetry\API\Globals::tracerProvider()->getTracer('name', 'version', 'schema.url', [/*attributes*/]);
$meter = OpenTelemetry\API\Globals::meterProvider()->getMeter('name', 'version', 'schema.url', [/*attributes*/]);
```

### 선언적 구성

PHP는 OpenTelemetry의 실험적 기능인 [선언적 구성](/docs/specs/otel/configuration/#declarative-configuration)을 지원하므로 YAML 파일로 SDK를 구성할 수 있다.

이 기능을 활성화하려면 `OTEL_CONFIG_FILE=/path/to/config.yaml`을 설정한다. 여기서 `config.yaml`은 선언적 구성 스키마를 따르는 파일이며, 예를 들면 다음과 같다.

`config.yaml`:

```yaml
file_format: '0.4'
tracer_provider:
  processors:
    - batch:
        exporter:
          otlp_http:
            endpoint: http://localhost:4318/v1/traces
resource:
  attributes:
    - name: service.name
      value: ${OTEL_SERVICE_NAME}
    - name: service.namespace
      value: my_service_namespace
```

```shell
OTEL_PHP_AUTOLOAD_ENABLED=true \
OTEL_CONFIG_FILE=/path/to/config.yaml
php example.php
```

`OTEL_CONFIG_FILE`이 있으면 오토로더는 지정한 구성 파일로 구성을 시도하며, 다른 환경 변수는 무시한다.

### 제외 URL

요청 URL이 정규 표현식과 일치하면 SDK 자동 로딩을 끌 수 있다. 제외 URL과 일치하면 텔레메트리를 생성하거나 내보내지 않는다. Apache나 NGINX 같은 shared-nothing PHP 런타임에서 헬스 체크 같은 요청에 이 기능을 사용할 수 있다.

예를 들어 다음 구성은 `https://site/client/123/info`, `https://site/xyz/healthcheck` 같은 요청의 텔레메트리를 끈다.

```shell
OTEL_PHP_EXCLUDED_URLS="client/.*/info,healthcheck"
```

<a id="configuration"></a>

## 구성

PHP SDK는 사용할 수 있는 [구성 옵션](/docs/languages/sdk-configuration/) 대부분을 지원한다. 준수 현황은 [준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md)를 참고한다.

PHP 전용 구성도 몇 가지 있다.

| 이름 | 기본값 | 값 | 예시 | 설명 |
| -------------------------------------- | ------------- | ------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `OTEL_PHP_TRACES_PROCESSOR` | `batch` | `batch`, `simple` | `simple` | 스팬 프로세서 선택 |
| `OTEL_PHP_DETECTORS` | `all` | `env`, `host`, `os`, `process`, `process_runtime`, `sdk`, `sdk_provided`, `container` | `env,os,process` | 리소스 감지기 선택 |
| `OTEL_PHP_AUTOLOAD_ENABLED` | `false` | `true`, `false` | `true` | SDK 자동 로딩 활성화/비활성화 |
| `OTEL_PHP_LOG_DESTINATION` | `default` | `error_log`, `trigger_error`, `stderr`, `stdout`, `psr3`, `none` | `stderr` | 내부 오류와 경고를 보낼 대상. `error_log`와 `trigger_error`는 같은 이름의 PHP 함수에 해당 |
| `OTEL_PHP_INTERNAL_METRICS_ENABLED` | `false` | `true`, `false` | `true` | SDK가 내부 상태에 관한 메트릭을 내보낼지 여부(예: 배치 프로세서) |
| `OTEL_PHP_DISABLED_INSTRUMENTATIONS` | `[]` | 계측 이름 또는 `all` | `psr15,psr18` | 설치된 자동 계측을 하나 이상 비활성화 |
| `OTEL_PHP_EXCLUDED_URLS` | `` | 쉼표로 구분한 정규 표현식 패턴 | `client/.*/info,healthcheck` | 요청 URL이 지정한 정규 표현식 중 하나와 일치하면 SDK를 로드하지 않음 |
| `OTEL_PHP_DEBUG_SCOPES_DISABLED` | `false` | `true`, `false` | `true` | 스코프 분리 디버깅을 켜거나 끔 |
| `OTEL_PHP_EXPERIMENTAL_AUTO_ROOT_SPAN` | `false` | `true`, `false` | `true` | composer 자동 로딩 중에 루트 스팬 시작 |

구성은 환경 변수나 `php.ini`(또는 `php.ini`가 포함하는 파일)로 제공할 수 있다.

:::note[`php.ini`의 불리언 값]
`php.ini`의 불리언 값은 PHP가 숫자로 변환하지 않도록 `"true"`, `"false"`처럼 큰따옴표로 감싸야 한다.
:::

```ini
OTEL_PHP_AUTOLOAD_ENABLED="true"
OTEL_EXPORTER_OTLP_PROTOCOL=grpc
OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4317
```
