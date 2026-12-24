---
title: 리소스
---

## 소개

[리소스](/docs/specs/otel/resource/sdk/)는 텔레메트리를 생성하는 개체를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 프로세스 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트 이름이 있을 수 있다. 이 네 속성을 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

옵저버빌리티 백엔드로 [Jaeger](https://www.jaegertracing.io/)를 사용하면 리소스 속성은 **Process** 탭에 묶여 표시된다.

![트레이스에 연결된 리소스 속성의 출력 예를 보여 주는 Jaeger 스크린샷](../../../../../assets/docs/concepts/resources/screenshot-jaeger-resources.png)

리소스는 초기화 중 `TracerProvider`나 `MetricProvider`를 만들 때 추가한다. 이 연결은 나중에 바꿀 수 없다. 리소스를 추가하면 해당 프로바이더의 `Tracer`나 `Meter`에서 생성하는 모든 스팬과 메트릭에 그 리소스가 연결된다.

## SDK가 기본값을 제공하는 시맨틱 속성

OpenTelemetry SDK가 제공하는 속성이 있다. 그중 하나가 서비스의 논리적 이름을 나타내는 `service.name`이다. 기본적으로 SDK는 이 값에 `unknown_service`를 할당하므로, 코드에서 또는 `OTEL_SERVICE_NAME` 환경 변수를 설정해 명시적으로 지정하는 것이 좋다.

또한 SDK는 자신을 식별하기 위해 `telemetry.sdk.name`, `telemetry.sdk.language`, `telemetry.sdk.version` 리소스 속성도 제공한다.

## 리소스 감지기

대부분의 언어별 SDK는 환경에서 리소스 정보를 자동으로 감지하는 데 사용할 수 있는 리소스 감지기 모음을 제공한다. 흔한 리소스 감지기는 다음과 같다.

- [운영 체제](/docs/specs/semconv/resource/os/)
- [호스트](/docs/specs/semconv/resource/host/)
- [프로세스 및 프로세스 런타임](/docs/specs/semconv/resource/process/)
- [컨테이너](/docs/specs/semconv/resource/container/)
- [쿠버네티스](/docs/specs/semconv/resource/k8s/)
- [클라우드 제공업체별 속성](/docs/specs/semconv/resource/#cloud-provider-specific-attributes)
- [그 밖의 항목](/docs/specs/semconv/resource/)

## 사용자 정의 리소스

자체 리소스 속성을 제공할 수도 있다. 코드에서 제공하거나 `OTEL_RESOURCE_ATTRIBUTES` 환경 변수에 값을 채워 제공한다. 해당하는 경우 [리소스 속성의 시맨틱 컨벤션](/docs/specs/semconv/resource/)을 사용한다. 예를 들어 `deployment.environment.name`으로 [배포 환경](/docs/specs/semconv/resource/deployment-environment/)의 이름을 제공할 수 있다.

```shell
env OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=production yourApp
```
