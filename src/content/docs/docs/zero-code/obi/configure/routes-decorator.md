---
title: OBI 라우트 데코레이터 구성
description: OBI가 파이프라인의 다음 단계로 데이터를 보내기 전에 라우트 데코레이터 컴포넌트를 구성한다.
sidebar:
  label: 라우트 데코레이터
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

YAML 섹션: `routes`

v0.14.0부터 OBI는 Django, FastAPI, Flask, Rails, .NET, Symfony, Laravel, Slim 애플리케이션에서 프레임워크에 정의된 HTTP 라우트를 수집할 수 있다. 프레임워크 라우트가 있으면 `patterns`에 해당 라우트를 나열하지 않아도 카디널리티가 낮은 `http.route`가 제공된다. OBI가 라우트를 수집할 수 없는 애플리케이션에는 패턴이나 휴리스틱 모드를 구성한다.

v0.15.2에서는 라우트 수집이 Rails GraphQL 엔진과 더 많은 .NET 엔드포인트 형식도 지원한다. 여기에는 라우트 그룹, MVC와 Razor Pages, 헬스 체크, SignalR, Blazor 엔드포인트가 포함된다.

이 컴포넌트는 YAML 구성의 `routes` 섹션이나 환경 변수로 구성할 수 있다.

라우트 정보 추가 방식을 사용자 정의하려면 YAML 파일에서 이 섹션을 구성한다. `routes` 섹션을 제공하지 않으면 OBI는 기본 라우트 파이프라인 단계를 만들고 `heuristic` 라우트 데코레이터를 사용한다. 특정 언어의 프레임워크 라우트 수집을 비활성화하려면 `discovery.disabled_route_harvesters`를 설정한다.

예를 들면 다음과 같다.

```yaml
routes:
  patterns:
    - /basic/:rnd
  unmatched: path
  ignored_patterns:
    - /metrics
  ignore_mode: traces
```

