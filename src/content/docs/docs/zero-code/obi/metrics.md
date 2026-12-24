---
title: OBI가 내보내는 메트릭
description: OBI가 내보낼 수 있는 애플리케이션, 런타임, 네트워크 메트릭을 알아본다.
sidebar:
  label: 내보내는 메트릭
---

OBI는 애플리케이션, 런타임, 네트워크 메트릭을 OpenTelemetry 형식과 Prometheus 형식으로 내보낸다. MCP, GPU, 런타임 메트릭을 포함한 메트릭 정의는 [OBI 텔레메트리 카탈로그](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/site/docs/metrics.md)를 참고한다.

<a id="stability"></a>

## 안정성

OBI는 레지스트리에서 `stable`로 표시한 텔레메트리의 이름, 타입, 단위, 의미를 유지한다. 이 보장은 OTLP와 내장 Prometheus 출력 모두에 적용된다. 안정 메트릭에도 아직 개발 중인 속성이 있을 수 있으며, 그런 속성은 바뀔 수 있다. 개발 중, 알파, 베타, 릴리스 후보로 표시한 텔레메트리도 바뀔 수 있다. 네트워크 플로우 속성 이름은 시맨틱 컨벤션을 맞추는 동안 바뀔 수 있다.

수신하는 메트릭과 속성은 활성화한 기능, 프로토콜 지원, 속성 선택, 사용 가능한 런타임 메타데이터에 따라 달라진다. 호환성 보장과 제외 사항은 [텔레메트리 호환성 계약](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/blob/v1.0.0/TELEMETRY.md)을 참고한다.

OBI는 텔레메트리에 다음 스키마 URL을 붙인다. `https://open-telemetry.github.io/opentelemetry-ebpf-instrumentation/schemas/obi/1.0.0`. 스키마 변환으로는 모든 조건부 이름 변경, 제거, Prometheus 전용 변경을 표현할 수 없다.

## 내보내는 메트릭

