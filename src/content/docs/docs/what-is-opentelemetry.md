---
title: OpenTelemetry란 무엇인가?
description: OpenTelemetry가 무엇이고 무엇이 아닌지 간략히 설명한다.
---

OpenTelemetry는 다음과 같다.

- 다음을 돕도록 설계된 **[옵저버빌리티](/docs/concepts/observability-primer/#what-is-observability) 프레임워크이자 툴킷**
  - [생성](/docs/concepts/instrumentation/)
  - [내보내기](/docs/concepts/components/#exporters)
  - [수집](/docs/concepts/components/#collector)

  대상은 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/) 같은 [텔레메트리 데이터](/docs/concepts/signals/)다.

- **오픈 소스**이며 **벤더와 도구에 중립적**이다. 즉 [Jaeger](https://www.jaegertracing.io/), [Prometheus](https://prometheus.io/) 같은 오픈 소스 도구와 상용 제품을 포함해 폭넓은 옵저버빌리티 백엔드와 함께 사용할 수 있다. OpenTelemetry 자체는 옵저버빌리티 백엔드가 **아니다**.

OpenTelemetry의 주요 목표는 사용하는 프로그래밍 언어, 인프라, 런타임 환경에 관계없이 애플리케이션과 시스템을 쉽게 계측할 수 있게 하는 것이다.

텔레메트리 데이터의 백엔드(저장)와 프런트엔드(시각화)는 의도적으로 다른 도구에 맡긴다.

<div class="td-max-width-on-larger-screens">

[YouTube 동영상](https://www.youtube.com/watch?v=iEEIabOha8U)

</div>

이 시리즈의 다른 동영상과 추가 자료는 [다음 단계](#what-next)를 참고한다.

## 옵저버빌리티란 무엇인가?

[옵저버빌리티](/docs/concepts/observability-primer/#what-is-observability)는 시스템의 출력을 살펴 내부 상태를 이해하는 능력이다.

소프트웨어에서는 보통 트레이스, 메트릭, 로그 같은 텔레메트리 데이터를 분석해 이를 달성한다.

시스템을 관측 가능하게 만들려면 [계측](/docs/concepts/instrumentation/)해야 한다. 즉 코드가 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)를 내보내야 한다. 그런 다음 계측한 데이터를 옵저버빌리티 백엔드로 보내야 한다.

## 왜 OpenTelemetry인가?

클라우드 컴퓨팅과 마이크로서비스 아키텍처가 확산되고 비즈니스 요구 사항이 갈수록 복잡해지면서, 소프트웨어와 인프라의 [옵저버빌리티](/docs/concepts/observability-primer/#what-is-observability)가 그 어느 때보다 필요해졌다.

OpenTelemetry는 두 가지 핵심 원칙을 따르면서 옵저버빌리티의 필요를 충족한다.

1. 생성한 데이터는 사용자의 것이다. 벤더 종속이 없다.
2. 한 벌의 API와 컨벤션만 배우면 된다.

두 원칙이 결합되어 팀과 조직은 오늘날의 컴퓨팅 환경에 필요한 유연성을 얻는다.

더 알아보려면 OpenTelemetry의 [미션, 비전, 가치](/community/mission/)를 살펴본다.

## OpenTelemetry의 주요 컴포넌트

OpenTelemetry는 다음 주요 컴포넌트로 구성된다.

- 모든 컴포넌트를 위한 [명세](/docs/specs/otel/)
- 텔레메트리 데이터의 형태를 정의하는 표준 [프로토콜](/docs/specs/otlp/)
- 일반적인 텔레메트리 데이터 타입의 표준 명명 체계를 정의하는 [시맨틱 컨벤션](/docs/specs/semconv/)
- 텔레메트리 데이터 생성 방법을 정의하는 API
- 명세, API, 텔레메트리 데이터 내보내기를 구현하는 [언어 SDK](/docs/languages/)
- 일반적인 라이브러리와 프레임워크의 계측을 구현하는 [라이브러리 생태계](/ecosystem/registry)
- 코드 변경 없이 텔레메트리 데이터를 생성하는 자동 계측 컴포넌트
- 텔레메트리 데이터를 수신하고 처리하고 내보내는 프록시인 [OpenTelemetry 컬렉터(Collector)](/docs/collector/)
- [쿠버네티스용 OpenTelemetry Operator](/docs/platforms/kubernetes/operator/), [OpenTelemetry Helm 차트](/docs/platforms/kubernetes/helm/), [FaaS용 커뮤니티 자산](/docs/platforms/faas/) 등 그 밖의 다양한 도구

OpenTelemetry는 기본으로 옵저버빌리티를 제공하도록 OpenTelemetry를 통합한 다양한 [라이브러리, 서비스, 앱](/ecosystem/integrations/)에서 사용된다.

여러 [벤더](/ecosystem/vendors/)가 OpenTelemetry를 지원한다. 그중 상당수는 OpenTelemetry의 상용 지원을 제공하고 프로젝트에 직접 기여한다.

## 확장성

OpenTelemetry는 확장할 수 있도록 설계되었다. 확장 방법의 예는 다음과 같다.

- 사용자 정의 소스의 텔레메트리 데이터를 지원하도록 OpenTelemetry 컬렉터에 리시버 추가
- SDK에 사용자 정의 계측 라이브러리 로드
- 특정 유스케이스에 맞춘 SDK나 컬렉터의 [배포판](/docs/concepts/distributions/) 제작
- OpenTelemetry 프로토콜(OTLP)을 아직 지원하지 않는 사용자 정의 백엔드용 새 익스포터 제작
- 비표준 컨텍스트 전파 형식용 사용자 정의 전파자(propagator) 제작

대부분의 사용자는 OpenTelemetry를 확장할 필요가 없겠지만, 프로젝트는 거의 모든 수준에서 확장할 수 있도록 설계되었다.

<a id="history"></a>

## 역사

OpenTelemetry는 [Cloud Native Computing Foundation](https://www.cncf.io)(CNCF) 프로젝트로, 이전의 두 프로젝트인 [OpenTracing](https://opentracing.io)과 [OpenCensus](https://opencensus.io)가 [합쳐져](https://www.cncf.io/blog/2019/05/21/a-brief-history-of-opentelemetry-so-far/) 탄생했다. 두 프로젝트 모두 코드를 계측하고 텔레메트리 데이터를 옵저버빌리티 백엔드로 보내는 표준이 없다는 같은 문제를 해결하려고 만들어졌다. 어느 쪽도 이 문제를 단독으로 완전히 해결할 수 없었기 때문에, 두 프로젝트는 OpenTelemetry로 합쳐 각자의 강점을 결합하고 하나의 해법을 제공하게 되었다.

현재 OpenTracing이나 OpenCensus를 사용하고 있다면 [마이그레이션 가이드](/docs/compatibility/migration/)에서 OpenTelemetry로 옮기는 방법을 알아볼 수 있다.

<a id="what-next"></a>

## 다음 단계

- [시작하기](/docs/getting-started/) &mdash; 바로 시작한다!
- [OpenTelemetry 개념](/docs/concepts/)을 알아본다.
- [OTel for beginners](https://www.youtube.com/playlist?list=PLVYDBkQ1TdyyWjeWJSjXYUaJFVhplRtvN)나 다른 [재생목록](https://www.youtube.com/@otel-official/playlists)의 [동영상을 시청](https://www.youtube.com/@otel-official)한다.
- **무료 과정**인 [Getting started with OpenTelemetry](/training/#courses)를 포함한 [교육](/training/)에 등록한다.
