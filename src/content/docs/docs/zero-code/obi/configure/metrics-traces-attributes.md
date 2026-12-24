---
title: OBI 메트릭 및 트레이스 속성 구성
description: 인스턴스 ID 데코레이션과 계측한 쿠버네티스 파드의 메타데이터를 포함해, 보고하는 속성을 제어하는 메트릭 및 트레이스 속성 컴포넌트를 구성한다.
sidebar:
  label: 메트릭 속성
---

:::note
이 페이지는 Config v1 필드 이름과 예시를 사용한다. Config v2는 [Config v2 레퍼런스](/docs/zero-code/obi/configure/config-v2/)를 참고한다. 기존 파일을 변환하려면 [마이그레이션 가이드](/docs/zero-code/obi/configure/migrate-to-config-v2/)를 사용한다.
:::

OBI가 메트릭과 트레이스에 속성을 붙이는 방식을 구성할 수 있다. 최상위 `attributes` YAML 섹션으로 속성 설정 방식을 활성화하고 구성한다.

[OBI가 내보내는 메트릭](/docs/zero-code/obi/metrics/) 문서에는 각 메트릭과 함께 보고할 수 있는 속성이 나열되어 있다. OBI는 카디널리티를 통제하기 위해 일부 속성은 기본으로 보고하고 다른 속성은 숨긴다.

`select` 하위 섹션으로 메트릭 속성, 선택적 트레이스 속성, 리소스 속성을 제어한다. 각 항목에는 `include`와 `exclude`라는 두 하위 속성이 있다.

- `include`는 보고할 속성 목록이다. 각 속성은 이름이거나 와일드카드일 수 있다.
  예를 들어 `k8s.dst.*`는 `k8s.dst`로 시작하는 모든 속성을 포함한다. `include`
  목록을 지정하지 않으면 OBI는 기본 속성 세트를 보고한다. 특정 메트릭의 기본
  속성에 대한 자세한 내용은 [OBI가 내보내는 메트릭](/docs/zero-code/obi/metrics/)을
  참고한다
- `exclude`는 `include` 목록이나 기본 속성 세트에서 제거할 속성 이름 또는
  와일드카드 목록이다

예:

```yaml
attributes:
  select:
    obi_network_flow_bytes:
      # OTEL_EBPF_network_flow_bytes 속성을 세 가지 속성으로만 제한
      include:
        - obi.ip
        - src.name
        - dst.port
    db_client_operation_duration:
      # db.query.text를 제외한 모든 가능한 속성 보고
      include: ['*']
      exclude: ['db.query.text']
    http_client_request_duration:
      # 기본 속성 세트를 보고하되 쿠버네티스 파드 정보는 제외
      exclude: ['k8s.pod.*']
    resource:
      # 이 카디널리티 높은 필드를 빼고 기본 리소스 세트를 유지
      exclude: ['k8s.pod.name', 'service.instance.id']
```

또한 메트릭 이름에 와일드카드를 사용해, 이름이 같은 메트릭 그룹의 속성을 추가하거나 제외할 수 있다. 예를 들면 다음과 같다.

```yaml
attributes:
  select:
    http_*:
      include: ['*']
      exclude: ['http_path', 'http_route']
    http_client_*:
      # http_* 제외를 재정의
      include: ['http_path']
    http_server_*:
      # http_* 제외를 재정의
      include: ['http_route']
```

앞의 예시에서 이름이 `http_`나 `http.`로 시작하는 모든 메트릭은 `http_path`와 `http_route`(또는 `http.path`/`http.route`)를 제외한 모든 가능한 속성을 포함한다. `http_client_*`와 `http_server_*` 섹션은 기본 구성을 재정의해, HTTP 클라이언트 메트릭에는 `http_path` 속성을, HTTP 서버 메트릭에는 `http_route`를 활성화한다.

메트릭 이름이 와일드카드를 사용한 여러 정의와 일치하면, 정확한 일치가 와일드카드 일치보다 우선한다.

<a id="resource-selection"></a>

## 리소스 선택

특수 키 `resource`를 사용해 OTLP 리소스와 프로메테우스 `target_info`, `traces_target_info` 메트릭의 리소스 속성을 필터링한다. `include`를 생략하면 OBI는 감지한 기본 리소스 속성을 유지하고 `exclude` 항목과 일치하는 것만 제거한다. 쿠버네티스 값과 `OTEL_RESOURCE_ATTRIBUTES` 값을 포함해 런타임에 발견되는 리소스 속성에도 같은 선택이 적용된다. 선택은 다른 조건상 내보낼 수 있는 속성만 필터링한다. 시작 시점에 알 수 없는 프로메테우스 속성에는 계속 `prometheus_export.extra_resource_attributes`를 사용한다.

