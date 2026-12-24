---
title: 리소스
---

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 엔티티를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 프로세스 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트(Deployment) 이름이 있을 수 있다. 이 네 속성은 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

## 리소스 감지

PHP SDK는 다양한 소스에서 리소스를 감지하며, 기본적으로 사용 가능한 모든 리소스 감지기를 사용한다.

- 환경(`OTEL_RESOURCE_ATTRIBUTES`, `OTEL_SERVICE_NAME`)
- 호스트 정보
- 호스트 운영 체제
- 현재 프로세스
- 런타임

## 리소스 감지 끄기

기본적으로 SDK의 모든 리소스 감지기를 사용하지만, `OTEL_PHP_DETECTORS` 환경 변수로 특정 감지기만 활성화하거나 모두 끌 수 있다.

- `env`
- `host`
- `os`
- `process`
- `process_runtime`
- `sdk`
- `sdk_provided`
- `all` - 모든 리소스 감지기를 활성화한다
- `none` - 리소스 감지를 끈다

예를 들어 `env`, `host`, `sdk` 감지기만 활성화하려면 다음과 같이 한다.

```shell
env OTEL_PHP_DETECTORS=env,host,sdk \
php example.php
```

## 사용자 정의 리소스 감지기

범용 플랫폼이나 벤더별 환경을 위한 리소스 감지기는 composer 패키지로 설치할 수 있다.

예를 들어 `container` 리소스 감지기를 설치하고 활성화하려면 다음과 같이 한다.

```shell
composer require open-telemetry/detector-container
env OTEL_PHP_RESOURCE_DETECTORS=container \
php example.php
```

설치한 감지기는 기본값인 `all` 리소스 감지기 목록에 자동으로 포함된다.

## 환경 변수로 리소스 추가하기

필요한 리소스를 위한 SDK 감지기가 없다면 `env` 감지기가 해석하는 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수로 원하는 리소스를 추가할 수 있다. 이 변수는 다음 예시처럼 쉼표로 구분한 key=value 쌍 목록을 받는다.

```shell
env OTEL_RESOURCE_ATTRIBUTES="service.name=my_service,service.namespace=demo,service.version=1.0,deployment.environment=development" \
php example.php
```

## 코드에서 리소스 추가하기

코드에서 사용자 정의 리소스를 구성할 수도 있다. 여기서는 기본 리소스(위 설명대로 감지된 리소스)를 사용자 정의 리소스와 병합한다. 그런 다음 리소스를 트레이서 프로바이더에 전달하면 생성되는 모든 스팬에 연결된다.

```php
$resource = ResourceInfoFactory::defaultResource()->merge(ResourceInfo::create(Attributes::create([
    ResourceAttributes::SERVICE_NAMESPACE => 'foo',
    ResourceAttributes::SERVICE_NAME => 'bar',
    ResourceAttributes::SERVICE_INSTANCE_ID => 1,
    ResourceAttributes::SERVICE_VERSION => '0.1',
    ResourceAttributes::DEPLOYMENT_ENVIRONMENT_NAME => 'development',
])));

$tracerProvider =  new TracerProvider(
    new SimpleSpanProcessor(
        (new ConsoleSpanExporterFactory())->create()
    ),
    null,
    $resource
);
```
