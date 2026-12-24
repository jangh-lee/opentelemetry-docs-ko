---
title: OBI 메트릭 카디널리티
description: 계측 환경의 규모와 복잡도를 고려해, 기본 OBI 설치가 생성하는 메트릭의 카디널리티를 계산하는 방법을 개괄한다.
sidebar:
  label: 메트릭 카디널리티
---

[OBI 메트릭](/docs/zero-code/obi/metrics/)의 카디널리티는 계측 환경의 규모와 복잡도에 크게 좌우되므로, 간단하고 정확한 공식을 제시할 방법은 없다.

이 문서는 기본 OBI 설치가 생성할 수 있는 메트릭 카디널리티의 근사치를 제시한다. 메트릭 패밀리마다 선택적으로 활성화하거나 비활성화할 수 있으므로, OBI가 생성할 수 있는 메트릭 유형별로 여러 절로 나눈다.

아래의 시계열 수 계산 예시는 클러스터 하나, 클래식 프로메테우스 히스토그램, OBI의 기본 버킷 경계를 가정한다. 네이티브 히스토그램과 OTLP 히스토그램은 표현 방식이 다르다. 클러스터별로 따로 추정한다.

## 용어

계속하기 전에, 모호하거나 해석이 갈릴 수 있는 용어를 분명히 해 둔다.

- **인스턴스**: 각 계측 대상이다. 애플리케이션 수준 메트릭에서는 서비스 또는
  클라이언트 인스턴스이며, 쿠버네티스에서는 파드다. 애플리케이션 인스턴스 하나는
  여러 프로세스로 실행될 수 있다. 네트워크 수준 메트릭에서 각 인스턴스는 특정
  호스트의 모든 네트워크 흐름을 계측하는 OBI 인스턴스다.
- **인스턴스 소유자**: 쿠버네티스에서 대부분의 인스턴스(파드)에는 소유자
  리소스가 있다. 카디널리티를 통제하기 위해 인스턴스 대신 소유자에 대한
  데이터를 보고하고 싶을 때가 있다. 인스턴스 소유자의 예로는
  디플로이먼트(Deployment), 데몬셋(DaemonSet), 레플리카셋(ReplicaSet),
  스테이트풀셋(StatefulSet)이 있으며, 파드에 소유자가 없으면(단독 파드) 파드
  자체가 소유자로 보고된다.
- **URL Path**: 클라이언트가 보내고 서버가 받은 URL 요청의 원시 경로다. 예:
  `/clients/348579843/command/833`.
- **URL Route**: 카디널리티를 통제하기 위해 의미 단위로 묶은 URL 요청의 집계
  경로다. 보통 일부 웹 프레임워크에서 코드로 HTTP 요청을 정의하는 방식을
  따른다. 예: `/clients/{clientId}/command/{command_num}`.
- **작업(Operation)**: 요청한 기능이 무엇인지 나타낸다.
  - HTTP: `GET` 같은 모든 HTTP 동사와 그 뒤의 URL route
  - gRPC: 서비스의 경로
  - SQL: `SELECT`, `UPDATE` 같은 SQL 명령과 그 뒤의 대상 테이블
  - Kafka: Produce/Fetch
- **서버**: HTTP 또는 gRPC 요청을 받아 처리하는 모든 인스턴스다. 서버는
  클라이언트이기도 할 수 있다.
- **클라이언트**: HTTP, gRPC, 데이터베이스 또는 MQ 요청을 보내는 모든
  인스턴스다. 클라이언트는 서버이기도 할 수 있다.
- **서비스**: 쿠버네티스 맥락에서는 공통 호스트 이름과 포트로 접근하는 서버
  그룹이 제공하는 기능이다.
- **엔드포인트**: 서비스, 서버, 클라이언트를 식별하는 IP 또는 호스트 이름과
  포트다.
- **반환 코드:** 각 서비스 호출이 반환하며, 실행 결과에 대한 메타 정보를
  나타낸다. HTTP에서는 HTTP 상태 코드이고, 다른 프로토콜에서는 보통 0(성공)
  또는 1(오류)이다.

## 애플리케이션 수준 메트릭

애플리케이션 수준 메트릭에는 단순한 곱셈 공식을 적용할 수 없다. 카디널리티에 영향을 주는 요인이 여러 가지인데, 서로 선형 관계가 아니기 때문이다.

