---
title: 컴포넌트
description: OpenTelemetry를 구성하는 주요 컴포넌트
---

OpenTelemetry는 현재 몇 가지 주요 컴포넌트로 구성된다.

- [명세](#specification)
- [컬렉터](#collector)
- [언어별 API \& SDK 구현](#language-specific-api--sdk-implementations)
  - [계측 라이브러리](#instrumentation-libraries)
  - [익스포터](#exporters)
  - [제로 코드 계측](#zero-code-instrumentation)
  - [리소스 감지기](#resource-detectors)
  - [서비스 간 전파자](#cross-service-propagators)
  - [샘플러](#samplers)
- [쿠버네티스 오퍼레이터](#kubernetes-operator)
- [FaaS(Function as a Service) 자산](#function-as-a-service-assets)

OpenTelemetry를 사용하면 텔레메트리 데이터를 생성하고 내보내기 위한 벤더 전용 SDK와 도구가 필요 없게 된다.

<a id="specification"></a>

## 명세

명세는 모든 구현에 대한 언어 공통 요구 사항과 기대 사항을 기술한다. 용어 정의 외에도 다음을 정의한다.

- **API:** 트레이싱, 메트릭, 로깅 데이터를 생성하고 상관 짓기 위한 데이터
  타입과 연산을 정의한다.
- **SDK:** API의 언어별 구현에 대한 요구 사항을 정의한다. 구성, 데이터 처리,
  내보내기 개념도 여기에서 정의한다.
- **데이터:** 텔레메트리 백엔드가 지원할 수 있는 OpenTelemetry Protocol(OTLP)과
  벤더 중립적 시맨틱 컨벤션을 정의한다.

자세한 내용은 [명세](/docs/specs/)를 참고한다.

<a id="collector"></a>

## 컬렉터

OpenTelemetry 컬렉터(Collector)는 텔레메트리 데이터를 수신, 처리, 내보낼 수 있는 벤더 중립적 프록시다. 여러 형식(예: OTLP, Jaeger, Prometheus, 그리고 다양한 상용/독점 도구)의 텔레메트리 데이터를 수신해 하나 이상의 백엔드로 보낼 수 있다. 또한 텔레메트리 데이터를 내보내기 전에 처리하고 필터링할 수 있다.

자세한 내용은 [컬렉터](/docs/collector/)를 참고한다.

<a id="language-specific-api--sdk-implementations"></a>

## 언어별 API & SDK 구현

OpenTelemetry는 언어 SDK도 제공한다. 이 SDK를 사용하면 원하는 언어로 OpenTelemetry API를 써서 텔레메트리 데이터를 생성하고 선호하는 백엔드로 내보낼 수 있다. 또한 흔히 쓰는 라이브러리와 프레임워크용 계측 라이브러리를 포함해, 애플리케이션의 수동 계측과 연결할 수 있다.

자세한 내용은 [계측](/docs/concepts/instrumentation/)을 참고한다.

<a id="instrumentation-libraries"></a>

### 계측 라이브러리

OpenTelemetry는 지원 언어의 인기 라이브러리와 프레임워크에서 관련 텔레메트리 데이터를 생성하는 다양한 컴포넌트를 지원한다. 예를 들어 HTTP 라이브러리의 인바운드와 아웃바운드 HTTP 요청은 해당 요청에 대한 데이터를 생성한다.

OpenTelemetry가 지향하는 목표는 모든 인기 라이브러리가 기본적으로 옵저버빌리티를 갖추도록 만들어져 별도의 의존성이 필요 없게 되는 것이다.

자세한 내용은 [라이브러리 계측](/docs/concepts/instrumentation/libraries/)을 참고한다.

<a id="exporters"></a>

### 익스포터

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

레지스트리에는 [언어별 익스포터 목록](/ecosystem/registry/?component=exporter&language=)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

<a id="zero-code-instrumentation"></a>

### 제로 코드 계측

해당하는 경우 OpenTelemetry의 언어별 구현은 소스 코드를 건드리지 않고 애플리케이션을 계측하는 방법을 제공한다. 내부 메커니즘은 언어마다 다르지만, 제로 코드 계측은 애플리케이션에 OpenTelemetry API와 SDK 기능을 추가한다. 계측 라이브러리와 익스포터 의존성 집합을 함께 추가할 수도 있다.

자세한 내용은 [제로 코드 계측](/docs/concepts/instrumentation/zero-code/)을 참고한다.

<a id="resource-detectors"></a>

### 리소스 감지기

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 개체를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 파드 이름, 네임스페이스, 그리고 디플로이먼트 이름이 있을 수 있다. 이 속성을 모두 리소스에 포함할 수 있다.

OpenTelemetry의 언어별 구현은 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수와, 프로세스 런타임, 서비스, 호스트, 운영 체제 같은 여러 일반적인 개체에 대한 리소스 감지를 제공한다.

자세한 내용은 [리소스](/docs/concepts/resources/)를 참고한다.

<a id="cross-service-propagators"></a>

### 서비스 간 전파자

전파(propagation)는 서비스와 프로세스 사이에서 데이터를 옮기는 메커니즘이다. 트레이싱에만 국한되지 않지만, 전파를 통해 트레이스는 프로세스와 네트워크 경계를 넘어 임의로 분산된 서비스 전반의 시스템 인과 정보를 만들 수 있다.

대부분의 유스케이스에서 컨텍스트 전파는 계측 라이브러리를 통해 이루어진다. 필요하면 전파자를 직접 사용해 스팬의 컨텍스트나 [배기지(baggage)](/docs/concepts/signals/baggage/) 같은 횡단 관심사를 직렬화하고 역직렬화할 수 있다.

<a id="samplers"></a>

### 샘플러

샘플링은 시스템이 생성하는 트레이스 양을 제한하는 과정이다. OpenTelemetry의 각 언어별 구현은 여러 [헤드 샘플러](/docs/concepts/sampling/#head-sampling)를 제공한다.

자세한 내용은 [샘플링](/docs/concepts/sampling/)을 참고한다.

<a id="kubernetes-operator"></a>

## 쿠버네티스 오퍼레이터

OpenTelemetry Operator는 쿠버네티스 Operator의 구현이다. 이 오퍼레이터는 OpenTelemetry 컬렉터와, OpenTelemetry를 사용하는 워크로드의 자동 계측을 관리한다.

자세한 내용은 [K8s Operator](/docs/platforms/kubernetes/operator/)를 참고한다.

<a id="function-as-a-service-assets"></a>

## FaaS(Function as a Service) 자산

OpenTelemetry는 여러 클라우드 벤더가 제공하는 FaaS(Function-as-a-Service)를 모니터링하는 다양한 방법을 지원한다. OpenTelemetry 커뮤니티는 현재 애플리케이션을 자동 계측할 수 있는 사전 빌드된 Lambda 레이어와, 애플리케이션을 수동 또는 자동 계측할 때 사용할 수 있는 독립 실행형 컬렉터 Lambda 레이어를 제공한다.

자세한 내용은 [Functions as a Service](/docs/platforms/faas/)를 참고한다.
