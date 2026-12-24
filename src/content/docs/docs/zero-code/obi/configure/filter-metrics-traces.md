---
title: 속성 값으로 메트릭과 트레이스 필터링
description: 속성 값으로 메트릭과 트레이스를 필터링하도록 OBI를 구성한다.
sidebar:
  label: 데이터 필터링
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

속성 값을 기준으로, 보고하는 메트릭과 트레이스를 아주 구체적인 이벤트 유형으로 제한하고 싶을 수 있다(예: 네트워크 메트릭을 필터링해 TCP 트래픽만 보고).

`filter` YAML 섹션을 사용하면 애플리케이션 메트릭과 네트워크 메트릭을 모두 속성 값으로 필터링할 수 있다. 구조는 다음과 같다.

```yaml
filter:
  application:
    # 애플리케이션 메트릭을 제한하는 속성 일치 조건의 맵
  network:
    # 네트워크 메트릭을 제한하는 속성 일치 조건의 맵
```

애플리케이션 및 네트워크 패밀리의 메트릭 목록과 그 속성은 [OBI가 내보내는 메트릭](/docs/zero-code/obi/metrics/) 문서를 확인한다.

`application`과 `network` 필터 섹션은 각각 맵이며, 각 키는 속성 이름(프로메테우스 또는 OpenTelemetry 형식)이고 값은 문자열 또는 숫자 matcher다(아래 참고). 문자열 일치에는 `match`나 `not_match` 속성을 사용할 수 있다. 두 속성 모두 [glob과 비슷한](https://github.com/gobwas/glob) 문자열(전체 값이거나 와일드카드 포함)을 받는다. `match` 속성을 설정하면 OBI는 해당 속성이 지정한 값과 일치하는 메트릭과 트레이스만 보고한다. `not_match` 속성은 `match`의 부정이다.

다음 예시는 UDP 프로토콜을 제외하고, 대상 포트가 53인 연결의 네트워크 메트릭을 보고한다.

```yaml
filter:
  network:
    transport:
      not_match: UDP
    dst_port:
      match: '53'
```

## 숫자 필터

OBI v0.6.0부터는 숫자 필터도 사용할 수 있다. 예를 들어 다음은 서버 포트가 8000 이상인 모든 스팬을 포함한다.

```yaml
filter:
  application:
    server.port:
      greater_equals: 8000
```

사용할 수 있는 matcher는 다음과 같다.

- greater_than
- greater_equals
- equals
- not_equals
- less_equals
- less_than

숫자 필터와 문자열 matcher는 함께 사용할 수 있다.

```yaml
filter:
  network:
    transport:
      not_match: UDP
    dst_port:
      less_than: 1024
```
