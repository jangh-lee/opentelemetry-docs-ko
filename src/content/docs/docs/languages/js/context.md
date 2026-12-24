---
title: 컨텍스트
description: OpenTelemetry JavaScript Context API 문서
---

OpenTelemetry가 동작하려면 중요한 텔레메트리 데이터를 저장하고 전파해야 한다. 예를 들어 요청을 받아 스팬을 시작하면, 자식 스팬을 생성하는 컴포넌트가 그 스팬을 사용할 수 있어야 한다. OpenTelemetry는 이 문제를 해결하려고 스팬을 Context에 저장한다. 이 문서에서는 JavaScript용 OpenTelemetry context API와 사용법을 설명한다.

추가 정보:

- [Context 명세](/docs/specs/otel/context/)
- [Context API 레퍼런스](https://open-telemetry.github.io/opentelemetry-js/interfaces/_opentelemetry_api._opentelemetry_api.ContextAPI.html)

## 컨텍스트 매니저

context API가 동작하려면 컨텍스트 매니저가 필요하다. 이 문서의 예제는 컨텍스트 매니저를 이미 구성했다고 가정한다. 보통 컨텍스트 매니저는 SDK가 제공하지만, 다음과 같이 직접 등록할 수도 있다.

```typescript
import * as api from '@opentelemetry/api';
import { AsyncHooksContextManager } from '@opentelemetry/context-async-hooks';

const contextManager = new AsyncHooksContextManager();
contextManager.enable();
api.context.setGlobalContextManager(contextManager);
```

## 루트 컨텍스트

`ROOT_CONTEXT`는 빈 컨텍스트이다. 활성 컨텍스트가 없으면 `ROOT_CONTEXT`가 활성 상태이다. 활성 컨텍스트는 아래 [활성 컨텍스트](#active-context)에서 설명한다.

## 컨텍스트 키

컨텍스트 항목은 키-값 쌍이다. 키는 `api.createContextKey(description)`를 호출해 생성한다.

```typescript
import * as api from '@opentelemetry/api';

const key1 = api.createContextKey('My first key');
const key2 = api.createContextKey('My second key');
```

## 기본 작업

### 항목 가져오기

항목은 `context.getValue(key)` 메서드로 접근한다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('some key');
// ROOT_CONTEXT는 빈 컨텍스트이다
const ctx = api.ROOT_CONTEXT;

const value = ctx.getValue(key);
```

### 항목 설정하기

항목은 `context.setValue(key, value)` 메서드로 생성한다. 컨텍스트 항목을 설정하면 이전 컨텍스트의 모든 항목에 새 항목을 더한 새 컨텍스트가 생성된다. 컨텍스트 항목을 설정해도 이전 컨텍스트는 바뀌지 않는다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('some key');
const ctx = api.ROOT_CONTEXT;

// 새 항목을 추가한다
const ctx2 = ctx.setValue(key, 'context 2');

// ctx2에는 새 항목이 있다
console.log(ctx2.getValue(key)); // "context 2"

// ctx는 바뀌지 않는다
console.log(ctx.getValue(key)); // undefined
```

### 항목 삭제하기

항목은 `context.deleteValue(key)`를 호출해 제거한다. 컨텍스트 항목을 삭제하면 이전 컨텍스트의 모든 항목에서 키가 가리키는 항목을 뺀 새 컨텍스트가 생성된다. 컨텍스트 항목을 삭제해도 이전 컨텍스트는 바뀌지 않는다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('some key');
const ctx = api.ROOT_CONTEXT;
const ctx2 = ctx.setValue(key, 'context 2');

// 항목을 제거한다
const ctx3 = ctx2.deleteValue(key);

// ctx3에는 그 항목이 없다
console.log(ctx3.getValue(key)); // undefined

// ctx2는 바뀌지 않는다
console.log(ctx2.getValue(key)); // "context 2"
// ctx는 바뀌지 않는다
console.log(ctx.getValue(key)); // undefined
```

<a id="active-context"></a>

## 활성 컨텍스트

**중요**: 컨텍스트 매니저를 구성했다고 가정한다. 컨텍스트 매니저가 없으면 `api.context.active()`는 _항상_ `ROOT_CONTEXT`를 반환한다.

활성 컨텍스트는 `api.context.active()`가 반환하는 컨텍스트이다. 컨텍스트 객체에는 하나의 실행 흐름을 트레이싱하는 트레이싱 컴포넌트가 서로 통신하고 트레이스가 올바르게 생성되도록 하는 항목이 담긴다. 예를 들어 스팬이 생성되면 컨텍스트에 추가할 수 있다. 나중에 다른 스팬을 생성할 때는 컨텍스트의 스팬을 부모 스팬으로 사용할 수 있다. 하나의 실행 전체에 컨텍스트를 전파하기 위해 node에서는 [async_hooks](https://nodejs.org/api/async_hooks.html)나 [AsyncLocalStorage](https://nodejs.org/api/async_context.html#async_context_class_asynclocalstorage), 웹에서는 [zone.js](https://github.com/angular/angular/tree/main/packages/zone.js) 같은 메커니즘을 사용한다. 활성 컨텍스트가 없으면 빈 컨텍스트 객체인 `ROOT_CONTEXT`가 반환된다.

### 활성 컨텍스트 가져오기

활성 컨텍스트는 `api.context.active()`가 반환하는 컨텍스트이다.

```typescript
import * as api from '@opentelemetry/api';

// 활성 컨텍스트를 반환한다
// 활성 컨텍스트가 없으면 ROOT_CONTEXT를 반환한다
const ctx = api.context.active();
```

### 활성 컨텍스트 설정하기

`api.context.with(ctx, callback)`를 사용하면 컨텍스트를 활성화할 수 있다. `callback`이 실행되는 동안 `context.active`는 `with`에 전달한 컨텍스트를 반환한다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('Key to store a value');
const ctx = api.context.active();

api.context.with(ctx.setValue(key, 'context 2'), async () => {
  // "context 2"가 활성 상태이다
  console.log(api.context.active().getValue(key)); // "context 2"
});
```

`api.context.with(context, callback)`의 반환값은 콜백의 반환값이다. 콜백은 항상 동기로 호출된다.

```typescript
import * as api from '@opentelemetry/api';

const name = await api.context.with(api.context.active(), async () => {
  const row = await db.getSomeValue();
  return row['name'];
});

console.log(name); // name returned by the db
```

활성 컨텍스트 실행은 중첩할 수 있다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('Key to store a value');
const ctx = api.context.active();

// 활성 컨텍스트가 없다
console.log(api.context.active().getValue(key)); // undefined

api.context.with(ctx.setValue(key, 'context 2'), () => {
  // "context 2"가 활성 상태이다
  console.log(api.context.active().getValue(key)); // "context 2"
  api.context.with(ctx.setValue(key, 'context 3'), () => {
    // "context 3"이 활성 상태이다
    console.log(api.context.active().getValue(key)); // "context 3"
  });
  // "context 2"가 활성 상태이다
  console.log(api.context.active().getValue(key)); // "context 2"
});

// 활성 컨텍스트가 없다
console.log(api.context.active().getValue(key)); // undefined
```

### 예시

더 복잡한 다음 예제는 컨텍스트가 수정되지 않고 새 컨텍스트 객체가 생성된다는 것을 보여준다.

```typescript
import * as api from '@opentelemetry/api';

const key = api.createContextKey('Key to store a value');

const ctx = api.context.active(); // Returns ROOT_CONTEXT when no context is active
const ctx2 = ctx.setValue(key, 'context 2'); // does not modify ctx

console.log(ctx.getValue(key)); //? undefined
console.log(ctx2.getValue(key)); //? "context 2"

const ret = api.context.with(ctx2, () => {
  const ctx3 = api.context.active().setValue(key, 'context 3');

  console.log(api.context.active().getValue(key)); //? "context 2"
  console.log(ctx.getValue(key)); //? undefined
  console.log(ctx2.getValue(key)); //? "context 2"
  console.log(ctx3.getValue(key)); //? "context 3"

  api.context.with(ctx3, () => {
    console.log(api.context.active().getValue(key)); //? "context 3"
  });
  console.log(api.context.active().getValue(key)); //? "context 2"

  return 'return value';
});

// 콜백이 반환한 값은 호출자에게 반환된다
console.log(ret); //? "return value"
```
