---
title: 용어집
description: OpenTelemetry에서 사용하는 텔레메트리 용어의 정의와 표기 규칙.
---

이 용어집은 OpenTelemetry 프로젝트에서 새롭게 쓰는 용어와 [개념](/docs/concepts/)을 정의하고, 옵저버빌리티 분야에서 흔히 쓰는 용어가 OpenTelemetry에서 어떤 의미로 쓰이는지 분명히 한다.

도움이 되는 경우 철자와 대소문자 표기도 설명한다. 예를 들어 [OpenTelemetry](#opentelemetry)와 [OTel](#otel)을 참고한다.

## 용어

### 집계(Aggregation)

프로그램 실행 중 일정 시간 구간에 일어난 여러 측정값을 결합해 그 측정값에 대한 정확한 또는 추정한 통계를 만드는 과정이다. [메트릭](#metric) [데이터 소스](#data-source)에서 사용한다.

<a id="api"></a>

### API

Application Programming Interface. OpenTelemetry 프로젝트에서는 [데이터 소스](#data-source)별로 텔레메트리 데이터를 생성하는 방식을 정의하는 데 사용한다.

<a id="application"></a>

### 애플리케이션

최종 사용자나 다른 애플리케이션을 위해 설계한 하나 이상의 [서비스](#service)다.

### APM

Application Performance Monitoring(애플리케이션 성능 모니터링)은 소프트웨어 애플리케이션과 그 성능(속도, 신뢰성, 가용성 등)을 모니터링해 문제를 감지하고, 알림을 보내며, 근본 원인을 찾는 도구를 제공하는 것이다.

<a id="attribute"></a>

### 속성(Attribute)

[메타데이터](#metadata)를 가리키는 OpenTelemetry 용어다. 텔레메트리를 생성하는 개체에 키-값 정보를 추가한다. [시그널](#signal)과 [리소스](#resource) 전반에서 사용한다. [속성 명세](/docs/specs/otel/common/#attributes)를 참고한다.

### 자동 계측

최종 사용자가 애플리케이션의 소스 코드를 수정할 필요가 없는 텔레메트리 수집 방법을 말한다. 방법은 프로그래밍 언어마다 다르며, 바이트코드 주입이나 몽키 패칭이 그 예다.

<a id="baggage"></a>

### 배기지

이벤트와 서비스 사이의 인과 관계를 확립하는 데 도움이 되도록 [메타데이터](#metadata)를 전파하는 메커니즘이다. [배기지 명세](/docs/specs/otel/baggage/api/)를 참고한다.

### 카디널리티(Cardinality)

주어진 [속성](#attribute) 또는 속성 집합이 가질 수 있는 고유한 값의 개수다. 카디널리티가 높다는 것은 고유한 값이 많다는 뜻이며, 텔레메트리 백엔드의 성능과 저장 요구량, [메트릭](#metric) SDK가 사용하는 메모리에 영향을 줄 수 있다. 예를 들어 `user_id` 속성은 카디널리티가 높고, "200", "404", "500" 같은 값을 갖는 `status_code` 속성은 카디널리티가 낮다.

### 카디널리티 제한(Cardinality limit)

[메트릭](#metric) SDK가 하나의 메트릭 스트림에서 추적하는 고유한 속성 조합 수의 구성 가능한 최댓값으로, 메모리 사용량을 제한하는 데 쓴다. 한도에 도달하면 이후의 조합은 `otel.metric.overflow=true` 속성으로 식별되는 단일 오버플로 데이터 포인트로 집계된다. [카디널리티 제한](/docs/concepts/signals/metrics/#cardinality-limits)을 참고한다.

### 클라이언트 라이브러리

[계측된 라이브러리](#instrumented-library)를 참고한다.

### 클라이언트 사이드 앱

사설 인프라 안에서 실행되지 않고 보통 최종 사용자가 직접 사용하는 [애플리케이션](#application)의 컴포넌트다. 브라우저 앱, 모바일 앱, IoT 장치에서 실행되는 앱이 그 예다.

<a id="collector"></a>

### 컬렉터

[OpenTelemetry 컬렉터](/docs/collector/), 줄여서 컬렉터(Collector)는 텔레메트리 데이터를 수신, 처리, 내보내는 벤더 중립적 구현이다. 에이전트나 게이트웨이로 배포할 수 있는 단일 바이너리다.

> **표기**: [OpenTelemetry Collector](/docs/collector/)를 가리킬 때는 항상
> Collector를 대문자로 시작한다. "Collector configuration"처럼 Collector를
> 형용사로 쓸 때는 "Collector"만 사용한다.

### Contrib

여러 [계측 라이브러리](#instrumentation-library)와 [컬렉터](#collector)는 핵심 기능 모음과, 벤더 `Exporters`를 포함한 비핵심 기능을 위한 전용 contrib 리포지터리를 제공한다.

### 컨텍스트 전파

모든 [데이터 소스](#data-source)가 [트랜잭션](#transaction)의 수명 동안 상태를 저장하고 데이터에 접근하기 위한 내부 컨텍스트 메커니즘을 공유할 수 있게 한다. [컨텍스트 전파
명세](/docs/specs/otel/overview/#context-propagation)를 참고한다.

<a id="dag"></a>

### DAG

[Directed Acyclic Graph](https://en.wikipedia.org/wiki/Directed_acyclic_graph)(방향 비순환 그래프).

<a id="data-source"></a>

### 데이터 소스

[시그널](#signal)을 참고한다

<a id="dimension"></a>

### 차원(Dimension)

[메트릭](#metric)에서 특정하게 쓰는 용어다. [속성](#attribute)을 참고한다.

<a id="distributed-tracing"></a>

### 분산 트레이싱

[트레이스](#trace)라고 하는 단일 [요청](#request)이 [애플리케이션](#application)을 구성하는 [서비스](#service)에서 처리되는 과정을 추적한다. [분산 트레이스](#distributed-tracing)는 프로세스, 네트워크, 보안 경계를 넘나든다.

[분산 트레이싱](/docs/concepts/signals/traces/)을 참고한다.

### 배포판(Distribution)

배포판은 업스트림 OpenTelemetry 리포지터리를 일부 사용자 정의 사항과 함께 감싼 것이다. [배포판](/docs/concepts/distributions/)을 참고한다.

<a id="entity"></a>

### 엔티티(Entity)

물리적 또는 논리적 객체를 식별하고 설명하는 [속성](#attribute)의 모음이다. 엔티티는 보통 텔레메트리와 연결된다. 예를 들어 CPU 엔티티는 물리적 CPU를 설명하고, 서비스 엔티티는 HTTP 서비스나 다른 서비스를 이루는 프로세스의 논리적 묶음을 설명한다.

### 이벤트(Event)

이벤트(Event)는 이벤트 이름과 잘 알려진 구조를 가진 [로그 레코드](#log-record)다. 예를 들어 OpenTelemetry의 브라우저 이벤트는 특정 명명 규칙을 따르고 공통 구조로 특정 데이터를 담는다.

### 익스포터(Exporter)

텔레메트리를 소비자에게 내보내는 기능을 제공한다. 익스포터는 푸시 기반이거나 풀 기반일 수 있다.

<a id="field"></a>

### 필드

[로그 레코드](#log-record)에서 특정하게 쓰는 용어다. [속성](#attribute)과 [리소스](#resource)를 비롯해 정의된 필드를 통해 [메타데이터](#metadata)를 추가할 수 있다. 심각도와 트레이스 정보를 비롯한 다른 필드도 `Metadata`로 볼 수 있다. [필드 명세](/docs/specs/otel/logs/data-model/#field-kinds)를 참고한다.

### gRPC

고성능 오픈 소스 범용 [RPC](#rpc) 프레임워크다. [gRPC](https://grpc.io)를 참고한다.

### HTTP

[Hypertext Transfer Protocol](https://en.wikipedia.org/wiki/Hypertext_Transfer_Protocol)의 약자다.

<a id="instrumented-library"></a>

### 계측된 라이브러리

텔레메트리 시그널([트레이스](#trace), [메트릭](#metric), [로그](#log))을 수집하는 대상 [라이브러리](#library)를 뜻한다. [계측된 라이브러리](/docs/specs/otel/glossary/#instrumented-library)를 참고한다.

<a id="instrumentation-library"></a>

### 계측 라이브러리

주어진 [계측된 라이브러리](#instrumented-library)에 계측을 제공하는 [라이브러리](#library)를 뜻한다. OpenTelemetry 계측이 내장되어 있다면 [계측된 라이브러리](#instrumented-library)와 [계측 라이브러리](#instrumentation-library)는 같은 [라이브러리](#library)일 수 있다. [라이브러리 명세](/docs/specs/otel/glossary/#instrumentation-library)를 참고한다.

### JSON

[JavaScript Object Notation](https://en.wikipedia.org/wiki/JSON)의 약자다.

<a id="label"></a>

### 레이블

[메트릭](#metric)에서 특정하게 쓰는 용어다. [메타데이터](#metadata)를 참고한다.

### 언어

프로그래밍 언어.

<a id="library"></a>

### 라이브러리

인터페이스로 호출하는 언어별 동작의 모음이다.

<a id="log"></a>

### 로그

[로그 레코드](#log-record)의 모음을 가리키는 말로 쓰기도 한다. 단일 [로그 레코드](#log-record)를 [로그](#log)라고 부르는 경우도 있어 모호할 수 있다. 모호할 수 있는 곳에서는 `Log record`처럼 수식어를 덧붙인다. [로그](/docs/concepts/signals/logs/)를 참고한다.

<a id="log-record"></a>

### 로그 레코드

타임스탬프와 심각도를 가진 데이터 기록이다. 트레이스와 연관된 경우 [Trace ID](#trace)와 [Span ID](#span)를 가질 수도 있다. [로그
레코드](/docs/specs/otel/glossary/#log-record)를 참고한다.

<a id="metadata"></a>

### 메타데이터

텔레메트리를 생성하는 개체에 추가하는 `foo="bar"` 같은 키-값 쌍이다. OpenTelemetry는 이 쌍을 [속성](#attribute)이라고 부른다. 또한 [메트릭](#metric)에는 [차원](#dimension)과 [레이블](#label)이 있고, [로그](#log)에는 [필드](#field)가 있다.

<a id="metric"></a>

### 메트릭

원시 측정값이나 미리 정의한 집계인 데이터 포인트를 [메타데이터](#metadata)가 있는 시계열로 기록한다. [메트릭](/docs/concepts/signals/metrics/)을 참고한다.

### OC

[OpenCensus](#opencensus)의 줄임말이다.

### 옵저버빌리티 백엔드

옵저버빌리티 플랫폼에서 텔레메트리 데이터의 수신, 처리, 저장, 조회를 담당하는 컴포넌트다. [Jaeger](https://www.jaegertracing.io/)나 [Prometheus](https://prometheus.io/) 같은 오픈 소스 도구와 상용 제품이 그 예다. OpenTelemetry는 옵저버빌리티 백엔드가 아니다.

### 옵저버빌리티 프론트엔드

옵저버빌리티 플랫폼에서 텔레메트리 데이터를 시각화하고 분석하는 사용자 인터페이스를 제공하는 컴포넌트다. 특히 상용 제품의 경우 옵저버빌리티 백엔드의 일부인 경우가 많다.

<a id="opamp"></a>

### OpAMP

[Open Agent Management Protocol](/docs/collector/management/#opamp)의 약어다.

> **표기**: 설명이나 안내에서는 `OPAMP`나 `opamp`가 아니라 OpAMP로 쓴다.

<a id="opencensus"></a>

### OpenCensus

OpenTelemetry의 전신이다. 자세한 내용은 [연혁](/docs/what-is-opentelemetry/#history)을 참고한다.

<a id="opentelemetry"></a>

### OpenTelemetry

이 웹사이트의 주제인 OpenTelemetry는 [OpenTracing](#opentracing)과 [OpenCensus](#opencensus) 프로젝트가 [합쳐져](/docs/what-is-opentelemetry/#history) 만들어졌다. [메트릭](#metric), [로그](#log), [트레이스](#trace) 같은 [텔레메트리 데이터](/docs/concepts/signals/)를 [계측](/docs/concepts/instrumentation/), 생성, [수집](/docs/concepts/components/#collector), [내보내기](/docs/concepts/components/#exporters)하는 데 사용할 수 있는 [API](#api), [SDK](#sdk), 도구의 모음이다.

> **표기**: OpenTelemetry는 항상 하이픈 없는 한 단어로, 위와 같은 대소문자로
> 쓴다.

<a id="opentracing"></a>

### OpenTracing

OpenTelemetry의 전신이다. 자세한 내용은 [연혁](/docs/what-is-opentelemetry/#history)을 참고한다.

### OT

[OpenTracing](#opentracing)의 줄임말이다.

<a id="otel"></a>

### OTel

[OpenTelemetry](/docs/what-is-opentelemetry/)의 줄임말이다.

> **표기**: `OTEL`이 아니라 OTel로 쓴다.

### OTelCol

[OpenTelemetry 컬렉터](#collector)의 줄임말이다.

<a id="otep"></a>

### OTEP

[OpenTelemetry Enhancement Proposal](https://github.com/open-telemetry/opentelemetry-specification/blob/main/oteps/README.md)의 머리글자다.

> **표기**: 복수형은 "OTEPs"로 쓴다. 설명에 `OTep`이나 `otep`을 쓰지
> 않는다.

### OTLP

[OpenTelemetry Protocol](/docs/specs/otlp/)의 약자다.

### OTTL

[OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/README.md)의 약자다.

### 전파자(Propagators)

[스팬](#span) 안의 스팬 컨텍스트나 [배기지](#baggage) 같은 텔레메트리 데이터의 특정 부분을 직렬화하고 역직렬화하는 데 사용한다. [전파자](/docs/specs/otel/context/api-propagators/)를 참고한다.

### Proto

언어에 독립적인 인터페이스 타입이다. [opentelemetry-proto](https://github.com/open-telemetry/opentelemetry-proto)를 참고한다.

### 리시버(Receiver)

텔레메트리 데이터를 수신하는 방식을 정의하는 [컬렉터](/docs/collector/configuration/#receivers) 용어다. 리시버는 푸시 기반이거나 풀 기반일 수 있다. [리시버](/docs/collector/configuration/#receivers)를 참고한다.

<a id="request"></a>

### 요청

[분산 트레이싱](#distributed-tracing)을 참고한다.

<a id="resource"></a>

### 리소스

텔레메트리를 생성하는 물리적 또는 논리적 객체를 식별하거나 설명하는 [엔티티](#entity) 또는 [속성](#attribute)의 모음이다.

### REST

[Representational State Transfer](https://en.wikipedia.org/wiki/Representational_state_transfer)의 약자다.

<a id="rpc"></a>

### RPC

[Remote Procedure Call](https://en.wikipedia.org/wiki/Remote_procedure_call)의 약자다.

### 샘플링

내보내는 데이터양을 제어하는 메커니즘이다. 주로 [트레이싱](#trace) [데이터 소스](#data-source)와 함께 사용한다. [샘플링](/docs/specs/otel/trace/sdk/#sampling)을 참고한다.

<a id="sdk"></a>

### SDK

Software Development Kit의 약자다. OpenTelemetry [API](#api)를 구현하는 [라이브러리](#library)인 텔레메트리 SDK를 가리킨다.

### 시맨틱 컨벤션

벤더 중립적 텔레메트리 데이터를 제공하기 위한 [메타데이터](#metadata)의 표준 이름과 값을 정의한다.

<a id="service"></a>

### 서비스

[애플리케이션](#application)의 컴포넌트다. 고가용성과 확장성을 위해 보통 [서비스](#service)의 인스턴스를 여러 개 배포한다. [서비스](#service)는 여러 위치에 배포할 수 있다.

<a id="signal"></a>

### 시그널

[트레이스](#trace), [메트릭](#metric), [로그](#log) 중 하나다. [시그널](/docs/concepts/signals/)을 참고한다.

<a id="span"></a>

### 스팬

[트레이스](#trace) 안의 단일 작업을 나타낸다. [스팬](/docs/specs/otel/trace/api/#span)을 참고한다.

### 스팬 링크

스팬 링크는 인과적으로 관련된 스팬 사이의 연결이다. 자세한 내용은 [스팬 간 링크](/docs/specs/otel/overview/#links-between-spans)와 [링크 지정](/docs/specs/otel/trace/api/#specifying-links)을 참고한다.

### 명세

모든 구현에 대한 언어 공통 요구 사항과 기대 사항을 기술한다. [명세](/docs/concepts/components/#specification)를 참고한다.

### 상태

작업의 결과다. 보통 오류가 발생했는지를 나타내는 데 사용한다. [상태](/docs/specs/otel/trace/api/#set-status)를 참고한다.

### 태그

[메타데이터](#metadata)를 참고한다.

<a id="trace"></a>

### 트레이스

[스팬](#span)의 [DAG](#dag)로, [스팬](#span) 사이의 간선은 부모-자식 관계로 정의된다. [트레이스](/docs/specs/otel/overview/#traces)를 참고한다.

### 트레이서

[스팬](#span) 생성을 담당한다. [트레이서](/docs/specs/otel/trace/api/#tracer)를 참고한다.

<a id="transaction"></a>

### 트랜잭션

[분산 트레이싱](#distributed-tracing)을 참고한다.

### zPages

외부 익스포터를 대신하는 프로세스 내부 방식이다. 포함하면 백그라운드에서 트레이싱과 메트릭 정보를 수집하고 집계하며, 요청하면 이 데이터를 웹 페이지로 제공한다. [zPages](https://github.com/open-telemetry/opentelemetry-specification/blob/main/development/trace/zpages.md)를 참고한다.
