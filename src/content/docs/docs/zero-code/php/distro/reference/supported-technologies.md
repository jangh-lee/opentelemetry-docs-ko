---
title: 지원 기술
description: OpenTelemetry PHP Distro가 지원하는 PHP 버전, SAPI, 운영 체제, 프레임워크, 라이브러리.
---

OpenTelemetry PHP Distro는 OpenTelemetry PHP의 배포판이다. OpenTelemetry 호환성을 이어받고 네이티브 컴포넌트로 런타임 기능을 확장한다.

## 자동 계측 범위

자동 계측은 지원하는 프레임워크와 라이브러리의 텔레메트리를 캡처하지만, 다음은 계측하지 않는다.

- 독점 또는 사용자 정의 프레임워크 내부
- 계측 훅이 없는 비공개 소스 컴포넌트
- 애플리케이션별 비즈니스 로직

지원하지 않는 영역에는 OpenTelemetry 수동 계측을 사용한다.

## PHP 버전

지원 PHP 버전: `8.1`부터 `8.5`까지.

## 지원 SAPI

- `php-cli`
- `php-fpm`
- `php-cgi`/`fcgi`
- `mod_php`(prefork)

## 지원 운영 체제

- Linux
  - 아키텍처: `x86_64`, `arm64`
  - glibc 기반 시스템: `deb`, `rpm`
  - musl 기반 시스템(Alpine): `apk`

## 계측 대상 프레임워크

- Laravel `6.x`부터 `13.x`까지
- Slim `4.x`

## 계측 대상 라이브러리

- cURL
- HTTP async(`php-http/httplug`)
- MySQLi
- PDO
- PostgreSQL
- PSR-18 HTTP 클라이언트(`psr/http-client`)

## 포함된 자동 계측 패키지

| 이름 | 포함 시작 배포판 버전 | 패키지 |
| ------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `curl` | 1.0 | [open-telemetry/opentelemetry-auto-curl](https://packagist.org/packages/open-telemetry/opentelemetry-auto-curl) |
| `http-async-client` | 1.0 | [open-telemetry/opentelemetry-auto-http-async](https://packagist.org/packages/open-telemetry/opentelemetry-auto-http-async) |
| `laravel` | 1.0 | [open-telemetry/opentelemetry-auto-laravel](https://packagist.org/packages/open-telemetry/opentelemetry-auto-laravel) |
| `mysqli` | 1.0 | [open-telemetry/opentelemetry-auto-mysqli](https://packagist.org/packages/open-telemetry/opentelemetry-auto-mysqli) |
| `pdo` | 1.0 | [open-telemetry/opentelemetry-auto-pdo](https://packagist.org/packages/open-telemetry/opentelemetry-auto-pdo) |
| `postgresql` | 1.2 | [open-telemetry/opentelemetry-auto-postgresql](https://packagist.org/packages/open-telemetry/opentelemetry-auto-postgresql) |
| `psr18` | 0.5 | [open-telemetry/opentelemetry-auto-psr18](https://packagist.org/packages/open-telemetry/opentelemetry-auto-psr18) |
| `slim` | 1.0 | [open-telemetry/opentelemetry-auto-slim](https://packagist.org/packages/open-telemetry/opentelemetry-auto-slim) |

## 포함된 메트릭 패키지

| 포함 시작 배포판 버전 | 패키지 | 생성 메트릭 |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 0.6.0 | [open-telemetry/opentelemetry-metrics-runtime](https://packagist.org/packages/open-telemetry/opentelemetry-metrics-runtime) | PHP 메모리 사용량, GC 주기, 최대 메모리 |

## 추가 런타임 기능

- 자동 루트 스팬 생성
- 루트 스팬 URL 그룹화
- 추론 스팬
- [어트리뷰트 기반 계측](/docs/zero-code/php/distro/reference/attribute-instrumentation/)
  (`#[WithSpan]`, `#[SpanAttribute]`)
- 백그라운드 텔레메트리 전송
- PHP 런타임 메트릭(메모리, GC. 네이티브 비동기 전송 계층을 통해 자동으로
  내보냄)

백그라운드 전송(논블로킹 내보내기)은 OTLP `http/protobuf`(기본값)에서 동작한다. 익스포터나 프로토콜을 지원하지 않는 전송 방식(예: gRPC)으로 바꾸면 내보내기가 동기식이 된다.
