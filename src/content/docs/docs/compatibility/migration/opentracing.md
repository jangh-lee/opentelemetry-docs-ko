---
title: OpenTracing에서 마이그레이션
sidebar:
  label: OpenTracing
---

[OpenTracing](https://opentracing.io)과의 하위 호환성은 OpenTelemetry 프로젝트가 처음부터 우선해 온 사항이다. 마이그레이션을 쉽게 할 수 있도록 OpenTelemetry는 같은 코드베이스에서 OpenTelemetry API와 OpenTracing API를 _모두_ 사용하는 것을 지원한다. 따라서 OpenTracing 계측을 OpenTelemetry SDK로 기록할 수 있다.

이를 위해 각 OpenTelemetry SDK는 OpenTracing API와 OpenTelemetry SDK를 잇는 <strong>OpenTracing 심(shim)</strong>을 제공한다. OpenTracing 심은 기본적으로 비활성화되어 있다.

<a id="language-version-support"></a>

## 언어 버전 지원

OpenTracing 심을 사용하기 전에 프로젝트의 언어와 런타임 컴포넌트 버전을 확인하고 필요하면 업데이트한다. OpenTracing과 OpenTelemetry API의 최소 **언어** 버전은 아래 표에 나와 있다.

| 언어 | OpenTracing API | OpenTelemetry API |
| -------------- | --------------- | ----------------- |
| [Go](https://pkg.go.dev/go.opentelemetry.io/otel/bridge/opentracing)         | 1.13            | 1.16              |
| [Java](https://github.com/open-telemetry/opentelemetry-java/tree/main/opentracing-shim)       | 7               | 8                 |
| [Python](https://opentelemetry-python.readthedocs.io/en/stable/shim/opentracing_shim/opentracing_shim.html)     | 2.7             | 3.6               |
| [JavaScript](https://www.npmjs.com/package/@opentelemetry/shim-opentracing) | 6               | 8.5               |
| [.NET](/docs/languages/dotnet/shim/)       | 1.3             | 1.4               |
| [C++](https://github.com/open-telemetry/opentelemetry-cpp/tree/main/opentracing-shim)        | 11              | 11                |

OpenTelemetry API와 SDK는 일반적으로 OpenTracing의 대응 항목보다 높은 언어 버전을 요구한다.

## 마이그레이션 개요

현재 많은 코드베이스가 OpenTracing으로 계측되어 있다. 이런 코드베이스는 OpenTracing API로 애플리케이션 코드를 계측하거나, OpenTracing 플러그인을 설치해 라이브러리와 프레임워크를 계측한다.

OpenTelemetry로 마이그레이션하는 일반적인 접근 방식은 다음과 같이 요약할 수 있다.

1. OpenTelemetry SDK를 설치하고 현재의 OpenTracing 구현(예: Jaeger
   클라이언트)을 제거한다.
2. OpenTelemetry 계측 라이브러리를 설치하고 대응하는 OpenTracing 라이브러리를
   제거한다.
3. 새 OpenTelemetry 데이터를 사용하도록 대시보드, 알림 등을 갱신한다.
4. 새 애플리케이션 코드를 작성할 때는 모든 새 계측을 OpenTelemetry API로
   작성한다.
5. OpenTelemetry API로 애플리케이션을 점진적으로 다시 계측한다. 애플리케이션의
   기존 OpenTracing API 호출을 반드시 제거할 필요는 없으며 계속 동작한다.

위에서 설명한 것처럼 규모가 큰 애플리케이션을 마이그레이션하는 데는 상당한 노력이 들 수 있으므로, OpenTracing 사용자에게는 애플리케이션 코드를 점진적으로 마이그레이션할 것을 권장한다. 그러면 마이그레이션 부담이 줄고 옵저버빌리티가 끊기는 것을 피하는 데 도움이 된다.

아래 단계는 OpenTelemetry로 신중하게 점진적으로 전환하는 방법을 제시한다.

### 1단계: OpenTelemetry SDK 설치

계측을 변경하기 전에, 애플리케이션이 현재 내보내는 텔레메트리를 깨뜨리지 않고 OpenTelemetry SDK로 전환할 수 있는지 확인한다. 새 계측을 동시에 도입하지 않고 이 단계만 따로 수행하는 것이 좋다. 그래야 계측에 문제가 생겼는지 판단하기 쉽다.

1. 현재 사용하는 OpenTracing Tracer 구현을 OpenTelemetry SDK로 교체한다. 예를
   들어 Jaeger를 사용한다면 Jaeger 클라이언트를 제거하고 대응하는
   OpenTelemetry 클라이언트를 설치한다.
2. OpenTracing 심을 설치한다. 이 심을 사용하면 OpenTelemetry SDK가 OpenTracing
   계측을 처리할 수 있다.
3. OpenTracing 클라이언트가 사용하던 것과 같은 프로토콜과 형식으로 데이터를
   내보내도록 OpenTelemetry SDK를 구성한다. 예를 들어 트레이싱 데이터를 Zipkin
   형식으로 내보내는 OpenTracing 클라이언트를 사용했다면 OpenTelemetry
   클라이언트도 똑같이 구성한다.
4. 또는 OpenTelemetry SDK가 OTLP를 내보내도록 구성하고 데이터를 컬렉터로 보내,
   컬렉터에서 여러 형식의 데이터 내보내기를 관리한다.

OpenTelemetry SDK를 설치한 뒤에는 애플리케이션을 배포해도 같은 OpenTracing 기반 텔레메트리를 계속 받을 수 있는지 확인한다. 즉, 대시보드, 알림, 그 밖의 트레이싱 기반 분석 도구가 여전히 동작하는지 확인한다.

### 2단계: 계측을 점진적으로 교체

OpenTelemetry SDK를 설치하면 이제 모든 새 계측을 OpenTelemetry API로 작성할 수 있다. 몇 가지 예외를 제외하면 OpenTelemetry와 OpenTracing 계측은 매끄럽게 함께 동작한다(아래 [호환성의 한계](#limits-on-compatibility) 참고).

기존 계측은 어떻게 할까? 기존 애플리케이션 코드를 OpenTelemetry로 반드시 마이그레이션할 필요는 없다. 다만 웹 프레임워크, HTTP 클라이언트, 데이터베이스 클라이언트 등을 계측하는 OpenTracing 계측 라이브러리는 대응하는 OpenTelemetry 라이브러리로 마이그레이션할 것을 권장한다. 많은 OpenTracing 라이브러리가 폐기되어 더 이상 업데이트되지 않을 수 있으므로, 이렇게 하면 지원을 더 잘 받을 수 있다.

OpenTelemetry 계측 라이브러리로 전환하면 생성되는 데이터가 바뀐다는 점에 유의해야 한다. OpenTelemetry는 소프트웨어를 계측하는 방식에 개선된 모델("시맨틱 컨벤션"이라고 부른다)을 갖추고 있다. 많은 경우 OpenTelemetry는 더 좋고 더 포괄적인 트레이싱 데이터를 생성한다. 그러나 "더 좋다"는 것은 "다르다"는 뜻이기도 하다. 따라서 이전 OpenTracing 계측 라이브러리를 기반으로 한 기존 대시보드, 알림 등은 라이브러리를 교체하면 동작하지 않을 수 있다.

기존 계측은 다음과 같이 처리할 것을 권장한다.

1. OpenTracing 계측 하나를 대응하는 OpenTelemetry 계측으로 교체한다.
2. 이 교체로 애플리케이션이 생성하는 텔레메트리가 어떻게 바뀌는지 관찰한다.
3. 새 텔레메트리를 사용하는 새 대시보드, 알림 등을 만든다. 새 OpenTelemetry
   라이브러리를 프로덕션에 배포하기 전에 이 대시보드를 설정한다.
4. 선택적으로, 새 텔레메트리를 이전 텔레메트리로 다시 변환하는 처리 규칙을
   컬렉터에 추가한다. 그러면 같은 텔레메트리의 두 버전을 모두 내보내도록
   컬렉터를 구성해 데이터를 겹치게 할 수 있다. 이렇게 하면 이전 대시보드를 계속
   사용하는 동안 새 대시보드에 데이터가 채워진다.

<a id="limits-on-compatibility"></a>

## 호환성의 한계

이 절에서는 앞에서 언급한 [언어 버전 제약](#language-version-support) 외의 호환성 한계를 설명한다.

### 시맨틱 컨벤션

앞에서 언급했듯이 OpenTelemetry는 소프트웨어 계측에 개선된 모델을 갖추고 있다. 따라서 OpenTracing 계측이 설정하는 "태그"는 OpenTelemetry가 설정하는 "속성"과 다를 수 있다. 즉, 기존 계측을 교체하면 OpenTelemetry가 생성하는 데이터가 OpenTracing이 생성하는 데이터와 다를 수 있다.

다시 분명히 말하면, 계측을 바꿀 때는 이전 데이터에 의존하던 대시보드, 알림 등도 반드시 함께 갱신한다.

### 배기지

OpenTracing에서 배기지(baggage)는 스팬에 연결된 SpanContext 객체에 담긴다. OpenTelemetry에서 컨텍스트와 전파는 더 낮은 수준의 개념이며, 스팬, 배기지, 메트릭 측정 도구 등이 컨텍스트 객체에 담긴다.

이 변경 때문에 OpenTracing API로 설정한 배기지는 OpenTelemetry 전파자(propagator)가 사용할 수 없다. 따라서 배기지를 사용할 때는 OpenTelemetry API와 OpenTracing API를 섞어 쓰지 않는 것이 좋다.

구체적으로, OpenTracing API로 배기지를 설정하면 다음과 같다.

- OpenTelemetry API로 접근할 수 없다.
- OpenTelemetry 전파자가 주입하지 않는다.

배기지를 사용한다면 배기지 관련 API 호출을 모두 한 번에 OpenTelemetry로 전환하는 것이 좋다. 이 변경을 프로덕션에 반영하기 전에 중요한 배기지 항목이 계속 전파되는지 확인한다.

### JavaScript의 컨텍스트 관리

JavaScript에서 OpenTelemetry API는 Node.js의 `async_hooks`, 브라우저의 `Zones.js`처럼 흔히 쓸 수 있는 컨텍스트 관리자를 활용한다. 이런 컨텍스트 관리자를 사용하면 트레이싱해야 하는 모든 메서드에 스팬을 파라미터로 추가하는 것보다 트레이싱 계측이 훨씬 덜 침습적이고 수월해진다.

하지만 OpenTracing API는 이런 컨텍스트 관리자가 널리 쓰이기 전에 만들어졌다. 현재 활성 스팬을 파라미터로 전달하는 OpenTracing 코드를 활성 스팬을 컨텍스트 관리자에 저장하는 OpenTelemetry 코드와 섞으면 문제가 생길 수 있다. 같은 트레이스 안에서 두 방식을 모두 사용하면 스팬이 끊기거나 어긋날 수 있으므로 권장하지 않는다.

같은 트레이스에서 두 API를 섞지 말고, 전체 코드 경로를 하나의 단위로 OpenTracing에서 OpenTelemetry로 마이그레이션해 한 번에 한 API만 사용할 것을 권장한다.

## 명세와 구현 세부 사항

각 OpenTracing 심의 동작 방식은 해당 언어별 문서를 참고한다. OpenTracing 심의 설계에 대한 자세한 내용은 [OpenTracing 호환성](/docs/specs/otel/compatibility/opentracing/)을 참고한다.