| 패밀리 | 이름(OTel) | 이름(Prometheus) | 타입 | 단위 | 설명 |
| ------------ | ------------------------------------- | --------------------------------------------- | ------------- | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| 애플리케이션 | `http.client.request.duration` | `http_client_request_duration_seconds` | Histogram | seconds | 클라이언트 측에서 본 HTTP 서비스 호출 시간 |
| 애플리케이션 | `http.client.request.body.size` | `http_client_request_body_size_bytes` | Histogram | bytes | 클라이언트가 보낸 HTTP 요청 본문 크기 |
| 애플리케이션 | `http.client.response.body.size` | `http_client_response_body_size_bytes` | Histogram | bytes | 클라이언트가 보낸 HTTP 응답 본문 크기 |
| 애플리케이션 | `http.server.request.duration` | `http_server_request_duration_seconds` | Histogram | seconds | 서버 측에서 본 HTTP 서비스 호출 시간 |
| 애플리케이션 | `http.server.request.body.size` | `http_server_request_body_size_bytes` | Histogram | bytes | 서버 측에서 수신한 HTTP 요청 본문 크기 |
| 애플리케이션 | `http.server.response.body.size` | `http_server_response_body_size_bytes` | Histogram | bytes | 서버 측에서 수신한 HTTP 응답 본문 크기 |
| 애플리케이션 | `rpc.client.call.duration` | `rpc_client_call_duration_seconds` | Histogram | seconds | 클라이언트 측에서 본 RPC 서비스 호출 시간 |
| 애플리케이션 | `rpc.server.call.duration` | `rpc_server_call_duration_seconds` | Histogram | seconds | 서버 측에서 본 RPC 서비스 호출 시간 |
| 애플리케이션 | `db.client.operation.duration` | `db_client_operation_duration_seconds` | Histogram | seconds | 데이터베이스 클라이언트 작업 시간 |
| 애플리케이션 | `db.server.operation.duration` | `db_server_operation_duration_seconds` | Histogram | seconds | 서버 측 Redis, Memcached, SQL 작업 시간(실험적) |
| 애플리케이션 | `messaging.client.operation.duration` | `messaging_client_operation_duration_seconds` | Histogram | seconds | Kafka, MQTT, NATS, AMQP 등 지원 시스템의 메시징 클라이언트 작업 시간(실험적) |
| 애플리케이션 | `messaging.process.duration` | `messaging_process_duration_seconds` | Histogram | seconds | Kafka, MQTT, NATS, AMQP 등 지원 시스템의 메시징 처리 작업 시간(실험적) |
| 애플리케이션 | `gen_ai.client.operation.duration` | `gen_ai_client_operation_duration_seconds` | Histogram | seconds | GenAI 클라이언트 작업 시간(실험적) |
| 애플리케이션 | `gen_ai.client.token.usage` | `gen_ai_client_token_usage` | Histogram | 1 | 소비한 GenAI 입력/출력 토큰 수, 토큰 타입으로 레이블 지정(실험적) |
| Go 런타임 | `go.memory.limit` | `go_memory_limit_bytes` | Gauge | bytes | 계측한 Go 서비스에 구성된 런타임 메모리 한도 |
| Go 런타임 | `go.memory.gc.goal` | `go_memory_gc_goal_bytes` | Gauge | bytes | 현재 가비지 컬렉션 힙 목표 |
| Go 런타임 | `go.memory.gc.cycles` | `go_memory_gc_cycles_total` | Counter | cycles | 완료된 Go 가비지 컬렉션 주기 수 |
| Go 런타임 | `go.memory.gc.pause.duration` | `go_memory_gc_pause_duration_seconds` | Histogram | seconds | stop-the-world 가비지 컬렉션 일시 정지 시간의 누적 분포 |
| Go 런타임 | `go.memory.used` | `go_memory_used_bytes` | Gauge | bytes | 스택과 그 밖의 런타임 메모리 범주가 사용하는 메모리 |
| Go 런타임 | `go.memory.allocated` | `go_memory_allocated_bytes_total` | Counter | bytes | 누적 할당 힙 바이트 |
| Go 런타임 | `go.memory.allocations` | `go_memory_allocations_total` | Counter | allocations | 누적 힙 할당 횟수 |
| Go 런타임 | `go.cpu.time` | `go_cpu_time_seconds_total` | Counter | seconds | 상태별 누적 런타임 CPU 시간 |
| Go 런타임 | `go.goroutine.count` | `go_goroutine_count` | Gauge | goroutines | 현재 고루틴 수 |
| Go runtime   | `go.processor.limit`                  | `go_processor_limit`                          | Gauge         | threads     | Current `GOMAXPROCS` value                                                                                            |
| Go 런타임 | `go.config.gogc` | `go_config_gogc_percent` | Gauge | percent | 현재 `GOGC` 힙 목표 비율 |
| Go 런타임 | `go.schedule.duration` | `go_schedule_duration_seconds` | Histogram | seconds | 고루틴이 실행 가능 상태에서 실행 상태가 되기까지의 누적 지연 |
| JVM 런타임 | `jvm.memory.used` | `jvm_memory_used_bytes` | Gauge | bytes | 현재 사용 중인 JVM 메모리, 메모리 타입과 풀로 레이블 지정 |
| JVM 런타임 | `jvm.memory.committed` | `jvm_memory_committed_bytes` | Gauge | bytes | 현재 커밋된 JVM 메모리, 메모리 타입과 풀로 레이블 지정 |
| JVM 런타임 | `jvm.memory.limit` | `jvm_memory_limit_bytes` | Gauge | bytes | 현재 JVM 메모리 한도, 메모리 타입과 풀로 레이블 지정 |
| JVM 런타임 | `jvm.memory.used_after_last_gc` | `jvm_memory_used_after_last_gc_bytes` | Gauge | bytes | 마지막 가비지 컬렉션 뒤에 사용 중인 JVM 메모리 |
| .NET 런타임 | `dotnet.process.cpu.count` | `dotnet_process_cpu_count` | UpDownCounter | CPUs | 프로세서 수 재정의, 컨테이너 쿼터, 어피니티를 반영한 런타임 프로세서 수 |
| .NET 런타임 | `dotnet.process.cpu.time` | `dotnet_process_cpu_time_seconds_total` | Counter | seconds | 프로세스 CPU 시간, `cpu.mode`를 `user` 또는 `system`으로 레이블 지정 |
| .NET 런타임 | `dotnet.gc.last_collection.heap.size` | `dotnet_gc_last_collection_heap_size_bytes` | UpDownCounter | bytes | 최근 수집 뒤의 힙 크기(단편화 포함), 힙 세대로 레이블 지정 |
| Node 런타임 | `nodejs.eventloop.time` | `nodejs_eventloop_time_seconds_total` | Counter | seconds | 누적 이벤트 루프 시간, `idle` 또는 `active`로 레이블 지정 |
| Node 런타임 | `nodejs.eventloop.utilization` | `nodejs_eventloop_utilization_ratio` | Gauge | 1 | 마지막 샘플링 간격 동안 이벤트 루프의 활성 비율 |
| Node 런타임 | `nodejs.eventloop.delay.min` | `nodejs_eventloop_delay_min_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안의 최소 이벤트 루프 지연 |
| Node 런타임 | `nodejs.eventloop.delay.max` | `nodejs_eventloop_delay_max_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안의 최대 이벤트 루프 지연 |
| Node 런타임 | `nodejs.eventloop.delay.mean` | `nodejs_eventloop_delay_mean_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안의 평균 이벤트 루프 지연 |
| Node 런타임 | `nodejs.eventloop.delay.stddev` | `nodejs_eventloop_delay_stddev_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안 이벤트 루프 지연의 표준 편차 |
| Node 런타임 | `nodejs.eventloop.delay.p50` | `nodejs_eventloop_delay_p50_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안 이벤트 루프 지연의 50번째 백분위수 |
| Node 런타임 | `nodejs.eventloop.delay.p90` | `nodejs_eventloop_delay_p90_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안 이벤트 루프 지연의 90번째 백분위수 |
| Node 런타임 | `nodejs.eventloop.delay.p99` | `nodejs_eventloop_delay_p99_seconds` | Gauge | seconds | 마지막 샘플링 간격 동안 이벤트 루프 지연의 99번째 백분위수 |
| 네트워크 | `obi.network.flow.bytes` | `obi_network_flow_bytes_total` | Counter | bytes | 송신 네트워크 엔드포인트에서 수신 네트워크 엔드포인트로 보낸 바이트 |
| 네트워크 | `obi.network.flow.packets` | `obi_network_flow_packets_total` | Counter | packets | 송신 네트워크 엔드포인트에서 수신 네트워크 엔드포인트로 관찰된 패킷 |
| 네트워크 | `obi.network.inter.zone.bytes` | `obi_network_inter_zone_bytes_total` | Counter | bytes | 클러스터의 클라우드 가용 영역 사이를 흐르는 바이트(실험적, 현재 Kubernetes에서만 사용 가능) |
| 네트워크 | `obi.stat.tcp.rtt` | `obi_stat_tcp_rtt_seconds` | Histogram | seconds | 네트워크 엔드포인트 사이에서 관찰한 TCP 왕복 시간(RTT) 지연(StatsO11y) |
| 네트워크 | `obi.stat.tcp.failed.connections` | `obi_stat_tcp_failed_connections_total` | Counter | 1 | 엔드포인트 사이의 실패한 TCP 연결 시도, 실패 원인으로 레이블 지정(StatsO11y) |
| 네트워크 | `obi.stat.tcp.retransmits` | `obi_stat_tcp_retransmits_total` | Counter | 1 | 연결별로 관찰한 TCP 재전송(StatsO11y) |
| 네트워크 | `obi.stat.tcp.io` | `obi_stat_tcp_io_bytes_total` | Counter | bytes | TCP 연결과 I/O 방향별로 소켓 계층에서 전송한 바이트(StatsO11y) |

