---
title: 텔레메트리 기능
---

## OpenTelemetry

- **[OpenTelemetry 트레이스](/docs/concepts/signals/traces/)**: 모든 서비스는 OpenTelemetry에서 제공하는 계측 라이브러리로 계측되어 있다.
- **[OpenTelemetry 메트릭](/docs/concepts/signals/metrics/)**: 일부 서비스는 OpenTelemetry에서 제공하는 계측 라이브러리로 계측되어 있다. 관련 SDK가 출시되면 더 추가한다.
- **[OpenTelemetry 로그](/docs/concepts/signals/logs/)**: 일부 서비스는 OpenTelemetry에서 제공하는 계측 라이브러리로 계측되어 있다. 관련 SDK가 출시되면 더 추가한다.
- **[OpenTelemetry 컬렉터(Collector)](/docs/collector/)**: 모든 서비스는 계측되어 있으며 생성한 트레이스와 메트릭을 gRPC로 OpenTelemetry 컬렉터에 보낸다. 받은 트레이스는 로그와 Jaeger로 내보내고, 받은 메트릭과 이그젬플러(exemplar)는 로그와 Prometheus로 내보낸다.
- **[OpAMP](/docs/specs/opamp/)**: OpenTelemetry 컬렉터는 상태, 버전, 속성, 실제 적용 구성(effective configuration)을 데모의 OpAMP 서버에 보고한다. 보고된 상태는 <http://localhost:8080/opamp/>의 OpAMP UI에서 확인할 수 있다.
- **SDK 자체 옵저버빌리티**: 일부 서비스는 OpenTelemetry SDK 자체가 생성하는 실험적 `otel.sdk.*` 내부 메트릭을 사용하도록 설정하며, 이 메트릭은 [자체 옵저버빌리티 대시보드](/docs/demo/self-observability-dashboard/)에서 시각화한다.

## 옵저버빌리티 솔루션

- **[Grafana](https://github.com/grafana/grafana)**: 모든 메트릭 대시보드는 Grafana에 저장한다.
- **[Jaeger](https://www.jaegertracing.io/)**: 생성된 모든 트레이스는 Jaeger로 보낸다.
- **[OpenSearch](https://opensearch.org/)**: 생성된 모든 로그는 Data Prepper로 보낸다. 서비스의 로깅 데이터는 OpenSearch에 중앙 집중화한다.
- **[Prometheus](https://prometheus.io/)**: 생성된 모든 메트릭과 이그젬플러는 Prometheus가 스크레이프한다.

## 환경

- **[Docker](https://docs.docker.com)**: 이 포크된 샘플은 Docker로 실행할 수 있다.
- **[Kubernetes](https://kubernetes.io/)**: 앱은 Helm 차트를 사용해 Kubernetes(로컬과 클라우드 모두)에서 실행하도록 설계되었다.

## 프로토콜

- **[gRPC](https://grpc.io/)**: 마이크로서비스는 서로 통신할 때 gRPC 호출을 많이 사용한다.
- **[HTTP](https://www.rfc-editor.org/rfc/rfc9110.html)**: gRPC를 사용할 수 없거나 잘 지원되지 않는 곳에서는 마이크로서비스가 HTTP를 사용한다.

## 기타 컴포넌트

- **[Envoy](https://www.envoyproxy.io/)**: Envoy는 frontend, load generator, 기능 플래그 서비스 같은 사용자 대상 웹 인터페이스의 리버스 프록시로 사용한다.
- **[Locust](https://locust.io)**: 합성 load generator를 사용해 웹사이트에 실제 같은 사용 패턴을 만드는 백그라운드 작업이다.
- **[OpenFeature](https://openfeature.dev)**: 애플리케이션 기능을 켜고 끌 수 있게 하는 기능 플래그 API와 SDK다.
- **[flagd](https://flagd.dev)**: 데모 애플리케이션의 기능 플래그를 관리하는 데 사용하는 기능 플래그 데몬이다.
