---
title: Self-Observability 대시보드
---

OpenTelemetry SDK는 SDK의 동작 상태를 설명하는 자체 내부 메트릭을 (실험적인 [`otel.sdk.*` 시맨틱 컨벤션](/docs/specs/semconv/otel/sdk-metrics/)을 사용해) 방출할 수 있다. 예를 들어 서비스가 텔레메트리를 버리고 있는지, 내보내기에 얼마나 걸리는지, 프로세서 대기열이 차고 있는지 알 수 있다. 데모의 **Self-Observability** 대시보드는 스팬, 로그, 메트릭 파이프라인 전반에 걸쳐 이 메트릭을 시각화한다.

## SDK 자체 옵저버빌리티 활성화

SDK 자체 옵저버빌리티는 옵트인 방식이며 아직 실험적이고, 서비스별 SDK 구성으로 활성화한다. 데모에서는 `ad`, `agent`, `chatbot`, `fraud-detection`, `kafka`, `load-generator`, `mcp`, `recommendation` 서비스가 옵트인한다. 대시보드는 `Service` 템플릿 변수로 동작하므로, 추가로 옵트인하는 서비스는 자동으로 나타난다.

## 대시보드 접근

데모가 실행되면 <http://localhost:8080/grafana/d/self-observability>에서 대시보드를 바로 열거나, Grafana 대시보드 목록("Self-Observability")에서 이동한다.