:::note
- v0.10.0은 OpenTelemetry 시맨틱 컨벤션 이름 `rpc.client.call.duration`과
  `rpc.server.call.duration`을 채택했다. 대응하는 Prometheus 메트릭 이름에는 표와
  같이 `_call_`이 들어간다.
- v0.12.1부터 서버 측 Redis 및 Memcached 측정값은 `db.client.operation.duration`
  대신 `db.server.operation.duration`을 사용한다. 해당 서버 측 측정값을 조회하는
  대시보드와 알림을 업데이트한다.
:::

.NET의 프로세서 수와 힙 크기 측정 도구(instrument)는 OTLP에서는 UpDownCounter를, Prometheus에서는 게이지를 사용한다.

OBI는 [스팬 메트릭](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/spanmetricsconnector)과 [서비스 그래프 메트릭](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/connector/servicegraphconnector)도 내보낼 수 있으며, [features](/docs/zero-code/obi/configure/options/) 구성 옵션으로 활성화한다.

v0.14.0부터 `application` 기능에는 HTTP 본문 크기 히스토그램이 포함된다. RED 메트릭만 원하면 `application_red`를 대신 사용하거나, 같은 기능 목록에서 `application_red`와 `application_sizes`를 함께 지정한다. [메트릭 내보내기 기능](/docs/zero-code/obi/configure/export-data/#metrics-export-features)을 참고한다.

HTTP 시간 메트릭과 본문 크기 메트릭은 이제 실패한 요청에 기본적으로 `error.type`을 포함한다. 해당 Prometheus 시계열에는 `error_type` 레이블이 있으며, 성공한 요청은 값이 비어 있다. 이전 시계열에 일치하는 대시보드와 알림을 업데이트한다. OTLP 스팬 메트릭은 더는 각 데이터 포인트에 `host.id`를 넣지 않는다. 이 속성은 리소스와 `target_info`에 남아 있다. OBI의 Prometheus 익스포터는 영향을 받지 않는다.

v0.15.2부터 데이터베이스 시간 메트릭에는 기본적으로 `db.collection.name`이 포함된다. RPC 클라이언트 시간에는 `server.port`가, 실패한 RPC 서버 시간에는 `error.type`이 포함된다. 메시징 시간 메트릭은 작업 타입과 구독 이름으로도 나뉠 수 있다. MQTT SUBSCRIBE는 대상 이름 대신 구독 이름을 사용한다. [카디널리티](/docs/zero-code/obi/cardinality/)를 추정하거나 기존 쿼리를 업데이트할 때 이 차원들을 검토한다.

[내부 메트릭](#internal-metrics)의 새 링 버퍼 카운터는 OTLP에서도 `obi.bpf.ringbuf.writes`와 `obi.bpf.ringbuf.write.failures`로 사용할 수 있다.

<a id="service-graph-limitations"></a>

## 서비스 그래프 제한 사항

여러 OBI 인스턴스의 Prometheus 서비스 그래프 메트릭을 결합할 때는 스크레이프 대상의 `instance` 레이블이나 동등한 외부 레이블을 유지한다. 메트릭에는 OBI 인스턴스를 고유하게 식별하는 레이블이 없다.

Kubernetes 인포머 캐시에 파드 메타데이터가 없거나 HTTP가 아닌 대상에 Kubernetes 메타데이터가 없으면 대상이 `outgoing`으로 표시될 수 있다. OBI가 대상을 Kubernetes 서비스로 해석하면, 그 서비스를 파드의 재정의된 OpenTelemetry 서비스 이름이나 네임스페이스와 일치시킬 수 없다. 그러면 그래프에 같은 서비스의 Kubernetes 이름과 OpenTelemetry 이름이 별도 노드로 표시될 수 있다.

## OBI 메트릭의 속성

간결하게 하려고 이 목록의 메트릭과 속성은 OTel `dot.notation`을 사용한다. Prometheus 익스포터를 사용하면 메트릭은 `underscore_notation`을 사용한다.

표시하거나 숨길 속성을 구성하려면 [구성 문서](/docs/zero-code/obi/configure/options/)의 `attributes`->`select` 섹션을 확인한다.

| 메트릭 | 이름 | 기본값 |
| ------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------- |
| Application (all)                     | `http.request.method`                                       | shown                                             |
| Application (all)                     | `http.response.status_code`                                 | shown                                             |
| 애플리케이션(전체) | `http.route` | `routes` 구성 섹션이 있으면 표시 |
| 애플리케이션(전체) | `k8s.daemonset.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.deployment.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.namespace.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.node.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.owner.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.pod.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.container.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.pod.start_time` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.pod.uid` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.replicaset.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.statefulset.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `k8s.cluster.name` | Kubernetes 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `container.id` | 도커 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `container.name` | 도커 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.provider` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.platform` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.region` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.account.id` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.availability_zone` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `cloud.resource_id` | 클라우드 메타데이터가 활성화되면 표시(Azure만) |
| 애플리케이션(전체) | `host.id` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `host.type` | 클라우드 메타데이터가 활성화되면 표시 |
| 애플리케이션(전체) | `host.image.id` | 클라우드 메타데이터가 활성화되면 표시(AWS만) |
| 애플리케이션(전체) | `gcp.gce.instance.name` | 클라우드 메타데이터가 활성화되면 표시(GCP만) |
| 애플리케이션(전체) | `gcp.gce.instance.hostname` | 클라우드 메타데이터가 활성화되면 표시(GCP만) |
| Application (all)                     | `service.name`                                              | shown                                             |
| Application (all)                     | `service.namespace`                                         | shown                                             |
| Application (all)                     | `target.instance`                                           | shown                                             |
| Application (all)                     | `url.path`                                                  | hidden                                            |
| Application (client)                  | `server.address`                                            | hidden                                            |
| Application (client)                  | `server.port`                                               | hidden                                            |
| Application `rpc.*`                   | `rpc.response.status_code`                                  | shown                                             |
| Application `rpc.*`                   | `rpc.method`                                                | shown                                             |
| Application `rpc.*`                   | `rpc.system.name`                                           | shown                                             |
| `rpc.client.call.duration`            | `server.port`                                               | shown                                             |
| `rpc.server.call.duration` | `error.type` | 실패한 요청에 표시 |
| Application (server)                  | `client.address`                                            | hidden                                            |
| `obi.network.flow.bytes`              | `obi.ip`                                                    | hidden                                            |
| `db.client.operation.duration`        | `db.operation.name`                                         | shown                                             |
| `db.client.operation.duration`        | `db.collection.name`                                        | shown                                             |
| `db.server.operation.duration`        | `db.operation.name`                                         | shown                                             |
| `db.server.operation.duration`        | `db.collection.name`                                        | shown                                             |
| `messaging.client.operation.duration` | `messaging.system`                                          | shown                                             |
| `messaging.client.operation.duration` | `messaging.destination.name`                                | shown                                             |
| `messaging.client.operation.duration` | `messaging.operation.type`                                  | shown                                             |
| `messaging.client.operation.duration` | `messaging.destination.subscription.name` | 값이 있으면 표시 |
| `messaging.process.duration`          | `messaging.system`                                          | shown                                             |
| `messaging.process.duration`          | `messaging.destination.name`                                | shown                                             |
| `messaging.process.duration` | `messaging.destination.subscription.name` | 값이 있으면 표시 |
| `obi.network.flow.bytes`              | `client.port`                                               | hidden                                            |
| `obi.network.flow.bytes`              | `direction`                                                 | shown                                             |
| `obi.network.flow.bytes`              | `dst.address`                                               | hidden                                            |
| `obi.network.flow.bytes` | `dst.cidr` | `cidrs` 구성 섹션이 있으면 표시 |
| `obi.network.flow.bytes`              | `dst.name`                                                  | hidden                                            |
| `obi.network.flow.bytes`              | `dst.port`                                                  | hidden                                            |
| `obi.network.flow.bytes`              | `dst.zone` (only Kubernetes)                                | hidden                                            |
| `obi.network.flow.bytes`              | `iface`                                                     | hidden                                            |
| `obi.network.flow.bytes` | `k8s.cluster.name` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.dst.name`                                              | hidden                                            |
| `obi.network.flow.bytes` | `k8s.dst.namespace` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.dst.node.ip`                                           | hidden                                            |
| `obi.network.flow.bytes`              | `k8s.dst.node.name`                                         | hidden                                            |
| `obi.network.flow.bytes` | `k8s.dst.owner.type` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.dst.type`                                              | hidden                                            |
| `obi.network.flow.bytes` | `k8s.dst.owner.name` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.src.name`                                              | hidden                                            |
| `obi.network.flow.bytes` | `k8s.src.namespace` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.src.node.ip`                                           | hidden                                            |
| `obi.network.flow.bytes` | `k8s.src.owner.name` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes` | `k8s.src.owner.type` | Kubernetes가 활성화되면 표시 |
| `obi.network.flow.bytes`              | `k8s.src.type`                                              | hidden                                            |
| `obi.network.flow.bytes`              | `server.port`                                               | hidden                                            |
| `obi.network.flow.bytes`              | `src.address`                                               | hidden                                            |
| `obi.network.flow.bytes` | `src.cidr` | `cidrs` 구성 섹션이 있으면 표시 |
| `obi.network.flow.bytes`              | `src.name`                                                  | hidden                                            |
| `obi.network.flow.bytes`              | `src.port`                                                  | hidden                                            |
| `obi.network.flow.bytes`              | `src.zone` (only Kubernetes)                                | hidden                                            |
| `obi.network.flow.bytes`              | `transport`                                                 | hidden                                            |
| `obi.network.flow.bytes`              | `network.type`                                              | hidden                                            |
| `obi.network.flow.bytes`              | `network.protocol.name`                                     | hidden                                            |
| `obi.network.flow.bytes` | `src.country` | `geoip` 구성 섹션이 있으면 표시 |
| `obi.network.flow.bytes` | `src.asn` | `geoip` 구성 섹션이 있으면 표시 |
| `obi.network.flow.bytes` | `dst.country` | `geoip` 구성 섹션이 있으면 표시 |
| `obi.network.flow.bytes` | `dst.asn` | `geoip` 구성 섹션이 있으면 표시 |
| `obi.stat.tcp.rtt`                    | `obi.ip`                                                    | hidden                                            |
| `obi.stat.tcp.rtt`                    | `src.address`                                               | hidden                                            |
| `obi.stat.tcp.rtt`                    | `dst.address`                                               | hidden                                            |
| `obi.stat.tcp.rtt`                    | `src.port`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `dst.port`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `src.name`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `dst.name`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `src.zone`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `dst.zone`                                                  | hidden                                            |
| `obi.stat.tcp.rtt`                    | `network.tcp.handshake.role`                                | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `obi.ip`                                                    | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `src.address`                                               | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `dst.address`                                               | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `src.port`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `dst.port`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `src.name`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `dst.name`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `src.zone`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `dst.zone`                                                  | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `reason`                                                    | hidden                                            |
| `obi.stat.tcp.failed.connections`     | `network.tcp.handshake.role`                                | hidden                                            |
| `obi.stat.tcp.retransmits` | 송신지/수신지 주소, 포트, 이름, 영역 속성 | 숨김 |
| `obi.stat.tcp.io` | 송신지/수신지 주소, 포트, 이름, 영역 속성 | 숨김 |
| `obi.stat.tcp.io`                     | `network.io.direction`                                      | shown                                             |
| 트레이스(HTTP) | `url.query` | 쿼리 문자열이 있으면 표시 |
| Traces (GraphQL)                      | `graphql.document`                                          | hidden                                            |
| Traces (SQL, Redis)                   | `db.query.text`                                             | hidden                                            |

:::note
`obi.network.inter.zone.bytes` 메트릭은 `obi.network.flow.bytes`와 같은 속성 집합을 지원하지만, `k8s.cluster.name`, `src.zone`, `dst.zone`을 제외한 모든 속성은 기본적으로 숨겨진다.

`obi.network.flow.packets` 메트릭은 `obi.network.flow.bytes`와 같은 속성과 기본값을 지원한다. JVM 메모리 메트릭에는 `jvm.memory.type`과 `jvm.memory.pool.name`이 포함된다. `nodejs.eventloop.time` 메트릭에는 값이 `idle` 또는 `active`인 `nodejs.eventloop.state`가 포함된다.
:::

<a id="internal-metrics"></a>

## 내부 메트릭

:::caution
OBI v0.12.1은 내부 OTLP 메트릭 이름 네 개에서 Prometheus 방식 접미사를 제거했다. OTLP 쿼리를 `obi.bpf.map.entries_total`에서 `obi.bpf.map.entries`로, `obi.bpf.map.max_entries_total`에서 `obi.bpf.map.max_entries`로, `obi.bpf.network.packets.total`에서 `obi.bpf.network.packets`로, `obi.bpf.network.ignored.packets.total`에서 `obi.bpf.network.ignored.packets`로 업데이트한다. 대응하는 Prometheus 카운터 이름은 그대로이다. Prometheus 게이지 이름은 `obi_bpf_map_entries`와 `obi_bpf_map_max_entries`가 된다.
:::

OBI는 내부 메트릭을 Prometheus 형식으로 [보고하도록 구성](/docs/zero-code/obi/configure/internal-metrics-reporter/)할 수 있다.

| 이름 | 타입 | 설명 |
| --------------------------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| `obi_ebpf_tracer_flushes` | Histogram | eBPF 트레이서에서 다음 파이프라인 단계로 플러시한 트레이스 그룹의 길이 |
| `obi_otel_metric_exports_total` | Counter | 원격 OTel 컬렉터(Collector)에 제출한 메트릭 배치의 길이 |
| `obi_otel_metric_export_errors_total` | CounterVec | 실패한 OTel 메트릭 내보내기의 에러 타입별 에러 수 |
| `obi_otel_trace_exports_total` | Counter | 원격 OTel 컬렉터에 제출한 트레이스 배치의 길이 |
| `obi_otel_trace_export_errors_total` | CounterVec | 실패한 OTel 트레이스 내보내기의 에러 타입별 에러 수 |
| `obi_prometheus_http_requests_total` | CounterVec | HTTP 포트와 경로로 구분한 Prometheus 스크레이프 엔드포인트 요청 수 |
| `obi_bpf_network_ignored_packets_total` | Counter | 플로우 집계 전에 OBI 네트워크 필터가 버린 네트워크 패킷 수 |
| `obi_bpf_ringbuf_writes_total` | CounterVec | 각 링 버퍼에 시도한 쓰기 횟수, `bpf_map_name`으로 레이블 지정 |
| `obi_bpf_ringbuf_write_failures_total` | CounterVec | 링 버퍼가 가득 차서 실패한 쓰기 횟수, `bpf_map_name`으로 레이블 지정 |
| `obi_instrumented_processes` | GaugeVec | OBI가 계측한 프로세스, 프로세스 이름 포함 |
| `obi_internal_build_info` | GaugeVec | 빌드 시각과 커밋 해시를 포함한 OBI 바이너리 버전 정보 |
| `obi_avoided_services` | GaugeVec | OpenTelemetry SDK 내보내기를 감지해 OBI가 텔레메트리를 억제한 서비스 |
