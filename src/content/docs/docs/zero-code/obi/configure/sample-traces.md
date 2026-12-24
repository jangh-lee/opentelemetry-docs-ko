---
title: OBI OpenTelemetry 트레이스 샘플링 구성
description: OpenTelemetry 트레이스 샘플링 방법을 구성한다.
sidebar:
  label: 트레이스 샘플링
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2에서는 최상위 `tracer_provider.sampler` 필드로 샘플링을 구성한다. [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

OBI는 트레이스 샘플링 비율을 구성하는 표준 OpenTelemetry 환경 변수를 받는다.

YAML 섹션: `otel_traces_export.sampler`

이 컴포넌트는 YAML 구성의 `otel_traces_export.sampler` 섹션이나 환경 변수로 구성할 수 있다.

```yaml
otel_traces_export:
  sampler:
    name: 'traceidratio'
    arg: '0.1'
```

| YAML<p>환경 변수</p> | 설명 | 타입 | 기본값 |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------- |
| `name`<p>`OTEL_TRACES_SAMPLER`</p> | 샘플러 이름을 지정한다. [OpenTelemetry 명세](/docs/languages/sdk-configuration/general/#otel_traces_sampler)의 표준 샘플러 이름을 받는다. 자세한 내용은 [샘플러 이름](#sampler-name)을 참고한다. | string | `parentbased_always_on` |
| `arg`<p>`OTEL_TRACES_SAMPLER_ARG`</p> | 선택한 샘플러의 인자를 지정한다. `traceidratio`와 `parentbased_traceidratio`만 인자가 필요하다. 자세한 내용은 [샘플러 인자](#sampler-argument)를 참고한다. | string | (unset) |

<a id="sampler-name"></a>

## 샘플러 이름

`name` 속성은 다음 표준 샘플러 이름을 받는다.

- `always_on`: 모든 트레이스를 샘플링한다. 트래픽이 많은 애플리케이션에서 이
  샘플러를 사용할 때는 주의한다. 모든 요청마다 새 트레이스가 시작되고
  내보내진다
- `always_off`: 트레이스를 샘플링하지 않는다
- `traceidratio`: 트레이스의 지정한 비율(`arg` 속성으로 지정)을 샘플링한다.
  비율은 0과 1 사이의 실수여야 한다. 예를 들어 값이 `"0.5"`이면 트레이스의
  50%를 샘플링한다. 1 이상의 비율은 항상 샘플링한다. 0 미만의 비율은 0으로
  처리한다. 부모 트레이스의 샘플링 구성을 따르려면
  `parentbased_traceidratio` 샘플러를 사용한다
- `parentbased_always_on`(기본값): `always_on` 샘플러의 부모 기반 버전
- `parentbased_always_off`: `always_off` 샘플러의 부모 기반 버전
- `parentbased_traceidratio`: `traceidratio` 샘플러의 부모 기반 버전

부모 기반 샘플러는 트레이싱 대상 스팬의 부모에 따라 다르게 동작하는 복합 샘플러이다. 스팬에 부모가 없으면 루트 샘플러로 샘플링을 결정한다. 스팬에 부모가 있으면 샘플링 구성은 샘플링 부모에 따라 달라진다.

<a id="sampler-argument"></a>

## 샘플러 인자

`arg` 속성은 선택한 샘플러의 인자를 지정한다. `traceidratio`와 `parentbased_traceidratio`만 인자가 필요하다.

YAML에서는 이 값을 반드시(MUST) 문자열로 제공해야 한다. 값이 숫자이더라도 YAML 파일에서 따옴표로 감싼다(예: `arg: "0.25"`).

Config v1에서는 지원하지 않는 샘플러 이름을 지정하거나 샘플러 인자를 샘플링 비율로 파싱할 수 없으면, OBI가 경고를 기록하고 기본 샘플러 `parentbased_always_on`으로 대체한다.
