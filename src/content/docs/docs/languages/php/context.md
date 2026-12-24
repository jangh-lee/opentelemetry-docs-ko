---
title: 컨텍스트
description: 계측한 애플리케이션에서 context API가 어떻게 동작하는지 알아본다.
---

OpenTelemetry는 텔레메트리 데이터를 저장하고 전파하며 동작한다. 예를 들어 계측한 애플리케이션이 요청을 받아 스팬이 시작되면, 자식 스팬을 생성하는 컴포넌트가 그 스팬을 사용할 수 있어야 한다. 이를 위해 OpenTelemetry는 스팬을 활성 컨텍스트에 저장한다.

## PHP 실행 컨텍스트

context API는 하나의 PHP 실행 컨텍스트 안에서 전역으로 사용할 수 있으며, 현재 실행 컨텍스트의 [활성 컨텍스트](#active-context)는 하나뿐이다.

### 저장소

Context는 값(예: `Span`)을 저장할 수 있으며, 저장한 값을 관리하기 위해 `Storage`를 사용한다. 기본적으로 범용 `ContextStorage`를 사용한다. OpenTelemetry for PHP는 `fibers`를 이용한 비동기·동시 실행처럼 흔하지 않은 유스케이스를 위한 다른 컨텍스트 저장소도 지원한다.

## 컨텍스트 키

값은 키-값 쌍으로 컨텍스트에 저장된다. 컨텍스트 키는 컨텍스트에 값을 저장하고 가져오는 데 사용한다.

키는 `OpenTelemetry\Context\Context::createKey()`를 호출해 생성한다. 예를 들면 다음과 같다.

```php
use OpenTelemetry\Context\Context;

$key1 = Context::createKey('My first key');
$key2 = Context::createKey('My second key');
```

<a id="active-context"></a>

## 활성 컨텍스트

활성 컨텍스트는 `Context::getCurrent()`가 반환하는 컨텍스트이다. 컨텍스트 객체에는 텔레메트리 컴포넌트가 서로 통신하는 데 쓰는 항목이 담긴다. 예를 들어 스팬을 생성해 활성화하면, 새 활성 컨텍스트가 만들어지고 스팬이 저장된다. 나중에 다른 스팬을 생성할 때는 활성 컨텍스트의 스팬을 부모 스팬으로 사용할 수 있다. 활성 컨텍스트가 없으면 빈 컨텍스트 객체인 루트 컨텍스트가 반환된다.

```php
use OpenTelemetry\Context\Context;

// 활성 컨텍스트를 반환한다
// 활성 컨텍스트가 없으면 루트 컨텍스트를 반환한다
$context = Context::getCurrent();
```

### 컨텍스트 값 설정과 가져오기

값은 `$context->with($key, $value)` 메서드로 Context에 저장한다. 컨텍스트 항목을 설정하면 `$value`를 담은 새 항목이 저장소에 있는 새 컨텍스트가 생성된다.

Context는 불변이다. 컨텍스트 항목을 설정하면 새 항목이 저장소에 있는 새 컨텍스트가 생성된다: `$context->with($key, $value)`. 값은 `$context->get($key)`로 가져온다. 예를 들면 다음과 같다.

```php
use OpenTelemetry\Context\Context;

$key = Context::createKey('some key');

// 새 항목을 추가한다
$ctx2 = Context::getCurrent()->with($key, 'context 2');

// ctx2에는 새 항목이 있다
var_dump($ctx2->get($key)); // "context 2"

// 활성 컨텍스트는 바뀌지 않는다
var_dump(Context::getCurrent()->get($key)); // NULL
```

현재 컨텍스트에서 값을 찾지 못하면, 키를 찾거나 루트 컨텍스트에 이를 때까지 부모를 차례로 확인한다.

### 컨텍스트 활성화

`$context->activate()`를 호출하면 컨텍스트를 활성화할 수 있다.

```php
use OpenTelemetry\Context\Context;

$key = Context::createKey('my-key');
$ctx = Context::getCurrent();
$ctx2 = $ctx->with($key, 'context 2');
$ctx2->activate();
assert($ctx2 === Context::getCurrent());
```

#### Scope

`$context->activate()`의 반환값은 `Scope`이다. 해당 컨텍스트를 비활성화하려면 scope를 `detach()`해야 하며, 그러면 이전 활성 컨텍스트가 다시 활성화된다.

`$scope->detach()`의 반환값은 정수이다. 반환값 `0`은 scope가 정상적으로 detach되었다는 뜻이다. 0이 아닌 값은 예상치 못한 호출이었다는 뜻이다. scope에 연결된 컨텍스트가 다음과 같은 경우에 발생할 수 있다.

- 이미 detach됨
- 현재 실행 컨텍스트에 속하지 않음
- 활성 컨텍스트가 아님

#### DebugScope

개발자가 컨텍스트와 scope 문제를 찾도록 돕는 `DebugScope`가 있다. assertion이 활성화된 PHP 런타임에서는 활성화한 `Context`가 `DebugScope`로 감싸진다. `DebugScope`는 scope가 활성화된 시점을 추적하며, scope가 detach되지 않았으면 오류를 발생시키는 소멸자가 있다. 오류 출력에는 어떤 코드가 컨텍스트를 활성화했는지 보여주는 백트레이스가 포함된다.

다음 코드는 scope가 detach되지 않았다는 오류를 발생시키며, scope를 생성한 위치의 백트레이스를 보여준다.

```php
use OpenTelemetry\Context\Context;

$key = Context::createKey('my-key');
$scope = Context::getCurrent()->with($key, 'value')->activate();

//exit without detaching $scope
```

특히 `exit`나 `die`를 호출할 수 있는 레거시 애플리케이션 같은 상황에서는 문제가 될 수 있다. 이 경우 활성 스팬이 완료되거나 내보내지지 않고, `DebugScope`가 요란하게 경고한다.

`DebugScope`가 경고하는 이유를 이해하고 위험을 감수한다면, `OTEL_PHP_DEBUG_SCOPES_DISABLED`를 참으로 평가되는 값으로 설정해 이 기능을 완전히 비활성화할 수 있다.

### 중첩 컨텍스트

활성 컨텍스트 실행은 중첩할 수 있다. 트레이스에 중첩 스팬이 생기는 원리가 이것이다.

```php
use OpenTelemetry\Context\Context;

$key = Context::createKey('my-key');

var_dump(Context::getCurrent()->get($key)); //NULL
$scope2 = Context::getCurrent()->with($key, 'context 2')->activate();
var_dump(Context::getCurrent()->get($key)); //'context 2'
$scope3 = Context::getCurrent()->with($key, 'context 3')->activate();
var_dump(Context::getCurrent()->get($key)); //'context 3'

$scope3->detach(); //context 2 is active
$scope2->detach(); //original context is active
var_dump(Context::getCurrent()->get($key)); //NULL
```

### 비동기 환경의 컨텍스트

`Swoole`이나 Fiber 기반 `Revolt` 이벤트 루프 같은 비동기 PHP 프로그래밍에서는 활성 컨텍스트가 여러 개일 수 있지만, 실행 컨텍스트당 활성 컨텍스트는 여전히 하나뿐이다.

fiber 기반 구현에서는 `Context`가 활성 fiber에 연결되며, PHP의 fiber 초기화, 포크, 소멸 핸들러에 훅(hook)을 걸어 적절하게 포크, 전환, 소멸된다.

다른 비동기 구현에서는 올바르게 상호 운용하기 위해 사용자 정의 컨텍스트 저장소가 필요할 수 있다. 저장소 구현은 [레지스트리](/ecosystem/registry/?language=php)를 확인한다.
