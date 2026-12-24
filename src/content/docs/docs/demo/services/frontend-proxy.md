---
title: Frontend Proxy(Envoy)
sidebar:
  label: Frontend Proxy
---

frontend proxy는 frontend, Jaeger, Grafana, load generator, 기능 플래그 서비스, OpAMP 서버 UI, chatbot 같은 사용자 대상 웹 인터페이스의 리버스 프록시로 사용한다. 브라우저 텔레메트리를 OpenTelemetry 컬렉터(Collector)로 전달하는 역할도 한다.

[Frontend proxy 구성 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/frontend-proxy/)

## OpenTelemetry 활성화하기

Envoy가 요청을 받을 때마다 스팬을 생성하게 하려면 다음 구성이 필요하다.

```yaml
static_resources:
  listeners:
    - address:
        socket_address:
          address: '${ENVOY_ADDR}'
          port_value: ${ENVOY_PORT}
      filter_chains:
        - filters:
            - name: envoy.filters.network.http_connection_manager
              typed_config:
                '@type': type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
                codec_type: AUTO
                stat_prefix: ingress_http
                tracing:
                  spawn_upstream_span: true
                  provider:
                    name: envoy.tracers.opentelemetry
                    typed_config:
                      '@type': type.googleapis.com/envoy.config.trace.v3.OpenTelemetryConfig
                      http_service:
                        http_uri:
                          uri: http://${OTEL_COLLECTOR_HOST}:${OTEL_COLLECTOR_PORT_HTTP}/v1/traces
                          cluster: opentelemetry_collector_http
                          timeout: 0.250s
                      service_name: ${OTEL_SERVICE_NAME}
                      resource_detectors:
                        - name: envoy.tracers.opentelemetry.resource_detectors.environment
                          typed_config:
                            '@type': type.googleapis.com/envoy.extensions.tracers.opentelemetry.resource_detectors.v3.EnvironmentResourceDetectorConfig

  clusters:
    - name: opentelemetry_collector_http
      type: STRICT_DNS
      lb_policy: ROUND_ROBIN
      load_assignment:
        cluster_name: opentelemetry_collector_http
        endpoints:
          - lb_endpoints:
              - endpoint:
                  address:
                    socket_address:
                      address: ${OTEL_COLLECTOR_HOST}
                      port_value: ${OTEL_COLLECTOR_PORT_HTTP}
```

Envoy는 OTLP/HTTP로 스팬을 OpenTelemetry 컬렉터에 내보내며, `OTEL_COLLECTOR_HOST`와 `OTEL_COLLECTOR_PORT_HTTP`는 환경 변수로 전달한다. 환경 리소스 감지기는 `OTEL_RESOURCE_ATTRIBUTES`에 설정한 리소스 속성을 스팬에 추가한다.

## 액세스 로그

Envoy는 같은 `opentelemetry_collector_http` 클러스터를 사용해 액세스 로그도 OTLP/HTTP로 OpenTelemetry 컬렉터에 내보낸다.

```yaml
access_log:
  - name: envoy.access_loggers.open_telemetry
    typed_config:
      '@type': 'type.googleapis.com/envoy.extensions.access_loggers.open_telemetry.v3.OpenTelemetryAccessLogConfig'
      stat_prefix: otel_envoy_access_log
      log_name: 'otel_envoy_access_log'
      http_service:
        http_uri:
          uri: http://${OTEL_COLLECTOR_HOST}:${OTEL_COLLECTOR_PORT_HTTP}/v1/logs
          cluster: opentelemetry_collector_http
          timeout: 0.250s
      resource_attributes:
        values:
          - key: 'service.name'
            value:
              string_value: ${OTEL_SERVICE_NAME}
          - key: 'service.namespace'
            value:
              string_value: ${OTEL_SERVICE_NAMESPACE}
      attributes:
        values:
          - key: 'event.name'
            value:
              string_value: 'proxy.access'
          - key: 'url.path'
            value:
              string_value: '%REQ(:PATH)%'
```

## 브라우저 텔레메트리

frontend의 브라우저 계측은 트레이스와 로그를 OTLP/HTTP로 frontend proxy의 `/otlp-http/` 경로에 내보낸다. 프록시는 이 접두사를 제거하고 요청을 OpenTelemetry 컬렉터의 OTLP/HTTP 포트로 전달한다.

```yaml
routes:
  - match: { prefix: '/otlp-http/' }
    route: { cluster: opentelemetry_collector_http, prefix_rewrite: '/' }
```

브라우저 익스포터 엔드포인트는 frontend 서비스의 `PUBLIC_OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`와 `PUBLIC_OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` 환경 변수로 설정한다. Docker Compose 배포에서는 `http://localhost:8080/otlp-http/v1/traces`와 `http://localhost:8080/otlp-http/v1/logs`로 설정한다.
