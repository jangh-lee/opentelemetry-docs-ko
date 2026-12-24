---
title: PHP 제로 코드 계측
sidebar:
  label: PHP
---

OpenTelemetry는 PHP용 제로 코드 계측 방식 두 가지를 제공한다.

| | [자동 계측](/docs/zero-code/php/auto/) | [PHP Distro](/docs/zero-code/php/distro/) |
| ------------ | ------------------------------------ | -------------------------------- |
| **Install**  | Composer + PECL extension            | OS package (`deb`, `rpm`, `apk`) |
| **Platform** | Linux, macOS, Windows                | Linux only                       |
| **설정** | Composer 오토로딩 | 패키지 설치 후 PHP 재시작 |
| **제어** | 완전한 수동 제어 | 정해진 기본값 |
| **적합한 환경** | 유연한 환경, 사용자 정의 구성 | 프로덕션 Linux 배포 |

## 자동 계측을 선택하는 경우

다음과 같은 경우 [PHP 제로 코드 자동 계측](/docs/zero-code/php/auto/)을 사용한다.

- 이미 Composer를 사용한다
- macOS나 Windows에서 실행해야 한다
- 계측과 구성을 최대한 제어하고 싶다

## PHP Distro를 선택하는 경우

다음과 같은 경우 [OpenTelemetry PHP Distro](/docs/zero-code/php/distro/)를 사용한다.

- Linux에 배포하며 패키지로 관리하는 설치(`deb`, `rpm`, `apk`)를 원한다
- 애플리케이션 코드나 Composer를 건드리지 않는 제로 코드 도입이 필요하다
- 프로덕션에 맞춘 기본값(백그라운드 내보내기, 추론 스팬, OpAMP)을 원한다
