---
title: OpenTelemetry PHP Distro 설정
description: PHP 애플리케이션에서 텔레메트리 데이터를 전송할 수 있도록 OpenTelemetry PHP Distro를 설치하고 구성하는 방법을 알아본다.
---

OpenTelemetry PHP Distro로 PHP 애플리케이션을 계측하고 텔레메트리 데이터를 OTLP 호환 백엔드로 보내는 방법을 알아본다.

## 사전 요구 사항

- 텔레메트리 데이터를 받을 대상(OTLP 엔드포인트)이 있어야 한다.
- 지원하는 Linux 배포판과 PHP 버전을 사용한다.
- 같은 프로세스에서 다른 PHP APM이나 OpenTelemetry 에이전트를 실행하지 않는다.

지원하는 운영 체제와 PHP 버전은 [지원 기술](/docs/zero-code/php/distro/reference/supported-technologies/)을 참고한다.

## 제한 사항

알려진 런타임 및 호환성 제한 사항은 [제한 사항](/docs/zero-code/php/distro/getting-started/limitations/)에 설명되어 있다.

## 패키지 다운로드와 설치

[GitHub Releases](https://github.com/open-telemetry/opentelemetry-php-distro/releases) 페이지에서 플랫폼에 맞는 패키지를 내려받아 설치한다.

### RPM(RHEL/CentOS/Fedora)

```sh
sudo rpm -ivh <package-file>.rpm
```

### DEB(Debian/Ubuntu)

```sh
sudo dpkg -i <package-file>.deb
```

### APK(Alpine)

```sh
sudo apk add --allow-untrusted <package-file>.apk
```

## 익스포터 구성

최소한 다음을 설정한다.

- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `OTEL_EXPORTER_OTLP_HEADERS`

예:

```sh
export OTEL_EXPORTER_OTLP_ENDPOINT="https://your-otlp-endpoint:443/"
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Bearer <token>"
```

## PHP 프로세스 재시작

설치하고 구성한 뒤, 익스텐션이 로드되도록 PHP 프로세스(예: `php-fpm`, Apache 워커, 장기 실행 CLI 워커)를 재시작한다.

## 텔레메트리 확인

1. 옵저버빌리티 백엔드를 연다.
2. 트레이스에서 서비스를 찾는다.
3. 아직 트레이스가 보이지 않으면 트래픽을 발생시킨다.

## 문제 해결

- [구성](/docs/zero-code/php/distro/reference/configuration/)에서 구성 옵션을 확인한다.
- [제한 사항](/docs/zero-code/php/distro/getting-started/limitations/)에서 알려진 제약을
  확인한다.
- Laravel Octane(Swoole 또는 RoadRunner)을 사용하면
  [장기 실행 PHP 서버](/docs/zero-code/php/distro/reference/long-running-server/)를 참고한다.
