---
title: 장기 실행 PHP 서버
description: Laravel Octane(Swoole, RoadRunner)과 그 밖의 상주 PHP 서버 프로세스에 맞게 OpenTelemetry PHP Distro를 구성한다.
---

**Laravel Octane**(Swoole 또는 RoadRunner 사용) 같은 PHP 프레임워크는 요청마다 새 프로세스를 띄우지 않고 PHP를 상주 서버 프로세스로 실행한다. 이 때문에 배포판의 동작이 몇 가지 중요한 점에서 달라지며 특정 구성 조정이 필요하다.

## 전통적인 PHP 서버의 동작 방식

**PHP-FPM**이나 **Apache mod_php**에서는 HTTP 요청마다 자체 PHP 프로세스 라이프사이클에 대응한다.

1. PHP 프로세스 시작 → 배포판 부트스트랩(OTel SDK 초기화, 자동 계측 훅(hook) 등록)
2. 요청 처리 → HTTP 트랜잭션과 계측한 호출(curl, PDO 등)의 스팬 생성
3. 응답 전송 → PHP shutdown 함수 실행 → 스팬을 플러시하고 내보냄
4. PHP 프로세스 종료

배포판의 **트랜잭션 스팬**(`OTEL_PHP_TRANSACTION_SPAN_ENABLED`)은 정확히 HTTP 요청 하나를 감싼다. 요청이 도착할 때(웹 SAPI, `$_SERVER`가 채워진 상태) 시작해 프로세스가 종료될 때 끝난다. 모든 자식 스팬(curl, DB 쿼리 등)이 매달리는 루트 스팬이다.

## 장기 실행 서버의 차이

**Laravel Octane**(Swoole 또는 RoadRunner)에서는 PHP 워커 프로세스 하나가 중간에 종료하지 않고 여러 HTTP 요청을 연달아 처리한다.

1. PHP 프로세스 시작: 워커 프로세스가 완전히 초기화된 배포판(SDK, 훅, 익스포터)을
   갖고 시작한다
2. 각 HTTP 요청이 워커에 배정된다: 워커의 훅이 실행되어 스팬이 생성된다
3. 응답 전송: **PHP shutdown 함수는 실행되지 않는다**(프로세스가 계속 실행된다)
4. 워커 프로세스는 서버를 중지할 때(graceful stop)에만 종료한다

워커 프로세스는 **CLI 프로세스**(`php artisan octane:start`로 시작)이므로 SAPI는 `fpm-fcgi`나 `apache2handler`가 아니라 항상 `cli`이다. 배포판은 이를 사용해 다음을 구분한다.

- `OTEL_PHP_TRANSACTION_SPAN_ENABLED`: 웹 SAPI(FPM/Apache)의 루트 스팬. 여기서는
  해당하지 않는다.
- `OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI`: CLI 프로세스의 루트 스팬. 장기 실행
  서버에서는 개별 요청이 아니라 **서버 전체 수명**(`octane:start`부터
  `octane:stop`까지)을 감싼다.

| 항목 | PHP-FPM / Apache | 장기 실행 서버(Octane) |
| ------------------------- | ----------------------------- | -------------------------------------------------- |
| SAPI                      | `fpm-fcgi` / `apache2handler` | `cli`                                              |
| 프로세스 수명 | 요청당 프로세스 하나 | 워커 하나가 여러 요청 처리 |
| PHP shutdown 함수 | 모든 요청 후 실행 | 워커가 종료할 때만 실행 |
| 배포판 부트스트랩 | 요청마다 실행 | 워커 시작 시 워커당 한 번 실행 |
| 트랜잭션 스팬(`_CLI`) | 해당 없음 | 서버 전체 수명에 걸치므로 비활성화한다 |

## 권장 구성

### CLI 트랜잭션 스팬 비활성화

자동 루트 스팬(`OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI`)은 PHP 프로세스 전체를 감싼다. 장기 실행 서버에서는 서버가 종료될 때까지 지속되는 스팬 하나가 되므로 유용한 텔레메트리가 아니다.

```sh
export OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI=false
```

:::note[`OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI`는 CLI 전용이며]
웹 SAPI(FPM/Apache) 배포에는 효과가 없다.
:::

### 추론 스팬 비활성화

추론 스팬(스택 트레이스 샘플링)은 전통적인 요청 기반 PHP용으로 설계되었다. 장기 실행 서버에서는 요청 사이에도 샘플링이 계속 실행되어 노이즈를 만들고 CPU를 소비한다.

