---
title: PHP
description: OpenTelemetry의 PHP 언어 구현.
---

OpenTelemetry PHP 문서에 오신 것을 환영한다. 이 절에서는 OpenTelemetry API와 SDK를 사용해 PHP에서 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고 수집하는 방법을 소개한다.

이 문서들은 시작하는 데 도움을 주고 OpenTelemetry PHP의 현재 기능과 상태를 이해할 수 있게 하기 위한 것이다.

## 상태와 릴리스

OpenTelemetry PHP의 주요 기능 컴포넌트의 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-php/releases/latest)를 비롯한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-php/releases)를 참고한다.

## 더 읽을거리

- [GitHub의 PHP용 OpenTelemetry](https://github.com/open-telemetry/opentelemetry-php)
- [예시](https://github.com/open-telemetry/opentelemetry-php/tree/main/examples)

## 요구 사항

PHP용 OpenTelemetry SDK는 [www.php.net/supported-versions](https://www.php.net/supported-versions.php)에 따라 공식 지원되는 모든 PHP 버전을 지원하는 것을 목표로 한다. 어떤 PHP 버전이 지원 종료(End of Life)되면 12개월 안에 해당 버전 지원을 중단한다.

자동 계측에는 PHP 8.0 이상이 필요하다.

### 의존성

`SDK`와 `Contrib` 패키지 중 일부는 [HTTP Factories (PSR-17)](https://www.php-fig.org/psr/psr-17/)와 [php-http/async-client](https://docs.php-http.org/en/latest/clients.html) 구현 모두에 의존한다. 해당 표준을 구현한 적절한 composer 패키지는 [packagist.org](https://packagist.org/)에서 찾을 수 있다.

`PSR-17 (HTTP factories)` 구현은 [http-factory-implementations](https://packagist.org/providers/psr/http-factory-implementation)에서, `php-http/async-client` 구현은 [async-client-implementations](https://packagist.org/providers/php-http/async-client-implementation)에서 찾는다.

### 선택적 PHP 익스텐션

| Extension | 용도 |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [ext-grpc](https://github.com/grpc/grpc/tree/master/src/php) | OTLP 익스포터의 전송 방식으로 gRPC를 사용할 때 필요 |
| [ext-mbstring](https://www.php.net/manual/en/book.mbstring.php) | 대체 구현인 `symfony/polyfill-mbstring`보다 성능이 좋음 |
| [ext-zlib](https://www.php.net/manual/en/book.zlib.php) | 내보내는 데이터를 압축하려는 경우 |
| [ext-ffi](https://www.php.net/manual/en/book.ffi.php) | Fiber 기반 컨텍스트 저장소 |
| [ext-protobuf](https://github.com/protocolbuffers/protobuf/tree/main/php) | otlp+protobuf 내보내기 성능이 _크게_ 향상됨 |

#### ext-ffi

`OTEL_PHP_FIBERS_ENABLED` 환경 변수를 `true`로 설정하면 Fiber 지원을 활성화할 수 있다. `CLI`가 아닌 SAPI에서 Fiber를 사용하려면 바인딩을 미리 로드해야 할 수 있다. 한 가지 방법은 [`ffi.preload`](https://www.php.net/manual/en/ffi.configuration.php#ini.ffi.preload)를 `src/Context/fiber/zend_observer_fiber.h`로 설정하고 [`opcache.preload`](https://www.php.net/manual/en/opcache.preloading.php)를 `vendor/autoload.php`로 설정하는 것이다.

#### ext-protobuf

[네이티브 protobuf 라이브러리](https://packagist.org/packages/google/protobuf)는 익스텐션보다 훨씬 느리다. 익스텐션 사용을 강력히 권장한다.

## 준비

PHP용 OpenTelemetry는 [packagist](https://packagist.org/packages/open-telemetry/)를 통해 여러 패키지로 배포된다. 필요한 패키지만 설치하는 것을 권장하며, 최소 구성은 보통 `API`, `Context`, `SDK`와 익스포터 하나다.

코드는 `API` 패키지의 클래스와 인터페이스에만 의존하게 할 것을 강력히 권장한다.
