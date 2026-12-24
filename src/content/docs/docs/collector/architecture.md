---
title: 아키텍처
---

OpenTelemetry 컬렉터(Collector)는 텔레메트리를 수신하고 처리한 뒤 옵저버빌리티 백엔드 같은 여러 대상으로 내보낼 수 있는 실행 파일이다.

컬렉터는 텔레메트리 데이터를 주고받는 데 널리 쓰이는 여러 오픈 소스 프로토콜을 지원하며, 프로토콜을 더 추가할 수 있는 확장 가능한 아키텍처를 제공한다.

데이터의 수신, 처리, 내보내기는 [파이프라인](#pipelines)으로 이루어진다. 컬렉터에는 파이프라인을 하나 이상 구성할 수 있다.

각 파이프라인은 다음으로 구성된다.

- 데이터를 수집하는 [리시버](#receivers) 집합.
- 리시버에서 데이터를 받아 처리하는 일련의 선택적
  [프로세서](#processors).
- 프로세서에서 데이터를 받아 컬렉터 외부로 보내는
  [익스포터](#exporters) 집합.

같은 리시버를 여러 파이프라인에 포함할 수 있고, 여러 파이프라인이 같은 익스포터를 포함할 수 있다.

<a id="pipelines"></a>

## 파이프라인

파이프라인은 컬렉터에서 데이터가 거치는 경로를 정의한다. 수신에서 처리(또는 수정)를 거쳐 마지막으로 내보내기까지다.

파이프라인은 트레이스, 메트릭, 로그의 세 가지 텔레메트리 데이터 유형을 처리할 수 있다. 데이터 유형은 파이프라인의 속성이며 구성에서 정의한다. 파이프라인에서 사용하는 리시버, 프로세서, 익스포터는 해당 데이터 유형을 지원해야 한다. 그렇지 않으면 구성을 불러올 때 `pipeline.ErrSignalNotSupported` 예외가 보고된다.

다음 다이어그램은 일반적인 파이프라인을 나타낸다.

```mermaid
---
title: Pipeline
---
flowchart LR
  R1(Receiver 1) --> P1[Processor 1]
  R2(Receiver 2) --> P1
  RM(...) ~~~ P1
  RN(Receiver N) --> P1
  P1 --> P2[Processor 2]
  P2 --> PM[...]
  PM --> PN[Processor N]
  PN --> FO((fan-out))
  FO --> E1[[Exporter 1]]
  FO --> E2[[Exporter 2]]
  FO ~~~ EM[[...]]
  FO --> EN[[Exporter N]]
```

파이프라인에는 리시버가 하나 이상 있을 수 있다. 모든 리시버의 데이터는 첫 번째 프로세서로 전달되고, 이 프로세서는 데이터를 처리한 뒤 다음 프로세서로 전달한다. 샘플링이나 필터링을 하는 프로세서는 데이터를 버릴 수도 있다. 이 과정은 파이프라인의 마지막 프로세서가 데이터를 익스포터로 전달할 때까지 이어진다. 각 익스포터는 모든 데이터 요소의 사본을 받는다. 마지막 프로세서는 `fanoutconsumer`를 사용해 데이터를 여러 익스포터로 보낸다.

파이프라인은 구성의 파이프라인 정의를 바탕으로 컬렉터가 시작할 때 만들어진다.

파이프라인 구성은 보통 다음과 같다.

```yaml
service:
  pipelines: # section that can contain multiple subsections, one per pipeline
    traces: # type of the pipeline
      receivers: [otlp, zipkin]
      processors: [memory_limiter]
      exporters: [otlp, zipkin]
```

앞의 예시는 트레이스 유형 텔레메트리 데이터를 위한 파이프라인을 정의하며, 리시버 두 개, 프로세서 한 개, 익스포터 두 개로 이루어진다.

<a id="receivers"></a>

### 리시버

리시버는 보통 네트워크 포트에서 수신 대기하며 텔레메트리 데이터를 받는다. 스크레이퍼처럼 데이터를 능동적으로 가져올 수도 있다. 일반적으로 리시버 하나는 받은 데이터를 파이프라인 하나로 보내도록 구성한다. 하지만 같은 리시버가 받은 동일한 데이터를 여러 파이프라인으로 보내도록 구성할 수도 있다. 여러 파이프라인의 `receivers` 키에 같은 리시버를 나열하면 된다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: localhost:4317

service:
  pipelines:
    traces: # a pipeline of “traces” type
      receivers: [otlp]
      processors: [memory_limiter]
      exporters: [otlp]
    traces/2: # another pipeline of “traces” type
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

위 예시에서 `otlp` 리시버는 `traces` 파이프라인과 `traces/2` 파이프라인에 같은 데이터를 보낸다.

> 이 구성은 `type[/name]` 형식의 복합 키 이름을 사용한다.

컬렉터가 이 구성을 불러오면 결과는 다음 다이어그램과 같다(간결하게 하려고 프로세서와 익스포터 일부는 생략했다).

```mermaid
flowchart LR
  R1("`#quot;opentelemetry-collector#quot; Receiver`") --> FO((fan-out))
  FO -->|Pipeline 'traces'| P1["`#quot;memory_limiter#quot; Processor`"]
  FO -->|Pipeline 'traces/2'| P2["`#quot;transform#quot; Processor`"]
  P1 ~~~ M1[...]
  P2 ~~~ M2[...]
```

:::caution
같은 리시버를 둘 이상의 파이프라인에서 참조하면, 컬렉터는 런타임에 리시버 인스턴스를 하나만 만들고 이 인스턴스가 데이터를 팬아웃 컨슈머로 보낸다. 팬아웃 컨슈머는 다시 각 파이프라인의 첫 번째 프로세서로 데이터를 보낸다. 리시버에서 팬아웃 컨슈머를 거쳐 프로세서까지의 데이터 전달은 동기 함수 호출로 이루어진다. 따라서 프로세서 하나가 호출을 블록하면 이 리시버에 연결된 다른 파이프라인도 같은 데이터를 받지 못하고, 리시버 자체도 새로 받은 데이터의 처리와 전달을 멈춘다.
:::

<a id="exporters"></a>

### 익스포터

익스포터는 보통 받은 데이터를 네트워크상의 목적지로 전달하지만 다른 곳으로 보낼 수도 있다. 예를 들어 `debug` 익스포터는 텔레메트리 데이터를 로깅 대상에 기록한다.

구성에서는 같은 유형의 익스포터를 여러 개 둘 수 있으며, 같은 파이프라인 안에서도 가능하다. 예를 들어 `otlp` 익스포터 두 개를 정의하고 각각 다른 OTLP 엔드포인트로 보내게 할 수 있다.

```yaml
exporters:
  otlp/1:
    endpoint: example.com:4317
  otlp/2:
    endpoint: localhost:14317
```

익스포터는 보통 파이프라인 하나에서 데이터를 받는다. 하지만 여러 파이프라인이 같은 익스포터로 데이터를 보내도록 구성할 수도 있다.

```yaml
exporters:
  otlp:
    protocols:
      grpc:
        endpoint: localhost:14250

service:
  pipelines:
    traces: # a pipeline of “traces” type
      receivers: [zipkin]
      processors: [memory_limiter]
      exporters: [otlp]
    traces/2: # another pipeline of “traces” type
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

위 예시에서 `otlp` 익스포터는 `traces` 파이프라인과 `traces/2` 파이프라인에서 데이터를 받는다. 컬렉터가 이 구성을 불러오면 결과는 다음 다이어그램과 같다(간결하게 하려고 프로세서와 리시버 일부는 생략했다).

```mermaid
flowchart LR
  M1[...] ~~~ P1["`#quot;memory_limiter#quot; Processor`"]
  M2[...] ~~~ P2["`#quot;transform#quot; Processor`"]
  P1 -->|Pipeline 'traces'|E1[["`#quot;otlp#quot; Exporter`"]]
  P2 -->|Pipeline 'traces/2'|E1
```

<a id="processors"></a>

### 프로세서

파이프라인에는 순차적으로 연결된 프로세서를 둘 수 있다. 첫 번째 프로세서는 파이프라인에 구성된 하나 이상의 리시버에서 데이터를 받고, 마지막 프로세서는 파이프라인에 구성된 하나 이상의 익스포터로 데이터를 보낸다. 첫 번째와 마지막 사이의 모든 프로세서는 바로 앞의 프로세서 하나에서만 데이터를 받고 바로 뒤의 프로세서 하나에만 데이터를 보낸다.

프로세서는 스팬에 속성을 추가하거나 제거하는 것처럼 데이터를 전달하기 전에 변환할 수 있다. 데이터를 전달하지 않기로 결정해 버릴 수도 있다(예: `probabilisticsampler` 프로세서). 새 데이터를 생성할 수도 있다.

여러 파이프라인의 `processors` 키에서 같은 이름의 프로세서를 참조할 수 있다. 이 경우 각 프로세서에는 같은 구성이 사용되지만, 파이프라인마다 항상 자체 프로세서 인스턴스를 가진다. 각 프로세서는 자체 상태를 유지하며, 프로세서는 파이프라인 간에 공유되지 않는다. 예를 들어 `transform` 프로세서를 여러 파이프라인에서 사용하면 파이프라인마다 별도의 transform 프로세서가 생긴다. 다만 구성에서 같은 키를 참조하면 각 transform 프로세서는 똑같이 구성된다. 다음 구성을 보자.

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(resource.attributes["namespace"],
        resource.attributes["k8s.namespace.name"])
      - delete_key(resource.attributes, "k8s.namespace.name")

service:
  pipelines:
    traces: # a pipeline of “traces” type
      receivers: [zipkin]
      processors: [transform]
      exporters: [otlp]
    traces/2: # another pipeline of “traces” type
      receivers: [otlp]
      processors: [transform]
      exporters: [otlp]
```

컬렉터가 이 구성을 불러오면 결과는 다음 다이어그램과 같다.

```mermaid
---
title: Pipeline "traces"
---
flowchart LR
  R1("`zipkin Receiver`") --> P1["`#quot;transform#quot; Processor`"]
  P1 --> E1[["`#quot;otlp#quot; Exporter`"]]
```

```mermaid
---
title: Pipeline "traces/2"
---
flowchart LR
  R1("`otlp Receiver`") --> P1["`#quot;transform#quot; Processor`"]
  P1 --> E1[["`#quot;otlp#quot; Exporter`"]]
```

각 `transform` 프로세서는 `send_batch_size`가 `10000`으로 똑같이 구성되어 있지만 서로 독립된 인스턴스다.

> 한 파이프라인의 `processors` 키에서 같은 이름의 프로세서를 여러 번 참조해서는 안 된다.

## 에이전트로 실행하기

일반적인 VM이나 컨테이너에서는 사용자 애플리케이션이 OpenTelemetry 라이브러리를 사용하는 프로세스나 파드에서 실행된다. 이전에는 라이브러리가 트레이스, 메트릭, 로그의 기록, 수집, 샘플링, 집계를 모두 맡았고, 라이브러리 익스포터를 통해 데이터를 다른 영구 저장 백엔드로 내보내거나 로컬 zpages에 표시했다. 이 방식에는 다음과 같은 단점이 있다.

1. OpenTelemetry 라이브러리마다 익스포터와 zpages를 해당 언어로 다시
   구현해야 한다.
2. 일부 프로그래밍 언어(예: Ruby, PHP)에서는 프로세스 안에서 통계를
   집계하기 어렵다.
3. OpenTelemetry 스팬, 통계, 메트릭을 내보내려면 애플리케이션 사용자가
   라이브러리 익스포터를 직접 추가하고 바이너리를 다시 배포해야 한다.
   특히 장애가 발생해 사용자가 곧바로 OpenTelemetry로 문제를 조사하려
   할 때 이 작업은 어렵다.
4. 애플리케이션 사용자가 익스포터의 구성과 초기화를 책임져야 한다. 이 작업은
   실수하기 쉽고(예: 잘못된 자격 증명이나 모니터링 대상 리소스 설정),
   사용자는 코드를 OpenTelemetry로 “오염”시키기를 꺼릴 수
   있다.

위 문제를 해결하려면 OpenTelemetry 컬렉터를 에이전트로 실행할 수 있다. 에이전트는 VM이나 컨테이너에서 데몬으로 실행되며 라이브러리와 독립적으로 배포할 수 있다. 에이전트가 배포되어 실행되면 라이브러리에서 트레이스, 메트릭, 로그를 가져와 다른 백엔드로 내보낼 수 있어야 한다. 에이전트에 라이브러리로 구성(샘플링 확률 등)을 내려보내는 기능을 줄 수도 있다. 프로세스 안에서 통계를 집계할 수 없는 언어는 원시 측정값을 보내고 에이전트가 집계하게 할 수 있다.

```mermaid
flowchart LR
  subgraph S1 ["#nbsp;"]
      subgraph S2 ["#nbsp;"]
        subgraph VM [VM]
            PR["Process [Library]"] -->|Push sample spans, metrics| AB[Agent Binary]
            AB -->|Push configs| PR
        end
        subgraph K8s-pod [K8s Pod]
            AC["`App Container [Library]`"] --> AS[Agent Sidecar]
            AS --> AC
        end
        subgraph K8s-node [K8s Node]
            subgraph Pod1 [Pod]
                APP1[App] ~~~ APP2[App]
            end
            subgraph Pod2 [Pod]
                APP3[App] ~~~ APP4[App]
            end
            subgraph Pod3 [Pod]
                APP5[App] ~~~ APP6[App]
            end
            subgraph AD [Agent Daemonset]
            end
            APP1 --> AD
            APP2 --> AD
            APP4 --> AD
            APP6 --> AD
        end
      end
      subgraph Backends ["#nbsp;"]
          AB --> BE[Backend]
          AS --> PRM[Prometheus Backend]
          AS --> JA[Jaeger Backend]
          AD --> JA
      end
  end

class S2 noLines;
class VM,K8s-pod,K8s-node,Pod1,Pod2,Pod3,Backends withLines;
class PR,AB,AC,AS,APP1,APP2,APP3,APP4,APP5,APP6,AD,BE,PRM,JA nodeStyle
classDef noLines stroke:#fff,stroke-width:4px,color:#000000;
classDef withLines fill:#fff,stroke:#4f62ad,color:#000000;
classDef nodeStyle fill:#e3e8fc,stroke:#4f62ad,color:#000000;
```

> 다른 라이브러리의 개발자와 메인테이너를 위한 참고: 특정 리시버를 추가하면 Zipkin, Prometheus 같은 다른 트레이싱·모니터링 라이브러리의 트레이스, 메트릭, 로그를 받도록 에이전트를 구성할 수 있다. 자세한 내용은 [리시버](#receivers)를 참고한다.

## 게이트웨이로 실행하기

OpenTelemetry 컬렉터는 게이트웨이 인스턴스로 실행해, 하나 이상의 에이전트나 라이브러리, 또는 지원 프로토콜 중 하나로 데이터를 내보내는 태스크나 에이전트가 보낸 스팬과 메트릭을 받을 수 있다. 컬렉터는 구성된 익스포터로 데이터를 보내도록 설정한다. 다음 그림은 배포 아키텍처를 요약한 것이다.

```mermaid
flowchart LR
  subgraph S1 ["#nbsp;"]
      subgraph S2 ["#nbsp;"]
        subgraph S3 ["#nbsp;"]
          subgraph VM [VM]
              PR["Process [Library]"]
          end
          subgraph K8s-pod [K8s Pod]
              AC["`App Container [Library]`"]
          end
          subgraph K8s-node [K8s Node]
              subgraph Pod1 [Pod]
                  APP1[App] ~~~ APP2[App]
              end
              subgraph Pod2 [Pod]
                  APP3[App] ~~~ APP4[App]
              end
              subgraph Pod3 [Pod]
                  APP5[App] ~~~ APP6[App]
              end
              subgraph AD [Agent Daemonset]
              end
              APP1 --> AD
              APP2 --> AD
              APP4 --> AD
              APP6 --> AD
          end
        end
        subgraph S4 ["#nbsp;"]
            PR --> OTEL["`OpenTelemetry Collector Service`"]
            AC --> OTEL
            AD --> OTEL
            OTEL ---> BE[Backend X]
        end
      end
      subgraph S5 ["#nbsp;"]
        subgraph S6 ["#nbsp;"]
            JA[Jaeger Backend]
        end
        subgraph S7 ["#nbsp;"]
            PRM[Prometheus Backend]
        end
      end
      JA ~~~ PRM
      OTEL --> JA
      OTEL --> PRM
  end

class S1,S3,S4,S5,S6,S7,S8 noLines;
class VM,K8s-pod,K8s-node,Pod1,Pod2,Pod3 withLines;
class S2 lightLines
class PR,AC,APP1,APP2,APP3,APP4,APP5,APP6,AD,OTEL,BE,JA,PRM nodeStyle
classDef noLines stroke-width:0px,color:#000000;
classDef withLines fill:#fff,stroke:#4f62ad,color:#000000;
classDef lightLines stroke:#acaeb0,color:#000000;
classDef nodeStyle fill:#e3e8fc,stroke:#4f62ad,color:#000000;
```

OpenTelemetry 컬렉터는 다른 구성으로도 배포할 수 있다. 예를 들어 리시버가 지원하는 형식 중 하나로 다른 에이전트나 클라이언트의 데이터를 받을 수 있다.
