---
title: Go 제로 코드 계측
sidebar:
  label: Go
---

Go용 제로 코드 계측은 코드를 전혀 바꾸지 않고 Go 애플리케이션을 계측해, 널리 쓰이는 여러 라이브러리와 프레임워크의 텔레메트리 데이터를 수집하는 방법을 제공한다. OpenTelemetry는 두 가지 방식을 제공한다.

- [OpenTelemetry eBPF Instrumentation(OBI)](/docs/zero-code/obi/)은 빌드를 바꾸지 않고 eBPF를 사용해 실행 중인 Go 애플리케이션에 바깥에서 연결한다.
- [Go 컴파일 타임 계측](/docs/zero-code/go/compile-time/)(`otelc`)은 애플리케이션을 빌드할 때 바이너리에 계측을 주입한다.

어느 방식이 환경에 맞는지 결정하려면 [자동 계측 선택](/docs/zero-code/go/choosing-auto-instrumentation/)을 참고한다.

:::note
이전의 [OpenTelemetry Go Automatic Instrumentation](https://github.com/open-telemetry/opentelemetry-go-instrumentation) 프로젝트는 OBI에 병합되었으며 더 이상 유지 관리되지 않는다. 사용 중이라면 [마이그레이션 가이드](https://github.com/open-telemetry/opentelemetry-go-instrumentation/blob/main/MIGRATION.md)를 따라 OBI로 옮긴다.
:::