<a id="trace-selection"></a>

## 트레이스 선택

내보내는 OpenTelemetry 트레이스에는 `attributes.select` 아래에서 (메트릭 이름이 아니라) `traces` 키를 사용한다. 이 키는 `db.query.text`, `graphql.document`, `url.query`, GenAI 페이로드 속성, `db.response.error` 같은 트레이스 데코레이션을 제어한다.

v0.14.0부터 `service.peer.name`, `http.request.body.size`, `http.response.body.size`, `obi.http.response.observed`도 옵트인 스팬 속성이다. 트레이스 프로세서에 필요한 것만 추가한다. 예를 들어 `service.peer.name`을 사용하는 서비스 그래프 프로세서라면 이를 명시적으로 선택할 수 있다.

```yaml
attributes:
  select:
    traces:
      include:
        - db.query.text
        - db.response.error
        - service.peer.name
```

`url.query`는 HTTP 요청에 쿼리 문자열이 있으면 기본으로 활성화된다. 생략하려면 `attributes.select.traces.exclude`에 `url.query`를 추가한다. OBI는 클라이언트 스팬의 `url.full`에도 쿼리 문자열을 유지하며, 알려진 민감 키의 값은 자동으로 `REDACTED`로 바꾼다.

대소문자를 구분하는 내장 삭제(redaction) 목록을 확장하거나 좁히려면 `attributes.sensitive_query_params`를 사용한다.

```yaml
attributes:
  sensitive_query_params:
    add: [tenant_secret]
    remove: [session]
```

동등한 환경 변수는 `OTEL_EBPF_SENSITIVE_QUERY_PARAMS_ADD`와 `OTEL_EBPF_SENSITIVE_QUERY_PARAMS_REMOVE`이며, 값은 쉼표로 구분한다. 내장 목록은 흔한 자격 증명, 인증 토큰, 비밀번호, 결제 식별자, 서명된 AWS 및 Google Cloud URL 파라미터를 다룬다.

MCP 도구 호출의 인자와 결과는 선택적 트레이스 속성 `gen_ai.tool.call.arguments`와 `gen_ai.tool.call.result`로 제공된다. 이 값에는 민감한 페이로드가 담길 수 있으므로 `attributes.select.traces.include`에 정확한 항목을 지정해야 한다. `gen_ai.*` 같은 와일드카드 항목으로는 활성화되지 않는다.

OBI가 피어 이름을 해석할 수 없으면 빈 값을 방출하지 않고 `service.peer.name`을 생략한다. 값을 알 수 없는 파싱된 스팬 속성도 마찬가지로 생략한다. 이는 리소스 속성이나 메트릭 레이블을 바꾸지 않는다.

<a id="db-response-error"></a>

### `db.response.error`

`db.response.error`는 OpenTelemetry 시맨틱 컨벤션에 속하지 않는다. OBI는 이 문자열을 `attributes.select.traces` 아래의 구성 플래그로만 사용한다.

| 조건 | 동작 |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 포함하지 않음(기본값) | 실패한 데이터베이스 관련 스팬(SQL, Redis, MongoDB, Couchbase, Memcached, HTTP 기반 SQL++)에서 `span.status.message`를 비워 둔다. 이는 다른 선택적 속성(예: `db.query.text`)의 동작과 일관된다. 선택하지 않으면 생략된다. |
| 포함함 | 같은 스팬에서 `span.status.message`를 프로토콜 응답에서 파싱한 실제 오류 설명으로 설정한다. |

`db.response.error`는 OTLP 트레이스에 스팬 속성으로 붙지 않는다. 내보내는 동안 OBI는 게이트를 통과한 값을 데이터베이스 스팬의 `span.status.message`를 만드는 데만 사용하고, 내보내는 스팬에서는 해당 속성을 제거한다. 이 옵션을 활성화하면 상태 설명이 바뀌며, 스팬에 별도의 `db.response.error` 필드가 생기는 것은 아니다.

오류 문자열에는 민감하거나 카디널리티가 높은 세부 정보(스키마 이름, 쿼리 조각, 데이터 값)가 담길 수 있으므로 옵트인 방식을 둔다.

