---
title: 제한 사항
description: OpenTelemetry PHP Distro의 알려진 제한 사항과 제약.
---

이 페이지는 OpenTelemetry PHP Distro의 알려진 제한 사항과 제약을 설명한다.

## 다른 PHP 텔레메트리 에이전트와 함께 실행

같은 프로세스에서 OpenTelemetry PHP Distro를 다른 PHP APM이나 OpenTelemetry 에이전트와 함께 실행하지 않는다. 함께 실행하면 충돌, 중복 계측, 불안정한 동작이 발생할 수 있다.

## `open_basedir`

`php.ini`에서 `open_basedir`를 활성화했다면 배포판 설치 경로를 허용 경로에 포함해야 한다. 그렇지 않으면 에이전트가 로드되지 않을 수 있다.

## `xdebug`

프로덕션에서는 `xdebug`와 함께 실행하지 않는 것이 좋다. 계측한 프로세스에서 안정성 문제나 메모리 문제가 생길 수 있다.

## 파일 기반 구성(`OTEL_CONFIG_FILE`)

파일 기반(선언적) 구성을 사용하는 경우:

- 원격 구성(OpAMP)을 사용할 수 없다. 파일 기반 구성과 원격 구성은 상호
  배타적이다.
- `Registry::registerResourceDetector()`로 등록한 리소스 감지기(예:
  `opentelemetry-php-contrib`의 클라우드 프로바이더 감지기)는 자동으로 활성화되지
  않는다. `ComponentProvider`를 제공하고 YAML의
  `resource.detection/development.detectors` 섹션에 명시적으로 나열해야 한다.
- 배포판은 `telemetry.distro.name`과 `telemetry.distro.version` 속성을 위한 내장
  `distro` 감지기를 제공한다. 사용법은
  [구성](/docs/zero-code/php/distro/reference/configuration/#distro-resource-detector)을
  참고한다.
- YAML 파일의 환경 변수 치환(`${VAR_NAME}`)은 `$_SERVER`에서 값을 읽는다. 웹 서버
  환경(Apache, nginx+FPM)에서는 프로세스 환경 변수가 `$_SERVER`에 자동으로
  노출되지 않는다. YAML 구성에서 `${VAR_NAME}` 치환을 사용하려면 변수가 PHP에
  노출되도록 한다.
  - **Apache(mod_php)**: 가상 호스트 구성에서 `PassEnv VAR_NAME`이나
    `SetEnv VAR_NAME value`를 사용한다.
  - **PHP-FPM**: FPM 풀 구성에 `env[VAR_NAME] = value`를 설정하거나,
    `clear_env = no`를 설정해 모든 프로세스 환경 변수를 전달한다.
  - 또는 `${VAR_NAME}` 치환 대신 YAML 파일에 값을 직접 적는다.
