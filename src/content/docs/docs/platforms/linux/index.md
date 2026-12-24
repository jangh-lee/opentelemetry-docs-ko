---
title: Linux 호스트의 OpenTelemetry
description: OpenTelemetry를 시스템 패키지로 설치해 Linux 호스트에서 실행되는 애플리케이션을 자동으로 계측한다.
sidebar:
  label: Linux
---

OpenTelemetry 설정 방법은 대개 애플리케이션이 실행되는 곳에 따라 달라진다. [쿠버네티스](/docs/platforms/kubernetes/)는 OpenTelemetry Operator 덕분에, [Functions as a Service](/docs/platforms/faas/)는 OpenTelemetry Lambda 레이어 덕분에 상당 부분 자동화되어 있다. 하지만 많은 Java, .NET, Node.js, Python 애플리케이션은 Linux 호스트에서 직접 실행되며, 이런 애플리케이션을 계측하려면 전통적으로 에이전트를 직접 내려받고 환경 변수를 손수 연결해야 했다.

[OpenTelemetry Packaging SIG](https://github.com/open-telemetry/opentelemetry-packaging)는 OpenTelemetry를 호스트 자체의 의존성으로 만드는 **시스템 패키지**를 제공한다. 패키지 하나를 설치하고 애플리케이션을 재시작하면 호스트의 Java, .NET, Node.js, Python 프로세스가 자동으로 계측되어 텔레메트리를 내보내기 시작한다.

## 동작 방식

`opentelemetry` 패키지는 다음에 의존하는 메타패키지다.

- [OpenTelemetry Injector](https://github.com/open-telemetry/opentelemetry-injector). 프로세스가 시작될 때 지원 런타임이 해당 자동 계측을 로드하도록 동적 링커를 구성한다.
- Java, .NET, Node.js, Python용 언어별 자동 계측 패키지

설치하면 인젝터는 호스트에서 새로 시작되는 동적 링크 프로세스 전부에 붙는다. 실제 효과는 지원 런타임의 프로세스에만 나타나며, 해당 자동 계측을 로드한다. OpenTelemetry SDK가 없는 런타임의 프로세스는 영향을 받지 않는다. 이미 실행 중이던 애플리케이션은 재시작한 뒤에 계측된다. 기본적으로 텔레메트리는 `localhost`의 `4317`(gRPC)과 `4318`(HTTP) 포트로 OTLP를 사용해 내보내므로, 일반적으로 로컬 [OpenTelemetry 컬렉터](/docs/collector/)를 실행해 수신하고 전달한다. 컬렉터 자체는 [OpenTelemetry Collector Releases](https://github.com/open-telemetry/opentelemetry-collector-releases) 프로젝트가 시스템 패키지로 배포한다. 이를 이 시스템 패키지 리포지터리에 통합하는 작업은 [opentelemetry-collector-releases#1561](https://github.com/open-telemetry/opentelemetry-collector-releases/issues/1561)에서 추적한다.

Packaging SIG와 OBI SIG는 [OpenTelemetry eBPF Instrumentation](/docs/zero-code/obi/)도 시스템 패키지로 제공해, 제로 코드 계측을 Go, Rust, C++ 같은 추가 런타임으로 확장할 계획이다.

## 시작하기

- [설치](/docs/platforms/linux/installation/): 리포지터리를 추가하고 Debian, Ubuntu, Fedora, RHEL 및 파생 배포판에 패키지를 설치한다.
- [구성](/docs/platforms/linux/configuration/): 인젝터가 컬렉터나 백엔드를 가리키도록 설정한다.

## 상태와 제한 사항

> [OpenTelemetry 컬렉터](/docs/collector/)는 아직 기본 메타패키지에 포함되지 않으므로 당분간은 별도로 설치해 실행한다.
>
> Packaging SIG는 최종 사용자의 피드백을 적극적으로 찾고 있다. 패키지를 사용해 보고 [opentelemetry-packaging](https://github.com/open-telemetry/opentelemetry-packaging) 리포지터리에 이슈를 등록해 주기 바란다.

## 더 알아보기

- 블로그 게시물: [One-command OpenTelemetry setup on Linux hosts](/blog/2026/packaging-first-repo/)
- [opentelemetry-packaging](https://github.com/open-telemetry/opentelemetry-packaging) 리포지터리와 주간 SIG 회의
