---
title: .NET
description: OpenTelemetry의 .NET 언어별 구현.
---

OpenTelemetry .NET 문서에 온 것을 환영한다. 이 절에서는 .NET에서 OpenTelemetry
API와 SDK를 사용해 메트릭, 로그, 트레이스 같은 텔레메트리 데이터를 생성하고
수집하는 방법을 소개한다.

이 페이지들은 OpenTelemetry .NET을 시작하고 현재 기능과 상태를 파악하는 데 도움을
주기 위한 것이다.

## 상태와 릴리스

OpenTelemetry .NET의 주요 기능 컴포넌트의 현재 상태는 다음과 같다.

| Traces | Metrics | Logs |
| ------------------- | -------------------- | ----------------- |
| [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) | [Stable](/docs/specs/otel/versioning-and-stability/#stable) |

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-dotnet/releases/latest)를 포함한 릴리스는 [Releases](https://github.com/open-telemetry/opentelemetry-dotnet/releases)를 참고한다.

## 버전 지원

OpenTelemetry .NET은 .NET Framework 3.5 SP1을 제외하고, 공식 지원되는 모든 버전의
[.NET](https://dotnet.microsoft.com/download/dotnet)과
[.NET Framework](https://dotnet.microsoft.com/download/dotnet-framework)를 지원한다.

## 시그널

OpenTelemetry .NET은 다음 시그널을 지원한다.

- [트레이스](/docs/languages/dotnet/traces/): .NET 애플리케이션에서 분산 트레이스를
  수집하는 방법을 알아본다.
- [메트릭](/docs/languages/dotnet/metrics/): .NET 애플리케이션에서 메트릭을
  수집하는 방법을 알아본다.
- [로그](/docs/languages/dotnet/logs/): .NET 애플리케이션에서 로그를 수집하는
  방법을 알아본다.

## 리포지터리

OpenTelemetry .NET은 다음 리포지터리로 구성된다.

- [OpenTelemetry .NET](https://github.com/open-telemetry/opentelemetry-dotnet)
- [OpenTelemetry .NET Contrib](https://github.com/open-telemetry/opentelemetry-dotnet-contrib)
- [OpenTelemetry .NET Automatic Instrumentation](https://github.com/open-telemetry/opentelemetry-dotnet-instrumentation)
