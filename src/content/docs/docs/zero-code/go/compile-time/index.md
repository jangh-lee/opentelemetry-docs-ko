---
title: Go 컴파일 타임 계측
description: 코드 변경 없이 빌드 타임에 Go 애플리케이션을 계측한다.
sidebar:
  label: 컴파일 타임
---

Go용 컴파일 타임 계측은 빌드 중에 애플리케이션을 자동으로 계측해, 소스 코드를 전혀 바꾸지 않고 널리 쓰이는 여러 라이브러리와 프레임워크의 텔레메트리를 수집한다. Go 빌드 과정에 연결해 애플리케이션이 컴파일될 때 계측을 주입하는 방식이므로, 결과 바이너리에 계측 코드가 포함되며 런타임 에이전트가 필요 없다.

:::note
이 프로젝트는 v1.0.0부터 안정 상태이며 프로덕션에 사용할 수 있다. 개발 상황을 따라가거나 참여하려면 [opentelemetry-go-compile-instrumentation 리포지터리](https://github.com/open-telemetry/opentelemetry-go-compile-instrumentation)를 방문한다.
:::

## 동작 방식

`otelc` 도구는 일반 `go build` 호출을 감싼다. 빌드 중에 다음을 수행한다.

1. Go 툴체인의 `-toolexec` 메커니즘을 사용해 각 패키지의 컴파일을 가로챈다.
2. 텔레메트리 훅이 들어갈 위치를 설명하는 계측 규칙 집합과 패키지 및 함수를 대조한다.
3. 일치한 함수에 가벼운 훅 지점을 주입하고 OpenTelemetry 계측 코드에 연결한다.

계측이 컴파일 타임에 바이너리에 포함되므로 직접 통제할 수 없는 서드파티 의존성도 다루며, 런타임 연결이나 시작 단계가 추가되지 않는다.

## 언제 사용하는가

컴파일 타임 계측은 Go의 여러 [제로 코드](/docs/concepts/instrumentation/zero-code/) 방식 중 하나다. [Auto SDK](/docs/zero-code/go/autosdk/)를 보완하며, eBPF 기반 계측은 [OBI](/docs/zero-code/obi/)로 사용할 수 있다. 컴파일 타임 계측은 빌드 파이프라인은 수정할 수 있지만 소스 코드는 수정할 수 없거나, 서드파티 라이브러리 내부를 계측하고 싶거나, 애플리케이션 옆에서 특권 에이전트를 실행할 수 없을 때 적합하다.
