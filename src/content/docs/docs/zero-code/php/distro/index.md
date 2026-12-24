---
title: OpenTelemetry PHP Distro
description: 네이티브 Linux 패키지로 제공하는 프로덕션 수준의 PHP용 OpenTelemetry 제로 코드 계측.
sidebar:
  label: PHP Distro
---

OpenTelemetry PHP Distro는 OpenTelemetry로 PHP 애플리케이션을 계측하기 위한 프로덕션 중심 배포판이다.

많은 PHP 환경은 Composer만 사용하는 워크플로로는 계측하기 어렵다(잠긴 호스트, 제한된 빌드 도구, 엄격한 배포 파이프라인). OpenTelemetry PHP Distro는 이런 프로덕션 현실에 초점을 맞춘다.

- OS 패키지(`deb`, `rpm`, `apk`)로 설치한다
- PHP 프로세스를 재시작한다
- 텔레메트리 전송이 시작된다

일반적인 설정에는 애플리케이션 코드 변경이 필요 없다.

## 포함 항목

이 배포판은 다음을 결합한다.

- 네이티브 PHP 익스텐션과 로더(`.so` 산출물)
- PHP 런타임/부트스트랩 로직
- 인기 라이브러리와 프레임워크용 자동 계측 의존성
- Linux 배포판용 패키징 스크립트

## 주요 기능

- `deb`, `rpm`, `apk` 워크플로를 위한 네이티브 OS 패키지
- 설치 후 자동 부트스트랩과 자동 계측
- 백그라운드 텔레메트리 전송(논블로킹)
- 추론 스팬과 자동 루트 스팬 생성
- 트랜잭션 루트 스팬의 URL 그룹화
- 네이티브 OTLP protobuf 직렬화(별도의 `ext-protobuf` 불필요)
- PHP `8.1`부터 `8.4`까지 지원

## 다른 OTel PHP 프로젝트와의 관계

OpenTelemetry PHP Distro는 `opentelemetry-php` 및 `opentelemetry-php-instrumentation`과 상호 보완 관계이다.

- 패키지로 관리하고 프로덕션을 우선하는 제로 코드 도입을 원하면 이 배포판을
  선택한다.
- 최대한의 수동 제어나 플랫폼 유연성이 필요하면 Composer 중심 계측을 선택한다.

## 빠른 시작

1. 플랫폼에 맞는 배포판 패키지(`deb`, `rpm`, `apk`)를 설치한다.
2. `OTEL_EXPORTER_OTLP_ENDPOINT`와 `OTEL_EXPORTER_OTLP_HEADERS`를 설정한다.
3. PHP 프로세스를 재시작하고 백엔드에서 트레이스를 확인한다.

전체 안내는 [설정 가이드](/docs/zero-code/php/distro/getting-started/setup/)를 참고한다.