옵트인 속성 `url.template`은 v0.15.2의 HTTP 클라이언트 스팬에서 사용할 수 있다. 사용할 수 있는 경우 라우트에서 파생한 URL 템플릿이 담긴다. 내보내려면 선택한 트레이스 속성에 포함한다. GraphQL, MCP, JSON-RPC 서버 스팬은 HTTP 전용 속성을 생략한다. 수집한 HTTP 헤더는 일반 HTTP 스팬과 GraphQL 스팬에만 적용된다.

## 분산 트레이스와 컨텍스트 전파

YAML 섹션: `ebpf`

YAML 구성의 `ebpf` 섹션이나 환경 변수로 이 컴포넌트를 구성할 수 있다.

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | -------- |
| `context_propagation`<br>`OTEL_EBPF_BPF_CONTEXT_PROPAGATION` | 트레이스 컨텍스트 전파 방식을 제어한다. 허용 값: `all`, `headers`, `tcp`, `headers,tcp`, `disabled`. 자세한 내용은 [컨텍스트 전파 절](#context-propagation)을 참고한다. | string | disabled |
| `track_request_headers`<br>`OTEL_EBPF_BPF_TRACK_REQUEST_HEADERS` | 트레이스 스팬을 위해 들어오는 `Traceparent` 헤더를 추적한다. 자세한 내용은 [요청 헤더 추적 절](#track-request-headers)을 참고한다. | boolean | false |
| `populate_trace_context`<br>`OTEL_EBPF_BPF_POPULATE_TRACE_CONTEXT` | 외부 트레이스-프로파일 연관 분석과 Go 채널 핸드오프 폴백에 쓰는 pinned `traces_ctx_v1` 맵을 채운다. OBI의 로그 enricher와 Node.js 수동 스팬 브리지는 이를 자동으로 활성화한다. | boolean | false |

### pinned 트레이스 컨텍스트 맵

v0.14.0부터 OBI는 기본적으로 `traces_ctx_v1`을 채우지 않는다. 외부 프로파일러가 이 맵을 읽어 프로파일과 트레이스를 연관 짓는다면 활성화한다.

```yaml
ebpf:
  populate_trace_context: true
```

이렇게 하면 Go 채널 스팬 링크의 맵 기반 폴백도 복원된다. OBI의 로그 enricher나 Node.js 수동 스팬 브리지를 사용할 때는 자동으로 활성화되므로 맵을 따로 활성화할 필요가 없다.

<a id="context-propagation"></a>

### 컨텍스트 전파

OBI는 아웃바운드 HTTP 요청에 `Traceparent` 헤더 값을 주입하므로, 들어온 컨텍스트를 다운스트림 서비스로 전파할 수 있다. 이 컨텍스트 전파는 모든 프로그래밍 언어에서 동작한다.

TLS로 암호화한 HTTP 요청(HTTPS)의 경우 OBI는 `Traceparent` 헤더 값을 TCP/IP 패킷 수준에서 인코딩한다. 통신 양쪽에 모두 OBI가 있어야 한다.

TCP/IP 패킷 수준 인코딩은 Linux Traffic Control(TC)을 사용한다. TC를 함께 사용하는 eBPF 프로그램은 OBI와 올바르게 체이닝되어야 한다. 프로그램 체이닝에 대한 자세한 내용은 [Cilium 호환성 문서](/docs/zero-code/obi/cilium-compatibility/)를 참고한다.

`context_propagation="headers"`를 설정하면 TCP 수준 전파와 Linux Traffic Control 프로그램을 비활성화할 수 있다. 이 모드는 모든 OpenTelemetry 분산 트레이싱 라이브러리와 완전히 호환된다.

컨텍스트 전파 값:

- `all`: HTTP 헤더와 TCP 컨텍스트 전파를 모두 활성화한다
- `headers`: HTTP 헤더를 통한 컨텍스트 전파만 활성화한다
- `tcp`: TCP 패킷 경로를 통한 컨텍스트 전파만 활성화한다
- `headers,tcp`: 두 방식을 명시적으로 활성화한다
- `disabled`: 트레이스 컨텍스트 전파를 비활성화한다

이전의 `http` 별칭은 제거되었다. 사용 중단(deprecated)된 `ip` 값은 효과가 없다. TCP 옵션 전파에는 `tcp`를 사용한다.

컨테이너 환경(쿠버네티스와 도커)에서 이 옵션을 사용하려면 다음을 해야 한다.

- 호스트 네트워크 액세스 `hostNetwork: true`를 설정해 OBI를 `DaemonSet`으로
  배포한다
- 호스트의 `/sys/fs/cgroup` 경로를 로컬 `/sys/fs/cgroup` 경로로 볼륨 마운트한다
- OBI 컨테이너에 `CAP_NET_ADMIN` 권한(capability)을 부여한다

네트워크 수준 전파는 스트림별 `traceparent` HPACK 헤더를 주입하고 파싱해 gRPC를 포함한 평문 HTTP/2를 지원한다. HTTP/2는 하나의 연결에 여러 트레이스 컨텍스트를 다중화하므로 TCP 옵션 전파를 사용하지 않는다. 일반적인 암호화 HTTP/2는 네트워크 계층에서 주입할 수 없다. Go 라이브러리 수준 계측은 암호화 전에 주입할 수 있다.

쿠버네티스에서 분산 트레이스를 구성하는 예시는 [OBI를 사용한 분산 트레이스](/docs/zero-code/obi/distributed-traces/) 가이드를 참고한다.

<a id="track-request-headers"></a>

### 요청 헤더 추적

이 옵션을 사용하면 OBI가 들어오는 `Traceparent` 헤더 값을 처리한다. 활성화하면, `Traceparent` 헤더 값이 있는 인바운드 서버 요청을 OBI가 확인했을 때 제공된 'trace ID'를 사용해 자체 트레이스 스팬을 만든다.

이 옵션은 Go 애플리케이션에는 영향을 주지 않는다. Go 애플리케이션에서는 `Traceparent` 필드를 항상 처리한다.

이 옵션을 활성화하면 요청량이 많은 시나리오에서 성능 오버헤드가 늘 수 있다. 이 옵션은 OBI 트레이스를 생성할 때만 유용하며 메트릭에는 영향을 주지 않는다.

### 기타 속성

| YAML 옵션<br>환경 변수 | 설명 | 타입 | 기본값 |
| ---------------------------------------------------------- | ------------------------------------------------------------- | ------- | ------- |
| `heuristic_sql_detect`<br>`OTEL_EBPF_HEURISTIC_SQL_DETECT` | 휴리스틱 SQL 클라이언트 감지를 활성화한다. 자세한 내용은 아래를 참고한다. | boolean | (false) |

`heuristic sql detect` 옵션을 사용하면 프로토콜을 직접 지원하지 않더라도 OBI가 쿼리 문을 검사해 SQL 클라이언트 요청을 감지한다. 기본적으로 OBI는 바이너리 프로토콜 형식으로 SQL 클라이언트 요청을 감지한다. OBI가 직접 지원하지 않는 데이터베이스 기술을 사용한다면 이 옵션을 활성화해 데이터베이스 클라이언트 텔레메트리를 얻을 수 있다. 이 옵션은 오탐을 만들 수 있어 기본으로 활성화하지 않는다. 예를 들어 애플리케이션이 로깅 목적으로 TCP 연결을 통해 SQL 텍스트를 보내는 경우가 그렇다. 현재 OBI는 PostgreSQL, MySQL, MSSQL 바이너리 프로토콜을 네이티브로 지원한다.

<a id="http-header-enrichment-for-spans"></a>

### 스팬의 HTTP 헤더와 본문 보강

OBI는 `ebpf.payload_extraction.http.enrichment` 구성 섹션을 통해 선택한 HTTP 헤더와 선택한 HTTP 본문 필드를 스팬에 붙일 수 있다. 애플리케이션을 수동으로 계측하지 않고 비즈니스 헤더나 라우팅 헤더를 트레이스에 담으려 할 때 유용하다.

보강 엔진은 규칙 기반이다.

- HTTP 헤더와 본문 보강을 활성화하려면 `enabled: true`를 설정한다.
- 일치하지 않는 헤더나 본문 내용을 포함할지 제외할지는 YAML의
  `policy.default_action.headers`와 `policy.default_action.body`로 정의한다. 둘
  다 기본값은 `exclude`다.
- 민감한 헤더 값이나 JSON 본문 필드를 스팬에 붙이기 전에 삭제(redact)하려면
  `obfuscate` 규칙을 사용한다.
- 규칙은 순서대로 평가한다.

예를 들면 다음과 같다.

```yaml
ebpf:
  buffer_sizes:
    http: 8192
  payload_extraction:
    http:
      enrichment:
        enabled: true
        policy:
          default_action:
            headers: exclude
            body: exclude
          obfuscation_string: '***'
        rules:
          - action: obfuscate
            type: headers
            scope: all
            match:
              patterns:
                - Authorization
              case_sensitive: false
          - action: include
            type: headers
            scope: all
            match:
              patterns:
                - Content-Type
                - X-Custom-*
                - X-Dice-Roll
              case_sensitive: false
          - action: include
            type: body
            scope: request
            match:
              methods: [POST]
              url_path_patterns:
                - /v1/chat/completions
          - action: obfuscate
            type: body
            scope: request
            match:
              methods: [POST]
              url_path_patterns:
                - /v1/chat/completions
              obfuscation_json_paths:
                - $.messages[*].content
```

다음 환경 변수는 전역 보강 동작을 제어한다.

- `OTEL_EBPF_HTTP_ENRICHMENT_ENABLED`
- `OTEL_EBPF_HTTP_ENRICHMENT_OBFUSCATION_STRING`

`policy.default_action.headers`와 `policy.default_action.body` 설정은 YAML에서만 구성한다. 이 기본값에 대한 환경 변수는 없다.

규칙 자체는 YAML에서 구성한다. 헤더 규칙은 `match.patterns`와 선택적 `case_sensitive`를 사용한다. 본문 규칙은 `match.url_path_patterns`, `match.methods`, `match.obfuscation_json_paths`를 사용한다.

본문 추출에는 HTTP 페이로드 수집이 필요하다. 보강하려는 요청 또는 응답 바이트를 OBI가 수집할 수 있도록 `ebpf.buffer_sizes.http`를 늘린다. 한도는 요청과 응답에 각각 적용된다.

## 인스턴스 ID 데코레이션

YAML 섹션: `attributes.instance_id`

OBI는 계측한 각 애플리케이션을 식별하는 고유한 인스턴스 ID 문자열을 메트릭과 트레이스에 붙인다. 기본적으로 OBI는 OBI를 실행하는 호스트 이름(컨테이너나 파드 이름일 수 있다) 뒤에 계측한 프로세스의 PID를 붙여 사용한다. 최상위 `attributes` 섹션 아래의 `instance_id` YAML 하위 섹션에서 인스턴스 ID의 구성 방식을 재정의할 수 있다.

예를 들면 다음과 같다.

```yaml
attributes:
  instance_id:
    dns: false
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| `dns`<br>`OTEL_EBPF_HOSTNAME_DNS_RESOLUTION` | `true`면 OBI는 네트워크 DNS로 로컬 호스트 이름을 해석하려 시도한다. `false`면 로컬 이름을 사용한다. 자세한 내용은 [dns 절](#dns)을 참고한다. | boolean | true |
| `override_hostname`<br>`OTEL_EBPF_HOSTNAME` | 설정하면 OBI는 지정한 문자열을 인스턴스 ID의 호스트 부분으로 사용한다. DNS 해석을 재정의한다. 자세한 내용은 [호스트 이름 재정의 절](#override-hostname)을 참고한다. | string | (미설정) |

<a id="dns"></a>

### DNS

`true`면 OBI는 네트워크 DNS로 로컬 호스트 이름을 해석하려 시도한다. `false`면 로컬 호스트 이름을 사용한다.

<a id="override-hostname"></a>

### 호스트 이름 재정의

설정하면 OBI는 호스트 이름을 해석하는 대신 지정한 문자열을 인스턴스 ID의 호스트 부분으로 사용한다. 이 옵션은 `dns`보다 우선한다.

<a id="kubernetes-decorator"></a>

## 쿠버네티스 데코레이터

YAML 섹션: `attributes.kubernetes`

YAML 구성의 `attributes.kubernetes` 섹션이나 환경 변수로 이 컴포넌트를 구성할 수 있다.

이 기능을 활성화하려면 OBI 파드에 추가 권한을 부여해야 한다. ["쿠버네티스에서 OBI 실행"의 "쿠버네티스 메타데이터 데코레이션 구성 절"](/docs/zero-code/obi/setup/kubernetes/) 페이지를 참고한다.

이 옵션을 `true`로 설정하면 OBI는 메트릭과 트레이스에 쿠버네티스 메타데이터를 붙인다. `false`로 설정하면 쿠버네티스 메타데이터 데코레이터를 비활성화한다. `autodetect`로 설정하면 OBI는 쿠버네티스 안에서 실행 중인지 감지해, 그렇다면 메타데이터 데코레이션을 활성화한다.

예를 들면 다음과 같다.

```yaml
attributes:
  kubernetes:
    enable: true
```

| YAML<br>환경 변수 | 설명 | 타입 | 기본값 |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | -------------- |
| `enable`<br>`OTEL_EBPF_KUBE_METADATA_ENABLE` | 쿠버네티스 메타데이터 데코레이션을 활성화하거나 비활성화한다. 쿠버네티스에서 실행 중일 때 활성화하려면 `autodetect`로 설정한다. 자세한 내용은 [쿠버네티스 활성화 절](#enable-kubernetes)을 참고한다. | boolean/string | `autodetect` |
| `cluster_name`<br>`OTEL_EBPF_KUBE_CLUSTER_NAME` | 감지한 쿠버네티스 클러스터 이름을 재정의한다. | string | (비어 있음) |
| `kubeconfig_path`<br>`KUBECONFIG` | 쿠버네티스 구성 파일 경로다. 자세한 내용은 [쿠버네티스 구성 경로 절](#kubernetes-configuration-path)을 참고한다. | string | ~/.kube/config |
| `disable_informers`<br>`OTEL_EBPF_KUBE_DISABLE_INFORMERS` | 비활성화할 informer 목록이다(`node`, `service`). 자세한 내용은 [informer 비활성화 절](#disable-informers)을 참고한다. | string | (비어 있음) |
| `meta_restrict_local_node`<br>`OTEL_EBPF_KUBE_META_RESTRICT_LOCAL_NODE` | 메타데이터를 로컬 노드로만 제한한다. 자세한 내용은 [메타데이터 로컬 노드 제한 절](#meta-restrict-local-node)을 참고한다. | boolean | false |
| `informers_sync_timeout`<br>`OTEL_EBPF_KUBE_INFORMERS_SYNC_TIMEOUT` | 시작하기 전에 쿠버네티스 메타데이터를 기다리는 최대 시간이다. 자세한 내용은 [informer 동기화 타임아웃 절](#informers-sync-timeout)을 참고한다. | Duration | 30s |
| `reconnect_initial_interval`<br>`OTEL_EBPF_KUBE_RECONNECT_INITIAL_INTERVAL` | 연결이 끊긴 뒤 쿠버네티스 API에 다시 연결하기 전의 초기 지연이다. 자세한 내용은 [재연결 초기 간격 절](#reconnect-initial-interval)을 참고한다. | Duration | 5s |
| `informers_resync_period`<br>`OTEL_EBPF_KUBE_INFORMERS_RESYNC_PERIOD` | 모든 쿠버네티스 메타데이터를 주기적으로 다시 동기화한다. 자세한 내용은 [informer 재동기화 주기 절](#informers-resynchronization-period)을 참고한다. | Duration | 30m |
| `meta_cache_address`<br>`OTEL_EBPF_KUBE_META_CACHE_ADDRESS` | 쿠버네티스 메타데이터를 가져올 외부 `k8s-cache` 서비스의 주소다. 자세한 내용은 [메타 캐시 주소 절](#meta-cache-address)을 참고한다. | string | (비어 있음) |
| `service_name_template`<br>`OTEL_EBPF_SERVICE_NAME_TEMPLATE` | 서비스 이름용 Go 템플릿이다. 자세한 내용은 [서비스 이름 템플릿 절](#service-name-template)을 참고한다. | string | (비어 있음) |

<a id="enable-kubernetes"></a>

### 쿠버네티스 활성화

OBI를 쿠버네티스 환경에서 실행한다면, 표준 OpenTelemetry 레이블을 트레이스와 메트릭에 붙이도록 구성할 수 있다.

- `k8s.namespace.name`
- `k8s.deployment.name`
- `k8s.statefulset.name`
- `k8s.replicaset.name`
- `k8s.daemonset.name`
- `k8s.node.name`
- `k8s.pod.name`
- `k8s.container.name`
- `k8s.pod.uid`
- `k8s.pod.start_time`
- `k8s.cluster.name`
- `k8s.owner.name`

`cluster_name`이 비어 있으면 OBI는 쿠버네티스 노드 레이블, OpenShift Infrastructure 사용자 정의 리소스, Amazon EC2, Google Cloud, Microsoft Azure의 클라우드 프로바이더 메타데이터를 차례로 시도한다. 어느 소스에서도 이름을 제공하지 않으면 속성은 비어 있다.

<a id="kubernetes-configuration-path"></a>

### 쿠버네티스 구성 경로

표준 쿠버네티스 구성 환경 변수다. 쿠버네티스 클러스터와 통신하기 위한 쿠버네티스 구성을 어디에서 찾을지 OBI에 알려 주는 데 사용한다. 보통은 이 값을 바꿀 필요가 없다.

<a id="disable-informers"></a>

### informer 비활성화

허용 값은 `node`와 `service`를 담을 수 있는 목록이다.

이 옵션으로 일부 쿠버네티스 informer를 선택적으로 비활성화할 수 있다. informer는 쿠버네티스 API를 지속적으로 수신 대기해, 네트워크 메트릭이나 애플리케이션 메트릭과 트레이스에 붙일 메타데이터를 가져온다.

매우 큰 클러스터에 OBI를 데몬셋으로 배포하면, 모든 OBI 인스턴스가 informer를 여러 개 만들어 쿠버네티스 API에 과부하를 줄 수 있다.

일부 informer를 비활성화하면 보고되는 메타데이터가 불완전해지지만 쿠버네티스 API의 부하는 줄어든다.

파드 informer는 비활성화할 수 없다. 그렇게 하려면 쿠버네티스 메타데이터 데코레이션 전체를 비활성화한다.

<a id="meta-restrict-local-node"></a>

### 메타데이터 로컬 노드 제한

true면 OBI는 OBI 인스턴스가 실행되는 노드의 파드 메타데이터와 노드 메타데이터만 저장한다.

이 옵션은 메타데이터 저장에 쓰는 메모리를 줄이지만, 네트워크 바이트나 서비스 그래프 메트릭 같은 일부 메트릭에는 다른 노드에 있는 대상 파드의 메타데이터가 포함되지 않는다.

<a id="informers-sync-timeout"></a>

### informer 동기화 타임아웃

OBI가 메트릭과 트레이스에 데코레이션을 시작하기 전에 모든 쿠버네티스 메타데이터를 가져오려고 기다리는 최대 시간이다. 이 타임아웃에 도달하면 OBI는 정상적으로 시작하지만, 모든 쿠버네티스 메타데이터가 백그라운드에서 갱신될 때까지 메타데이터 속성이 불완전할 수 있다.

<a id="reconnect-initial-interval"></a>

### 재연결 초기 간격

OBI와 쿠버네티스 API의 연결이 끊겼을 때, 연결을 재시도하기 전의 초기 지연을 이 값으로 제어한다.

불안정하거나 과부하된 API 서버의 재연결 압력을 줄이려면 이 값을 늘린다. 일시적인 API 장애 뒤에 더 빨리 복구해야 하면 줄인다.

<a id="informers-resynchronization-period"></a>

### informer 재동기화 주기

OBI는 리소스 메타데이터의 모든 업데이트를 즉시 받는다. 또한 이 속성으로 지정한 빈도로 모든 쿠버네티스 메타데이터를 주기적으로 다시 동기화한다. 값이 클수록 쿠버네티스 API 서비스의 부하가 줄어든다.

<a id="meta-cache-address"></a>

### 메타 캐시 주소

설정하면 OBI는 쿠버네티스 API 서버에 대해 자체 informer를 실행하는 대신 외부 `k8s-cache` 서비스에서 gRPC로 쿠버네티스 메타데이터를 가져온다. 큰 클러스터와 데몬셋 배포에서는 쿠버네티스 API 과부하를 피하기 위해 이 방식을 권장한다.

`k8s-cache` 서비스 설정 방법은 [쿠버네티스 설정 가이드](/docs/zero-code/obi/setup/kubernetes/#centralizing-kubernetes-metadata-with-k8s-cache)나 [Helm 차트 가이드](/docs/zero-code/obi/setup/kubernetes-helm/#centralizing-kubernetes-metadata-with-k8s-cache)를 참고한다.

<a id="service-name-template"></a>

### 서비스 이름 템플릿

Go 템플릿으로 서비스 이름을 템플릿화할 수 있다. 이를 통해 조건부 서비스 이름이나 확장한 서비스 이름을 만들 수 있다.

템플릿에서 다음 컨텍스트를 사용할 수 있다.

```text
Meta: (*informer.ObjectMeta)
  Name: (string)
  Namespace: (string)
  Labels:
    label1: lv1
    label2: lv2
  Annotations:
    Anno1: av1
    Anno2: av2
  Pod: (*PodInfo)
  ...

ContainerName: (string)
```

전체 객체와 구조는 `kubecache informer.pb.go` 소스 파일에서 확인할 수 있다.

서비스 이름 템플릿 예시:

```go
{{- .Meta.Namespace }}/{{ index .Meta.Labels "app.kubernetes.io/name" }}/{{ index .Meta.Labels "app.kubernetes.io/component" -}}{{ if .ContainerName }}/{{ .ContainerName -}}{{ end -}}
```

또는

```go
{{- .Meta.Namespace }}/{{ index .Meta.Labels "app.kubernetes.io/name" }}/{{ index .Meta.Labels "app.kubernetes.io/component" -}}
```

이 예시에서는 첫 번째 줄만 사용하며, 서비스 이름에 공백이 들어가지 않도록 잘라낸다.

## 추가 그룹 속성

OBI에서는 `extra_group_attributes` 구성을 사용해 메트릭을 사용자 정의 속성으로 보강할 수 있다. 이를 통해 표준 세트 외의 메타데이터를 메트릭에 유연하게 추가할 수 있다.

이 기능을 사용하려면 그룹 이름과 그 그룹에 포함할 속성 목록을 지정한다.

현재는 `k8s_app_meta` 그룹만 지원한다. 이 그룹에는 파드 이름, 네임스페이스, 컨테이너 이름, 파드 UID 등 쿠버네티스 전용 메타데이터가 들어 있다.

구성 예시:

```yaml
attributes:
  kubernetes:
    enable: true
  extra_group_attributes:
    k8s_app_meta: ['k8s.app.version']
```

이 예시에서는 다음과 같이 동작한다.

- `extra_group_attributes > k8s_app_meta` 블록에 `k8s.app.version`을 추가하면
  메트릭에 `k8s.app.version` 레이블이 나타난다.
- 쿠버네티스 매니페스트에 접두사 `resource.opentelemetry.io/`와 접미사
  `k8s.app.version`을 가진 어노테이션을 정의할 수도 있으며, 이 어노테이션은
  메트릭에 자동으로 포함된다.

다음 표는 기본 그룹 속성을 설명한다.

| 그룹 | 레이블 |
| -------------- | ---------------------- |
| `k8s_app_meta` | `k8s.namespace.name`   |
| `k8s_app_meta` | `k8s.pod.name`         |
| `k8s_app_meta` | `k8s.container.name`   |
| `k8s_app_meta` | `k8s.deployment.name`  |
| `k8s_app_meta` | `k8s.replicaset.name`  |
| `k8s_app_meta` | `k8s.daemonset.name`   |
| `k8s_app_meta` | `k8s.statefulset.name` |
| `k8s_app_meta` | `k8s.node.name`        |
| `k8s_app_meta` | `k8s.pod.uid`          |
| `k8s_app_meta` | `k8s.pod.start_time`   |
| `k8s_app_meta` | `k8s.cluster.name`     |
| `k8s_app_meta` | `k8s.owner.name`       |

다음 표는 메트릭과 연결된 그룹을 설명한다.

| 그룹 | OTel 메트릭 | Prom 메트릭 |
| -------------- | ------------------------------------- | --------------------------------------------- |
| `k8s_app_meta` | `process.cpu.utilization`             | `process_cpu_utilization_ratio`               |
| `k8s_app_meta` | `process.cpu.time`                    | `process_cpu_time_seconds_total`              |
| `k8s_app_meta` | `process.memory.usage`                | `process_memory_usage_bytes`                  |
| `k8s_app_meta` | `process.memory.virtual`              | `process_memory_virtual_bytes`                |
| `k8s_app_meta` | `process.disk.io`                     | `process_disk_io_bytes_total`                 |
| `k8s_app_meta` | `messaging.client.operation.duration` | `messaging_client_operation_duration_seconds` |
| `k8s_app_meta` | `messaging.process.duration`          | `messaging_process_duration_seconds`          |
| `k8s_app_meta` | `http.server.request.duration`        | `http_server_request_duration_seconds`        |
| `k8s_app_meta` | `http.server.request.body.size`       | `http_server_request_body_size_bytes`         |
| `k8s_app_meta` | `http.server.response.body.size`      | `http_server_response_body_size_bytes`        |
| `k8s_app_meta` | `http.client.request.duration`        | `http_client_request_duration_seconds`        |
| `k8s_app_meta` | `http.client.request.body.size`       | `http_client_request_body_size_bytes`         |
| `k8s_app_meta` | `http.client.response.body.size`      | `http_client_response_body_size_bytes`        |
| `k8s_app_meta` | `rpc.client.call.duration`            | `rpc_client_call_duration_seconds`            |
| `k8s_app_meta` | `rpc.server.call.duration`            | `rpc_server_call_duration_seconds`            |
| `k8s_app_meta` | `db.client.operation.duration`        | `db_client_operation_duration_seconds`        |
| `k8s_app_meta` | `gpu.cuda.kernel.launch.calls`        | `gpu_cuda_kernel_launch_calls_total`          |
| `k8s_app_meta` | `gpu.cuda.kernel.grid.size`           | `gpu_cuda_kernel_grid_size`                   |
| `k8s_app_meta` | `gpu.cuda.kernel.block.size`          | `gpu_cuda_kernel_block_size`                  |
| `k8s_app_meta` | `gpu.cuda.memory.allocations`         | `gpu_cuda_memory_allocations_bytes_total`     |