예를 들어 HTTP 라우트 수와 서버 주소 수는 모두 카디널리티를 늘리지만, 모든 서버 인스턴스가 같은 HTTP 라우트를 받는 것은 아니므로 단순히 곱할 수 없다.

다음 공식으로 매우 대략적인 최대 한도를 구할 수 있지만, [자체 측정](#case-study-cardinality-of-opentelemetry-demo)에서 관측한 카디널리티는 계산값보다 훨씬 낮았다. 따라서 어떤 추정치를 쓰든 내보낸 시계열을 함께 측정한다.

다만 전체 카디널리티에 영향을 줄 수 있는 요인은 다음과 같다.

- **Instances**: 계측 대상 엔티티의 수다. 서비스와 클라이언트가 모두 될 수 있다.
- **MetricNames**: 애플리케이션 수준 메트릭 이름의 수다. OBI가 계측하는
  애플리케이션 유형에 따라 다르다. 보고될 메트릭마다 하나씩 센다.
- 클라이언트 측 메트릭. OBI가 다른 애플리케이션에 요청을 보내는 애플리케이션을
  계측할 때 생긴다.
  - `http.client.request.duration`
  - `http.client.request.body.size`
  - `http.client.response.body.size`
  - `rpc.client.call.duration`
  - `db.client.operation.duration`
  - `messaging.client.operation.duration`
  - `messaging.process.duration`
- 서버 측 메트릭. OBI가 다른 애플리케이션의 요청을 처리하는 애플리케이션을
  계측할 때 생긴다.
  - `http.server.request.duration`
  - `http.server.request.body.size`
  - `http.server.response.body.size`
  - `rpc.server.call.duration`
- **오류 타입**: v0.14.0부터 HTTP duration과 본문 크기 프로메테우스 시계열에는
  `error_type` 레이블이 있다. 성공한 요청은 값이 비어 있다. 같은 작업,
  엔드포인트, 상태 코드에 여러 오류 타입이 있으면 시계열이 따로 생긴다. 모든
  HTTP 시계열에 고정 계수를 곱하지 말고 배포 환경에서 관측되는 값의 수를 센다.
- **데이터베이스 컬렉션과 RPC 포트**: v0.15.2부터 데이터베이스 duration
  메트릭에는 `db.collection.name`이, RPC 클라이언트 duration에는 `server.port`가,
  실패한 RPC 서버 duration에는 `error.type`이 기본으로 포함된다. 작업마다
  관측되는 서로 다른 조합의 수를 센다. 메시징 duration 메트릭은 작업 타입과
  구독 이름으로도 나뉠 수 있다.
- **HistogramBuckets**도 계산에 넣어야 한다. 이 예시의 애플리케이션 메트릭은
  모두 히스토그램이기 때문이다. OBI 기본값에는 명시적 duration 버킷 경계가 15개,
  본문 크기 경계가 10개 있다. 프로메테우스는 `+Inf` 버킷, sum, count를 더하므로
  속성 조합마다 각각 18개 또는 13개의 시계열이 생긴다.
- **Operations**는 호출되는 기능에 해당한다. HTTP 서비스에서는 HTTP 메서드와
  HTTP 라우트를 묶은 것이고, RPC에서는 RPC 메서드 이름이다.
- **Endpoints**는 서버 주소와 포트의 수다.
- **ReturnCodes**는 작업에서 나올 수 있는 결과의 수다. 보통 gRPC에서는 Ok/Err,
  HTTP에서는 HTTP 상태 코드다.

<a id="example-calculation"></a>

### 계산 예시

제시한 카디널리티 공식의 피연산자는 겹칠 수 있다. 예를 들어 계측한 클라이언트 애플리케이션이 `/foo`와 `/bar` HTTP 요청을 보내고 서비스 A와 B에 모두 연결한다면 다음과 같다.

- Operations: 2
- Endpoints: 2

`Operations * Endpoints` 곱은 카디널리티를 4배로 늘린다. 하지만 `/foo` 라우트가 서비스 A 전용이고 `/bar` 라우트가 서비스 B 전용이라면 실제 카디널리티 배수는 2에 불과하다.

카디널리티를 계산할 때는 낙관적 경계와 비관적 경계를 함께 잡는다.

다음 예시는 예시 시스템의 카디널리티를 계산하는 방법을 보여준다. 클라이언트와 Backend는 모두 OBI로 계측한다. 나머지 컴포넌트는 외부에 있다.

![예시 아키텍처](../../../../../../assets/docs/zero-code/obi/cardinality/cardinality-example.png)

비관적 계산은 다음과 같다.

```text
#Instances * #MetricNames * #HistogramSeries * #Operations * #Endpoints * #ReturnCodes
= 2 * 5 * 18 * 7 * 3 * 7 = 26,460
```

기준으로 삼은 수치는 다음과 같다.

- 인스턴스 2개: 클라이언트와 백엔드
- 역할과 프로토콜에 따른 메트릭 타입 5개:
  - 클라이언트
    - `rpc.client.call.duration`
  - RPC 서버로서의 백엔드
    - `rpc.server.call.duration`
  - SQL 및 HTTP 클라이언트로서의 백엔드
    - `http.client.request.duration`
    - `http.client.request.body.size`
    - `db.client.operation.duration`
- duration 히스토그램당 시계열 18개(명시적 버킷 15개, `+Inf`, sum, count).
  duration 히스토그램 크기를 비관적 경계로 사용한다. 본문 크기 히스토그램의
  시계열은 13개다
- 작업 7개: RPC Add/List/Delete, HTTP PUT, SQL Insert/Select/Delete
- 엔드포인트 3개: 백엔드, Identity provider, DB
- 반환 코드 7개: RPC OK/Err, HTTP 200/401/500, SQL OK/Err

이 경계는 일부러 느슨하게 잡았다. SQL 작업은 RPC와 HTTP 메트릭에 곱해지지 않으며, 각 메트릭은 클라이언트나 서버 중 한쪽만 방출한다. 또한 HTTP 상태 코드당 `error_type` 값이 하나라고 가정한다. 오류 타입이 더 있으면 시계열이 더 나뉠 수 있다. 계산 예시는 SQL 작업당 데이터베이스 컬렉션 하나, 엔드포인트당 RPC 서버 포트 하나, 실패한 작업당 RPC 오류 타입 하나도 가정한다.

이 가정에서는 나열한 메트릭 5개에서 시계열 417개를 셀 수 있으며, 이는 비관적 경계인 26,460개보다 훨씬 적다.

| # | 인스턴스 | 메트릭 | 엔드포인트 | 작업 | 코드 |
| --- | -------- | ------------------------------- | ------------- | ---------- | ---- |
| 1   | Client   | `rpc.client.call.duration`      | Backend       | Add        | OK   |
| 2   | Client   | `rpc.client.call.duration`      | Backend       | Add        | Err  |
| 3   | Client   | `rpc.client.call.duration`      | Backend       | List       | OK   |
| 4   | Client   | `rpc.client.call.duration`      | Backend       | List       | Err  |
| 5   | Client   | `rpc.client.call.duration`      | Backend       | Delete     | OK   |
| 6   | Client   | `rpc.client.call.duration`      | Backend       | Delete     | Err  |
| 7   | Backend  | `rpc.server.call.duration`      |               | Add        | OK   |
| 8   | Backend  | `rpc.server.call.duration`      |               | Add        | Err  |
| 9   | Backend  | `rpc.server.call.duration`      |               | List       | OK   |
| 10  | Backend  | `rpc.server.call.duration`      |               | List       | Err  |
| 11  | Backend  | `rpc.server.call.duration`      |               | Delete     | OK   |
| 12  | Backend  | `rpc.server.call.duration`      |               | Delete     | Err  |
| 13  | Backend  | `http.client.request.duration`  | Identity Prov | PUT /login | 200  |
| 14  | Backend  | `http.client.request.duration`  | Identity Prov | PUT /login | 401  |
| 15  | Backend  | `http.client.request.duration`  | Identity Prov | PUT /login | 500  |
| 16  | Backend  | `http.client.request.body.size` | Identity Prov | PUT /login | 200  |
| 17  | Backend  | `http.client.request.body.size` | Identity Prov | PUT /login | 401  |
| 18  | Backend  | `http.client.request.body.size` | Identity Prov | PUT /login | 500  |
| 19  | Backend  | `db.client.operation.duration`  | DB            | Insert     | OK   |
| 20  | Backend  | `db.client.operation.duration`  | DB            | Insert     | Err  |
| 21  | Backend  | `db.client.operation.duration`  | DB            | Select     | OK   |
| 22  | Backend  | `db.client.operation.duration`  | DB            | Select     | Err  |
| 23  | Backend  | `db.client.operation.duration`  | DB            | Delete     | OK   |
| 24  | Backend  | `db.client.operation.duration`  | DB            | Delete     | Err  |

간결하게 하기 위해 히스토그램 버킷은 세지 않았다. 다음으로 메트릭 인스턴스에 히스토그램 버킷과 히스토그램의 `_count`, `_sum`을 곱한다.

- 본문 크기 메트릭 인스턴스 3개 x 13 = 39
- duration 메트릭 인스턴스 21개 x 18 = 378

합산한 총 카디널리티: **417**

이 예시는 하나의 공식으로 배포 환경의 카디널리티를 예측할 수 없는 이유를 보여준다. 이 수치조차 활성화한 메트릭과 레이블 값에 따라 달라진다. 더 큰 쿠버네티스 클러스터에서는 실제 워크로드의 연결과 속성을 반영할 수 있도록 내보낸 시계열을 측정한다.

## 네트워크 수준 메트릭

네트워크 수준 메트릭은 애플리케이션 수준 메트릭보다 추정하기 쉽다. `network` 기능은 `obi.network.flow.bytes` 카운터를 내보낸다. 패킷 카운터와 존 간 바이트 카운터도 따로 활성화할 수 있다. 카디널리티는 어떤 엔드포인트끼리 통신하는지와 어떤 속성을 선택하는지에 따라 달라진다.

`obi.network.flow.bytes`의 기본 속성은 다음과 같다.

- `direction`: `request`, `response`, `unknown` 중 하나.
- 쿠버네티스 메타데이터를 활성화한 경우 소스와 대상 엔드포인트의 소유자 이름,
  소유자 타입, 네임스페이스: `k8s_src_owner_name`, `k8s_src_owner_type`,
  `k8s_src_namespace`, `k8s_dst_owner_name`, `k8s_dst_owner_type`,
  `k8s_dst_namespace`.
- `k8s_cluster_name`: 클러스터마다 고유하다. 다른 메트릭과 마찬가지로 단일
  클러스터를 가정한다. 이 속성에도 쿠버네티스 메타데이터가 필요하다.

이 예시에서 각 소유자 수는 네임스페이스, 소유자 이름, 소유자 타입의 서로 다른 조합 하나를 나타내므로 소유자 타입은 따로 곱하지 않는다. 소유자 쌍마다 관측되는 서로 다른 `direction` 값의 수를 센다.

단순화한 비관적 공식은 다음과 같다.

```text
#Directions * #SourceOwners * #DestinationOwners
```

여기서는 모든 소스 소유자가 모든 대상 소유자에 연결된다고 가정했다. 연결 계수를 적용하는 편이 더 현실적이다. 예를 들어 디플로이먼트/데몬셋/스테이트풀셋이 100개인 클러스터에서 각 소유자가 평균 2개의 다른 소유자에 연결된다면 카디널리티는 다음과 같다.

모든 소유자 쌍에서 `request`와 `response`가 모두 발생하면 바이트 카운터의 시계열은 2개 방향 x 소스 소유자 100개 x 대상 소유자 2개 = **400**개다. `unknown` 방향 값이 있으면 더 늘 수 있다. 추가 메트릭 기능도 시계열을 더한다.

## 서비스 그래프 메트릭

서비스 그래프 메트릭은 HTTP, RPC, SQL, Redis, Kafka처럼 애플리케이션 메트릭으로 계측할 수 있는 인스턴스에 대해 생성된다. 네트워크 메트릭은 어떤 프로토콜을 쓰든 네트워크 트래픽이 있는 모든 인스턴스에 대해 생성된다.

서비스 그래프 메트릭은 다음 메트릭을 생성한다.

- `traces_service_graph_request_client`: 버킷 15개의 히스토그램
- `traces_service_graph_request_server`: 버킷 15개의 히스토그램
- `traces_service_graph_request_failed_total`: 카운터
- `traces_service_graph_request_total`: 카운터

각 메트릭에는 다음 속성도 있다.

- `source`: obi
- `client`와 `client_namespace`
- `server`와 `server_namespace`

계산은 네트워크 메트릭과 비슷하지만 카디널리티가 더 높다.

- 네트워크 바이트 카운터 대신, 전체 카디널리티가 38인 메트릭/히스토그램 집합,
  즉 시계열 18개짜리 히스토그램 두 개와 카운터 두 개를 보고한다.
- 디플로이먼트처럼 인스턴스의 소유자별로 집계하지 않는다. 클라이언트는 요청을
  보내는 인스턴스이고, 서버는 보통 단일 서비스 인스턴스를 통해 접근하므로
  소유자일 수 있다.

## 스팬 메트릭

선택 기능인 `application_span_otel`을 사용하면 OBI는 다음을 내보낸다.

- `traces.span.metrics.duration`: 프로메테우스로 내보낼 때 명시적 버킷 15개,
  `+Inf`, sum, count를 가지는 히스토그램
- `traces.span.metrics.calls`: 카운터

사용 중단(deprecated)된 `application_span` 기능은 이전 이름인 `traces_spanmetrics_latency`와 `traces_spanmetrics_calls_total`을 사용한다. 사용 중단(deprecated)된 `application_span_sizes` 기능은 대체 기능 없이 크기 카운터 두 개를 추가한다. [메트릭 내보내기 기능](/docs/zero-code/obi/configure/export-data/#metrics-export-features)을 참고한다.

각 메트릭의 카디널리티를 늘릴 수 있는 속성은 다음과 같다.

- Service/ServiceNamespace/Instance ID
- 스팬 종류: Client/Server/Internal
- 스팬 이름: 보통 작업 이름이며 카디널리티가 높을 수 있다
- 반환 코드

최대 카디널리티는 대략 다음과 같이 계산할 수 있다.

```text
19 metric series * 3 span kinds * #Instances * #Operations * #ReturnCodes
```

[앞의 애플리케이션 메트릭 계산 예시](#example-calculation)에서처럼, 많은 수의 HTTP 반환 코드는 HTTP 서비스에만 곱해지고, 일부 인스턴스 그룹은 전체 라우트의 일부만 가진다고 가정했다.

<a id="case-study-cardinality-of-opentelemetry-demo"></a>

## 사례 연구: OpenTelemetry Demo의 카디널리티

아래 측정값은 로컬 3노드 클러스터에 배포한 이전 [OpenTelemetry Demo](/docs/demo/architecture/)에서 얻었다. 번들로 포함된 OpenTelemetry 계측은 비활성화하고 OBI로 계측했다. 이 수치는 해당 배포를 나타낸다. 현재 카디널리티를 추정할 때는 쿼리로 자신의 배포를 점검하고, 활성화한 메트릭 패밀리와 선택한 속성을 포함한다.

### 애플리케이션 수준 메트릭 측정

계측한 인스턴스 대부분이 클라이언트이면서 서비스이므로, 정확도를 높이기 위해 공식의 `#instances` 인자는 무시한다.

```text
#MetricNames * #HistogramSeries * #Operations * #Endpoints * #ReturnCodes
```

최종 카디널리티에 비선형으로 영향을 주는 속성의 효과를 최소화하기 위해, 메트릭 타입(HTTP, gRPC, Kafka)별로 카디널리티를 따로 계산한다.

**HTTP 메트릭:**

- 이 예시에 포함한 HTTP 히스토그램 메트릭 4개
- 메트릭당 비관적 경계로 명시적 히스토그램 버킷 15개, `+Inf`, sum, count
- 알려진 작업 75개. 실행 중인 OTel Demo에서 다음 PromQL 쿼리로 측정했다:
  `group by (http_request_method, http_route)({__name__=~"http_.*"})`
- 엔드포인트 26개. 실행 중인 OTel Demo에서 다음 PromQL 쿼리로 측정했다:
  `group by (server_address, server_port)({__name__=~"http_.*"})`
- 응답 상태 코드 6개: 실행 중인 OTel Demo에서 추출한 200, 301, 308, 403, 408,
  504

v0.14.0부터 `application` 기능은 HTTP 히스토그램 패밀리 6개를 내보낼 수 있다. 클라이언트와 서버의 duration, 요청 본문 크기, 응답 본문 크기다. 이전 스냅샷의 메트릭 4개 계수를 그대로 쓰지 말고, 배포 환경에서 실제로 방출하는 패밀리를 포함한다.

HTTP 메트릭의 계산상 총 최대 한도는 다음과 같다.

```text
4 x 18 x 75 x 26 x 6 = 842,400
```

알려진 모든 애플리케이션 메트릭 타입을 합쳐도 측정값이 훨씬 낮다. 이는 애플리케이션 수준 메트릭에서 이 공식이 얼마나 쓸모없는지 보여준다.

`count({__name__=~"http_.*|rpc_.*|sql_.*|redis_.*|messaging_.*"})` **→ 9,600**

### 네트워크 수준 메트릭 측정

기본 속성을 가진 바이트 카운터에서, 데모의 디플로이먼트 21개가 각각 21개 디플로이먼트 모두와 통신하고 모든 소유자 쌍에서 `request`와 `response`가 모두 발생하면 추정치는 다음과 같다.

시계열 2 × 21 × 21 = 882개

아키텍처 다이어그램의 연결 29개만 세고 각각 양방향을 적용하면 더 낮은 추정치가 나온다.

시계열 2 × 29 = 58개

기본 속성 `direction`은 `unknown` 값을 가질 수도 있어 시계열이 더 늘 수 있다. 네임스페이스나 타입이 다른 소유자는 따로 센다.

네트워크 메트릭은 OpenTelemetry Demo의 연결, 그 밖의 클러스터 내부 연결, 계측 트래픽을 측정한다. 현재 총계는 `count(obi_network_flow_bytes_total)`로 조회한다.

다음 쿼리로 네임스페이스 간 트래픽을 묶으면 어느 부분이 OpenTelemetry 데모에 속하는지 더 잘 파악할 수 있다.

```text
count(obi_network_flow_bytes_total) by (k8s_src_namespace, k8s_dst_namespace)
```

이전 스냅샷에는 다음 네임스페이스 쌍이 기록되었으며, 시계열은 총 312개였다.

| k8s_src_namespace | k8s_dst_namespace | 개수 |
| ----------------- | ----------------- | ----- |
| default           | default           | 156   |
| kube-system | default | 47 |
| default | kube-system | 47 |
|                   | default           | 14    |
| default           |                   | 14    |
| | kube-system | 13 |
| kube-system | | 13 |
| | gmp-system | 3 |
| gmp-system | | 3 |
| default | gmp-system | 1 |
| gmp-system | default | 1 |

OpenTelemetry 데모가 데모 컴포넌트 간 트래픽에 대해 생성한 네트워크 메트릭 수는 156개다. 이 경우 `default` 네임스페이스가 소스이자 대상이다. `kube-system`, `gmp-system`으로 향하거나 네임스페이스가 아예 없는 트래픽도 있는데, 이는 외부 연결, 텔레메트리, 쿠버네티스 관리에 속한다.

### 서비스 그래프 메트릭 측정

네트워크 메트릭은 서비스 그래프를 만드는 데 자주 쓰이지만, 실제 서비스 그래프 메트릭은 형태가 다르다.

- 네트워크 바이트 카운터 대신 카운터 메트릭 두 개와, 명시적 버킷 15개, `+Inf`,
  sum, count를 가지는 히스토그램 메트릭 두 개가 있다.
- 서비스 그래프 메트릭은 보통 쿠버네티스 내부 트래픽이나 애플리케이션 수준에서
  계측하지 않은 인스턴스의 트래픽을 무시한다.

측정값은 다음과 같다.

`count({__name__=~".*service_graph.*"})` **→ 2300**

### 스팬 메트릭 측정

애플리케이션 수준 메트릭 계산에서 보았듯이, 관련 파라미터가 많아 해석적으로 수치를 구하기는 어려웠다. PromQL로 측정하면 정확한 카디널리티를 얻을 수 있다.

이전 배포에서 `count({__name__=~".*spanmetrics.*"})` **→ 3900**이었다. `application_span_otel`의 경우에는 대신 `traces_span_metrics_.*`를 조회한다.