```sh
export OTEL_PHP_INFERRED_SPANS_ENABLED=false
```

이 값은 기본값이므로, 이전에 추론 스팬을 전역으로 활성화한 경우에만 필요하다.

### 스팬 프로세서와 내보내기 지연

기본적으로 배포판은 `BatchSpanProcessor`를 사용하며, 스팬을 메모리에 모았다가 타이머에 따라(기본값: 5초마다) 내보낸다. PHP는 단일 스레드이므로 타이머 확인은 새 스팬이 `onEnd()`로 끝날 때만 실행되며 백그라운드 틱은 없다. 워커가 현재 요청을 마치고 PHP shutdown 함수를 실행해 익스포터를 플러시한 뒤 종료할 수 있도록 항상 graceful stop(`php artisan octane:stop`, SIGTERM)을 사용한다. 강제 종료(SIGKILL)는 이 과정을 모두 건너뛴다.

graceful stop을 사용하면 OTLP 엔드포인트에 접근할 수 있는 한 메모리에 버퍼링된 스팬은 프로세스가 종료하기 전에 플러시된다. 다만 `BatchSpanProcessor`는 요청이 도착하는 빈도에 비례하는 **내보내기 지연**을 만든다. 트래픽이 적은 애플리케이션에서는 10:00에 생성한 스팬이 10:05까지 컬렉터에 나타나지 않을 수 있다(다음 요청이 마침내 타이머 확인을 일으킨다). 거의 실시간 가시성이 필요하면 `SimpleSpanProcessor`를 사용한다.

```sh
export OTEL_PHP_TRACES_PROCESSOR=simple
```

트래픽 양에 관계없이 각 스팬은 `onEnd()`에서 즉시 내보내기 대기열에 들어간다.

배포판의 네이티브 C++ 전송 계층(`HttpTransportAsync`)은 자체 내부 대기열과 OTLP 엔드포인트로의 지속 연결을 가지므로, `simple`로 바꿔도 스팬마다 HTTP 요청이 하나씩 생기지는 **않는다**. PHP 계층은 C++ 대기열에 동기적으로 넣고(빠른 프로세스 내 작업), C++ 계층은 지속 연결을 통해 독립적으로 배치 처리해 전송한다.

## 전체 예제

같은 구성이 Swoole과 RoadRunner 모두에 적용된다.

```sh
export OTEL_SERVICE_NAME="my-laravel-octane-app"
export OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:4318"

# 장기 실행 서버용 조정
export OTEL_PHP_TRANSACTION_SPAN_ENABLED_CLI=false
export OTEL_PHP_INFERRED_SPANS_ENABLED=false
export OTEL_PHP_TRACES_PROCESSOR=simple

# Swoole
php artisan octane:start --server=swoole

# RoadRunner
php artisan octane:start --server=roadrunner
```

## 서버 유형별 계측 동작

### Swoole

Swoole은 마스터 PHP 프로세스를 fork해 워커 프로세스를 만든다. 배포판은 마스터에서 한 번 부트스트랩하고, 워커는 초기화된 상태(훅, SDK, 익스포터 연결)를 상속한다. 워커의 각 HTTP 요청은 등록된 자동 계측 훅(Laravel, curl, PDO 등)을 실행하며, 스팬은 워커의 TracerProvider 아래에 생성된다.

### RoadRunner

RoadRunner는 PHP 워커 프로세스를 관리하는 Go 기반 애플리케이션 서버이다. Swoole과 달리 fork하지 않고 각 PHP 워커를 별도 프로세스로 띄운다. 따라서 워커마다 시작할 때 배포판을 독립적으로 부트스트랩한다. 계측 관점에서 동작은 같다. 워커의 SAPI는 `cli`이고, 중간에 종료하지 않고 여러 요청을 처리하며, 같은 구성이 적용된다.

## BatchSpanProcessor 스케줄 지연

`BatchSpanProcessor`를 유지하면서 내보내기 지연을 줄이려면 스케줄 지연을 낮춘다.

```sh
export OTEL_BSP_SCHEDULE_DELAY=500   # ms, default is 5000
```

이 방법은 트래픽이 꾸준한 애플리케이션에서만 도움이 된다. 타이머는 `onEnd()`에서 실행되므로, 조용한 애플리케이션은 여전히 요청 간격에 비례하는 지연을 겪는다.
