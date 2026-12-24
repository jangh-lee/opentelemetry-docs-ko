---
title: 민감한 데이터 처리
description: OpenTelemetry에서 민감한 데이터를 처리하는 모범 사례와 지침
---

OpenTelemetry를 구현할 때는 민감한 데이터 처리에 주의를 기울이는 것이 매우 중요하다. 텔레메트리 데이터를 수집하면 각종 개인정보 보호 규정과 규정 준수 요구 사항의 적용을 받을 수 있는 민감 정보나 개인 정보를 의도치 않게 수집할 위험이 항상 따른다.

## 사용자의 책임

OpenTelemetry는 텔레메트리 데이터를 수집하지만, 특정 상황에서 어떤 데이터가 민감한지 스스로 판단할 수는 없다. 구현하는 사람은 다음을 책임진다.

- 적용되는 개인정보 보호 법률과 규정 준수 보장
- 텔레메트리 데이터의 민감 정보 보호
- 데이터 수집에 필요한 동의 확보
- 적절한 데이터 처리 및 저장 관행 구현

또한 사용하는 계측 라이브러리가 내보내는 텔레메트리 데이터를 이해하고 검토할 책임도 있다. 이런 라이브러리도 민감한 정보를 수집하고 노출할 수 있기 때문이다.

## 민감한 데이터 고려 사항

어떤 데이터가 민감한지는 상황마다 다르다. 예를 들면 다음과 같다.

- 개인 식별 정보(PII)
- 인증 자격 증명
- 세션 토큰
- 금융 정보
- 건강 관련 데이터
- 사용자 행동 데이터

## 데이터 최소화

텔레메트리로 민감할 수 있는 데이터를 수집할 때는 [데이터 최소화](https://en.wikipedia.org/wiki/Data_minimization) 원칙을 따른다. 즉 다음과 같이 한다.

- 옵저버빌리티 목적에 쓰이는 데이터만 수집한다.
- 꼭 필요하지 않으면 개인 정보를 수집하지 않는다.
- 집계하거나 익명화한 데이터로 같은 목적을 달성할 수 있는지 검토한다.
- 수집하는 속성이 여전히 필요한지 정기적으로 검토한다.

## 민감한 데이터 보호

앞 섹션에서 설명했듯이 민감한 데이터의 수집을 막는 가장 좋은 방법은 민감할 수 있는 데이터를 수집하지 않는 것이다. 하지만 특정 상황에서는 이런 데이터를 수집하고 싶거나, 수집되는 데이터를 완전히 통제할 수 없어 후처리에서 데이터를 걷어 낼 방법이 필요할 수 있다. 다음 제안이 도움이 된다.

[OpenTelemetry 컬렉터](/docs/collector/)는 민감한 데이터 관리에 도움이 되는 여러 프로세서를 제공한다.

- [`attribute` 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/attributesprocessor): 특정 속성을 제거하거나 수정한다.
- [`filter` 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor): 민감한 데이터가 포함된 스팬이나 메트릭 전체를 걸러 낸다.
- [`redaction` 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/redactionprocessor): 허용 속성 목록에 없는 스팬, 로그, 메트릭 데이터 포인트 속성을 삭제한다.
- [`transform` 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor): 정규 표현식으로 데이터를 변환한다.

### 사용자 정보 삭제 및 해싱

다음 `attribute` 프로세서 구성은 민감한 [`user`](/docs/specs/semconv/registry/user/) 정보 중 `user.email`을 해싱하고 `user.full_name`을 삭제한다.

```yaml
processors:
  attributes/example:
    actions:
      - key: user.email
        action: hash
      - key: user.full_name
        action: delete
```

### `user.id`를 `user.hash`로 교체

다음 `transform` 프로세서 구성은 `user.id`를 제거하고 `user.hash`로 교체하는 데 사용할 수 있다.

```yaml
transform:
  trace_statements:
    - context: span
      statements:
        - set(attributes["user.hash"], SHA256(attributes["user.id"]))
        - delete_key(attributes, "user.id")
```

:::caution[익명화를 위한 해싱의 위험과 한계]
입력 공간이 작고 예측 가능하면(예: 숫자로 된 사용자 ID) 해시는 사실상 되돌릴 수 있으므로, 사용자의 ID나 이름을 해싱해도 필요한 수준의 익명화가 이루어지지 않을 수 있다.
:::

### IP 주소 자르기

해싱의 대안으로 데이터를 자르거나 공통 접두사 또는 접미사로 묶을 수 있다. 예를 들어 다음에 적용할 수 있다.

- 날짜: 연도 또는 연도와 월만 남기고 일은 버린다.
- 이메일 주소: 로컬 부분을 버리고 도메인만 남긴다.
- IP 주소: IPv4는 마지막 옥텟, IPv6는 마지막 80비트를 버린다.

다음 `transform` 프로세서 구성은 `client.address` 속성의 마지막 옥텟을 버린다.

```yaml
transform:
  trace_statements:
    - context: span
      statements:
        - replace_pattern(attributes["client.address"], "\\.\\d+$", ".0")
```

### redaction 프로세서로 속성 삭제

마지막으로 `redaction` 프로세서로 특정 속성을 삭제하는 예제는 컬렉터 구성 보안 모범 사례 페이지의 ["민감한 데이터 제거"](/docs/security/config-best-practices/#scrub-sensitive-data) 섹션에서 볼 수 있다.
