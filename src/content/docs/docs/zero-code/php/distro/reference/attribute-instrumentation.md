---
title: 어트리뷰트 기반 계측
description: OpenTelemetry PHP Distro에서 PHP 8 어트리뷰트로 스팬을 자동 생성한다.
---

OpenTelemetry PHP Distro는 PHP 8 어트리뷰트(attribute)를 사용한 자동 스팬 생성을 지원한다. 메서드나 함수에 `#[WithSpan]`을 붙이면 계측 코드를 직접 작성하지 않고도 스팬을 만든다.

## 사전 요구 사항

- PHP 8.0 이상(PHP 어트리뷰트에는 PHP 8+가 필요하다).
- 애플리케이션에 `open-telemetry/api` 패키지가 설치되어 있어야 한다.
- 환경에 `OTEL_PHP_ATTR_HOOKS_ENABLED=true`를 설정해야 한다(기본적으로
  비활성화).

## 활성화

```sh
export OTEL_PHP_ATTR_HOOKS_ENABLED=true
```

또는 `php.ini`에서 설정한다.

```ini
opentelemetry_distro.attr_hooks_enabled=true
```

## 기본 사용법

```php
use OpenTelemetry\API\Instrumentation\WithSpan;

class OrderService
{
    #[WithSpan]
    public function processOrder(int $orderId): string
    {
        // "OrderService::processOrder"라는 스팬이 자동으로 생성된다.
        return "processed-{$orderId}";
    }
}
```

## `#[WithSpan]` 옵션

```php
#[WithSpan(
    span_name: 'custom.span.name',          // default: "ClassName::methodName"
    span_kind: SpanKind::KIND_SERVER,        // default: KIND_INTERNAL
    attributes: ['key' => 'value'],          // static attributes added to the span
)]
```

모든 인자는 선택 사항이며 위치나 이름으로 전달할 수 있다.

```php
// Positional
#[WithSpan('payment.charge', SpanKind::KIND_CLIENT, ['db.system' => 'redis'])]

// 이름 지정: 일부만 지정 가능
#[WithSpan(span_kind: SpanKind::KIND_PRODUCER)]
#[WithSpan(span_name: 'message.publish', span_kind: SpanKind::KIND_PRODUCER)]
```

## `#[SpanAttribute]`로 파라미터 값 캡처

함수 파라미터에 `#[SpanAttribute]`를 추가하면 런타임 값이 스팬 속성에 포함된다.

```php
use OpenTelemetry\API\Instrumentation\WithSpan;
use OpenTelemetry\API\Instrumentation\SpanAttribute;

class UserService
{
    #[WithSpan]
    public function createUser(
        #[SpanAttribute] string $username,               // attribute key = "username"
        string                  $password,               // not captured
        #[SpanAttribute('user.email')] string $email,   // attribute key = "user.email"
    ): int {
        // ...
    }
}
```

## `#[SpanAttribute]`로 프로퍼티 값 캡처

클래스 프로퍼티에 `#[SpanAttribute]`를 적용하면 메서드가 호출되는 시점의 값을 캡처한다.

```php
class InvoiceService
{
    #[SpanAttribute]
    public string $customerId = '';

    #[SpanAttribute('invoice.currency')]
    public string $currency = 'EUR';

    #[WithSpan('invoice.generate')]
    public function generate(): string
    {
        // 스팬 속성에 포함되는 항목: customerId, invoice.currency
    }
}
```

## 예외 기록

어노테이션을 붙인 메서드가 예외를 던지면 스팬이 예외를 자동으로 기록하고 상태를 `ERROR`로 설정한다. 예외는 평소처럼 전파된다.

```php
#[WithSpan]
public function riskyOperation(): void
{
    throw new \RuntimeException('something went wrong');
    // 스팬은 STATUS_ERROR와 예외 이벤트가 붙은 채 종료된다.
}
```

## 중첩 스팬

`#[WithSpan]` 메서드 하나에서 같은 방식의 다른 메서드를 호출하면 중첩 스팬이 자동으로 생성된다.

```php
class Pipeline
{
    #[WithSpan('pipeline.run')]
    public function run(): void
    {
        $this->step1(); // child span: "pipeline.step1"
        $this->step2(); // child span: "pipeline.step2"
    }

    #[WithSpan('pipeline.step1')]
    private function step1(): void {}

    #[WithSpan('pipeline.step2')]
    private function step2(): void {}
}
```

## 독립 함수

`#[WithSpan]`은 메서드뿐 아니라 독립 함수에서도 동작한다.

```php
#[WithSpan('compute.result')]
function computeResult(#[SpanAttribute] int $input): int
{
    return $input * 2;
}
```

## 표준 스팬 속성

모든 `#[WithSpan]` 스팬에는 선언 위치에서 가져온 다음 속성이 포함된다.

| 속성 | 값 |
| ---------------- | ------------------------------------------- |
| `code.function` | 함수 또는 메서드 이름 |
| `code.namespace` | 클래스 이름(독립 함수는 비어 있음) |
| `code.filepath` | 소스 파일 경로 |
| `code.lineno` | 선언의 줄 번호 |

## 호환성

`#[WithSpan]`과 `#[SpanAttribute]`는 공식 [opentelemetry-php-instrumentation](https://github.com/open-telemetry/opentelemetry-php-instrumentation) 익스텐션에서 사용하는 것과 같은 어트리뷰트이다. 이미 그 익스텐션을 사용하는 애플리케이션은 코드 변경 없이 이 기능을 활성화할 수 있다.
