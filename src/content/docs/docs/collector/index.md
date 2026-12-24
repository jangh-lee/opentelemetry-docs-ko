---
title: 컬렉터
description: 텔레메트리 데이터를 수신, 처리, 내보내는 벤더 중립적인 방법.
---

![Jaeger, OTLP, Prometheus 연동을 보여주는 OpenTelemetry 컬렉터 다이어그램](../../../../assets/docs/collector/img/otel-collector.svg)

## 소개

OpenTelemetry 컬렉터는 텔레메트리 데이터를 수신, 처리, 내보내는 방법의 벤더 중립적인 구현을 제공한다. 여러 에이전트나 컬렉터를 실행하고 운영하고 유지 관리할 필요가 없어진다. 확장성이 더 좋고, 오픈 소스 옵저버빌리티 데이터 형식(예: Jaeger, Prometheus, Fluent Bit 등)을 지원하며 하나 이상의 오픈 소스 또는 상용 백엔드로 보낼 수 있다.

## 목표

- _사용성_: 합리적인 기본 구성을 갖추고, 널리 쓰이는 프로토콜을 지원하며, 설치
  직후 바로 실행되어 수집한다.
- _성능_: 다양한 부하와 구성에서 매우 안정적이고 성능이 좋다.
- _옵저버빌리티_: 관찰 가능한 서비스의 모범이다.
- _확장성_: 핵심 코드를 건드리지 않고 사용자 정의할 수 있다.
- _통합_: 단일 코드베이스로, 에이전트나 컬렉터로 배포할 수 있으며 트레이스,
  메트릭, 로그를 지원한다.

<a id="when-to-use-a-collector"></a>

## 컬렉터를 사용하는 경우

대부분의 언어별 계측 라이브러리에는 널리 쓰이는 백엔드와 OTLP용 익스포터가 있다. 그렇다면 다음이 궁금할 수 있다.

> 각 서비스가 백엔드로 직접 보내는 대신 컬렉터를 사용해 데이터를 보내는 것은
> 어떤 상황에서인가?

OpenTelemetry를 시험해 보고 시작할 때는 데이터를 백엔드로 직접 보내는 것이 빠르게 가치를 얻는 좋은 방법이다. 개발 환경이나 소규모 환경에서도 컬렉터 없이 괜찮은 결과를 얻을 수 있다.

하지만 일반적으로는 서비스와 함께 컬렉터를 사용하는 것을 권장한다. 서비스는 데이터를 빠르게 넘길 수 있고, 컬렉터는 재시도, 배치, 암호화, 민감한 데이터 필터링 같은 추가 처리를 맡을 수 있기 때문이다.

[컬렉터 설정](/docs/collector/quick-start/)도 생각보다 쉽다. 각 언어의 기본 OTLP 익스포터는 로컬 컬렉터 엔드포인트를 가정하므로, 컬렉터를 실행하면 자동으로 텔레메트리를 받기 시작한다.

## 컬렉터 보안

모범 사례를 따라 컬렉터를 안전하게 [호스팅](/docs/security/hosting-best-practices/)하고 [구성](/docs/security/config-best-practices/)한다.

## 상태

**컬렉터**의 상태는 [mixed](/docs/specs/otel/document-status/#mixed)다. 핵심 컬렉터 컴포넌트의 [안정성 수준](https://github.com/open-telemetry/opentelemetry-collector#stability-levels)이 현재 섞여 있기 때문이다.

**컬렉터 컴포넌트**는 성숙도 수준이 서로 다르다. 각 컴포넌트의 안정성은 해당 `README.md`에 문서화되어 있다. 사용할 수 있는 모든 컬렉터 컴포넌트 목록은 [레지스트리](/ecosystem/registry/?language=collector)에서 확인할 수 있다.

컬렉터 소프트웨어 산출물은 대상 사용자에 따라 일정 기간 지원이 보장된다. 이 지원에는 최소한 치명적인 버그와 보안 문제의 수정이 포함된다. 자세한 내용은 [지원 정책](https://github.com/open-telemetry/opentelemetry-collector/blob/main/VERSIONING.md)을 참고한다.

<a id="releases"></a>

## 배포판과 릴리스

[최신 릴리스](https://github.com/open-telemetry/opentelemetry-collector-releases/releases/latest)를 포함한 컬렉터 배포판과 릴리스 정보는 [배포판](/docs/collector/distributions/)을 참고한다.