| YAML | 설명 | 타입 | 기본값 |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | --------- |
| `patterns` | 일치시켜 `http.route` 속성을 설정할 URL 경로 패턴 목록. [패턴](#patterns)을 참고한다. | list of strings | (unset) |
| `ignored_patterns` | 무시할 URL 경로 패턴 목록. 일치하면 트레이스/메트릭 이벤트를 버린다. [무시 패턴](#ignored-patterns)을 참고한다. | list of strings | (unset) |
| `ignore_mode` | `ignored_patterns`를 사용할 때 어떤 종류의 이벤트를 무시할지 세분한다. [무시 모드](#ignore-mode)를 참고한다. | string | all |
| `unmatched` | 트레이스의 HTTP 경로가 어떤 `patterns` 항목과도 일치하지 않을 때의 처리 방식을 지정한다. [불일치 처리](#unmatched)를 참고한다. | string | heuristic |
| `wildcard_char` | 휴리스틱 모드가 대체하는 경로 구성 요소에 사용할 문자. [와일드카드 문자](#wildcard-char)를 참고한다. | string | `*` |
| `max_path_segment_cardinality` | `low-cardinality` 모드에서 서비스별 경로 세그먼트당 서로 다른 값의 최대 개수. `0`이면 제한을 비활성화한다. [저카디널리티 모드](#low-cardinality-mode)를 참고한다. | integer | `10` |

<a id="patterns"></a>

## 패턴

OBI는 제공한 URL 경로 패턴을 일치시켜 `http.route` 트레이스/메트릭 속성을 설정한다. 생성되는 메트릭의 카디널리티를 줄이려면 가능한 한 `routes` 속성을 사용한다.

각 라우트 패턴은 경로 세그먼트를 묶는 태그가 들어간 URL 경로이다. 매처 태그는 `:name` 형식이나 `{name}` 형식을 사용할 수 있다.

예를 들어 다음 패턴을 정의한다고 하자.

```yaml
routes:
  patterns:
    - /user/{id}
    - /user/{id}/basket/{product}
```

다음 HTTP 경로를 가진 트레이스에는 동일한 `http.route='/user/{id}'` 속성이 붙는다.

```text
/user/123
/user/456
```

다음 HTTP 경로를 가진 트레이스에는 동일한 `http.route='/user/{id}'/basket/{product}` 속성이 붙는다.

```text
/user/123/basket/1
/user/456/basket/3
```

라우트 매처는 경로 접두사를 일치시키는 와일드카드 문자 `*`도 지원한다. 예를 들어 다음 패턴을 정의한다고 하자.

```yaml
routes:
  patterns:
    - /user/*
```

HTTP 경로가 `/user`로 시작하는 트레이스는(`/user` 자체 포함) 모두 `/user/*` 라우트에 일치한다. 다음 경로는 모두 `/user/*`로 일치한다.

```text
/user
/user/123
/user/123/basket/1
/user/456/basket/3
```

<a id="ignored-patterns"></a>

## 무시 패턴

OBI는 제공한 URL 경로를 정의한 패턴과 일치시켜, `ignored_patterns` 중 하나라도 일치하면 트레이스나 메트릭 이벤트를 버린다. `ignored_patterns` 필드의 형식은 `patterns` 필드와 같다. 무시 패턴은 와일드카드 옵션을 사용하거나 사용하지 않고 정의할 수 있다. 예를 들어 다음 무시 패턴을 정의한다고 하자.

```yaml
routes:
  ignored_patterns:
    - /health
    - /v1/*
```

경로가 `/v1`로 시작하거나 `/health`와 같은 이벤트는 모두 무시된다.

개발용 경로나 서비스 상태 모니터링 경로가 트레이스나 메트릭으로 기록되지 않게 하려는 경우에 유용하다.

<a id="ignore-mode"></a>

## 무시 모드

이 속성은 `ignored_patterns` 속성과 함께 사용해 어떤 종류의 이벤트를 무시할지 세분한다.

`ignore_mode` 속성에 사용할 수 있는 값은 다음과 같다.

- `all`은 `ignored_patterns`에 일치하는 **메트릭**과 **트레이스**를 모두
  버린다
- `traces`는 `ignored_patterns`에 일치하는 **트레이스**만 버리며 메트릭 이벤트는
  무시하지 않는다
- `metrics`는 `ignored_patterns`에 일치하는 **메트릭**만 버리며 트레이스 이벤트는
  무시하지 않는다

특정 종류의 이벤트만 무시하고 싶을 수 있다. 예를 들어 헬스 체크 API의 성능 메트릭은 알고 싶지만 트레이스 데이터베이스에 그 트레이스 레코드가 쌓이는 부담은 피하고 싶은 경우이다. 이때는 `ignore_mode` 속성을 `traces`로 설정한다. 그러면 `ignored_patterns`에 일치하는 트레이스만 버려지고 메트릭은 계속 기록된다.

<a id="unmatched"></a>

## 불일치 처리

이 속성은 트레이스의 HTTP 경로가 어떤 `patterns` 항목과도 일치하지 않을 때의 처리 방식을 지정한다.

`unmatched` 속성에 사용할 수 있는 값은 다음과 같다.

- `unset`은 `http.route` 속성을 설정하지 않는다
- `path`는 `http.route` 필드 속성에 경로 값을 복사한다. 이 옵션은 수집 측에서
  카디널리티 폭발을 일으킬 수 있다
- `wildcard`는 `http.route` 필드 속성을 별표 기반의 일반 값 `/**`로 설정한다
- `low-cardinality`는 휴리스틱 규칙을 적용하고, `max_path_segment_cardinality`로
  서비스별 경로 세그먼트의 서로 다른 값 수도 제한한다
- `heuristic`은 다음 규칙에 따라 경로 값에서 `http.route` 필드 속성을 자동으로
  도출한다.
  - 숫자나 ASCII 알파벳(또는 `-`와 `_`) 이외의 문자가 있는 경로 구성 요소는
    `wildcard_char`로 대체한다
  - 단어처럼 보이지 않는 알파벳 구성 요소는 `wildcard_char`로
    대체한다

`unmatched: ''`를 명시적으로 설정하면 OBI는 빈 값을 `wildcard`로 처리한다. `unmatched`를 생략하면 OBI 기본 구성은 `heuristic`을 사용한다.

<a id="wildcard-char"></a>

## 와일드카드 문자

이 속성은 `unmatched: heuristic`과 함께 사용해 휴리스틱 모드가 식별한 경로 구성 요소를 어떤 문자로 대체할지 선택한다. 기본적으로 OBI는 별표 `'*'`를 사용한다. 값은 따옴표로 감싸야 하며 문자 하나여야 한다.

## 휴리스틱 라우트 데코레이터 모드

`heuristic` 데코레이터는 최선을 다해 동작하는(best effort) 라우트 데코레이터이며, 일부 상황에서는 여전히 카디널리티 폭발로 이어질 수 있다. 예를 들어 GitHub URL 경로는 `heuristic` 라우트 데코레이터가 통하지 않는 좋은 예이다. URL 경로가 디렉터리 트리처럼 구성되기 때문이다. 이 경우 모든 경로가 고유하게 남아 카디널리티 폭발로 이어진다.

URL 경로 패턴이 일정한 구조를 따르고 고유 ID가 숫자나 무작위 문자로 이루어진다면, `heuristic` 데코레이터는 손이 적게 드는 구성 옵션으로 쓸 만하다. 예를 들어 다음의 가상 Google Docs URL은 카디널리티가 낮은 형태로 올바르게 축약된다.

아래의 두 URL 경로는

```text
document/d/CfMkAGbE_aivhFydEpaRafPuGWbmHfG/edit (no numbers in the ID)
document/d/C2fMkAGb3E_aivhFyd5EpaRafP123uGWbmHfG/edit
```

다음과 같이 카디널리티가 낮은 라우트로 변환된다(기본 `wildcard_char` 사용).

```text
document/d/*/edit
```

<a id="low-cardinality-mode"></a>

## 저카디널리티 모드

`unmatched: low-cardinality`는 먼저 휴리스틱 분류기를 적용한 뒤 서비스별로 각 경로 세그먼트의 서로 다른 값을 추적한다. 세그먼트가 `max_path_segment_cardinality`에 도달하면 OBI는 새로 나타나는 값을 `wildcard_char`로 대체한다. 이 카디널리티 상한을 비활성화하려면 한도를 `0`으로 설정한다.
