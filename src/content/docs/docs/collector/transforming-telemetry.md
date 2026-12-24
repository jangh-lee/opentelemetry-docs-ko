---
title: 텔레메트리 변환
---

OpenTelemetry 컬렉터는 데이터를 벤더나 다른 시스템으로 보내기 전에 변환하기에 편리한 곳이다. 팀은 컬렉터로 데이터를 정리하고, 거버넌스 규칙을 충족하고, 비용을 줄이고, 민감한 정보를 제거한다.

[Collector Contrib 리포지터리](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor)에서 제공하는 프로세서는 메트릭, 스팬, 로그 데이터에 수십 가지 변환을 지원한다. 대부분의 변환에서는 transform 프로세서로 텔레메트리를 수정하고 filter 프로세서로 버린다. 둘 다 [OpenTelemetry Transformation Language](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl)(OTTL)를 사용한다. 다음 절에서 시작에 도움이 되는 기본 예를 제공한다.

프로세서 구성은 컬렉터 성능에 영향을 준다. transform과 filter 프로세서의 CPU 및 메모리 사용량은 구문이나 조건의 수와 복잡도, 그리고 텔레메트리 양에 따라 늘어난다.

## transform 프로세서와 OTTL

**프로세서**:
[transform 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

transform 프로세서는 트레이스, 메트릭, 로그가 파이프라인을 지나갈 때 변경한다. 시그널마다 OTTL 구문 목록을 지정한다. 각 구문은 함수를 실행하며 조건이 일치할 때만 실행하게 할 수도 있으므로, 프로세서 하나로 대상을 좁힌 여러 변경을 할 수 있다. transform 프로세서로 다음을 할 수 있다.

- 속성을 추가, 갱신, 이름 변경, 삭제하고, 스팬의 이름이나 상태, 로그 레코드의
  본문 같은 다른 필드를 변경한다.
- 문자열에서 JSON, 키-값 쌍, XML, CSV, 그리고 CEF, LEEF, Common Log Format 같은
  로그 형식을 파싱해 속성으로 만든다.
- 민감한 값을 해싱하거나 패턴에 일치하는 부분을 치환해 마스킹한다.
- 메트릭을 변환하고 형태를 바꾼다. 예를 들어 sum을 gauge로 바꾸거나,
  히스토그램에서 count나 sum을 추출하거나, 값을 스케일하거나, 데이터 포인트를
  집계한다.
- 대소문자를 바꾸거나, 긴 값을 자르거나, 시맨틱 컨벤션을 따르는 스팬 이름을
  설정해 데이터를 정규화한다.

`error_mode` 설정은 구문이 실패했을 때의 동작을 제어한다. 기본값 `ignore`는 오류를 로그에 남기고 계속 진행하므로, 잘못된 구문 하나 때문에 데이터가 버려지지 않는다.

이 구성은 로그 레코드에 본문이 없을 때 로그 속성 하나를 로그 레코드 본문에 복사한다.

```yaml
processors:
  transform:
    error_mode: ignore
    log_statements:
      - set(log.body, log.attributes["message"]) where log.body == nil
```

<a id="basic-filtering"></a>

## 기본 필터링

**프로세서**:
[filter 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)

filter 프로세서는 OTTL 조건 중 하나와 일치하는 텔레메트리를 모두 버린다.

예를 들어 app1, app2, app3 서비스의 스팬 데이터 _만_ 허용하고 다른 모든 서비스의 데이터를 버리려면 다음과 같이 한다.

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - |
        resource.attributes["service.name"] != "app1" and
        resource.attributes["service.name"] != "app2" and
        resource.attributes["service.name"] != "app3"
```

`service1`이라는 서비스의 스팬만 버리고 나머지 스팬은 모두 유지하려면 다음과 같이 한다.

```yaml
processors:
  filter/ottl:
    error_mode: ignore
    trace_conditions:
      - resource.attributes["service.name"] == "service1"
```

[filter 프로세서 문서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor)에는 로그와 메트릭 필터링을 포함한 예가 더 있다.

## 속성 추가와 삭제

**프로세서**:
[transform 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

속성을 추가하거나 갱신하려면 `set` 함수를, 제거하려면 `delete_key`를 사용한다. 예를 들어 이 구성은 모든 스팬에 `account_id` 속성을 추가하고 민감한 헤더 속성을 삭제한다.

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.attributes["account_id"], 2245)
      - delete_key(span.attributes, "http.request.header.authorization")
```

`set`은 기존 값을 덮어쓴다. 속성이 없을 때만 추가하려면 `where span.attributes["account_id"] == nil` 같은 조건을 추가한다.

같은 함수는 [리소스 속성](/docs/specs/semconv/resource/)에도 적용된다. 리소스 속성은 서비스, 호스트, 클러스터처럼 텔레메트리를 생성한 개체를 설명한다. 예를 들어 다음은 쿠버네티스 클러스터 이름이 아직 설정되지 않았을 때 다른 리소스 속성으로부터 설정한다.

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(resource.attributes["k8s.cluster.name"], resource.attributes["k8s-cluster"]) where resource.attributes["k8s.cluster.name"] == nil and resource.attributes["k8s-cluster"] != nil
```

메트릭과 로그에도 같은 변경을 적용하려면 `metric_statements`와 `log_statements`에도 구문을 추가한다.

## 메트릭이나 메트릭 속성 이름 변경

**프로세서**:
[transform 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

메트릭 이름을 바꾸려면 `metric.name`을 설정한다.

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(metric.name, "system.cpu.usage_time") where metric.name == "system.cpu.usage"
```

속성 이름을 바꾸려면 값을 새 키에 복사하고 이전 키를 삭제한다. 이 예는 모든 메트릭의 데이터 포인트에서 `cluster_name`을 `cluster-name`으로 바꾼다.

```yaml
processors:
  transform:
    error_mode: ignore
    metric_statements:
      - set(datapoint.attributes["cluster-name"], datapoint.attributes["cluster_name"]) where datapoint.attributes["cluster_name"] != nil
      - delete_key(datapoint.attributes, "cluster_name")
```

정규 표현식으로 여러 메트릭이나 속성의 이름을 한 번에 바꾸려면 `metric.name`에 `replace_pattern`을 사용하거나, `datapoint.attributes`에 `"key"` 모드로 `replace_all_patterns`를 사용한다.

## 스팬 상태 설정

**프로세서**:
[transform 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)

transform 프로세서로 스팬 상태를 설정할 수 있다. 다음 예는 `http.response.status_code` 속성이 400이면 스팬 상태를 `Ok`로 설정한다.

```yaml
processors:
  transform:
    error_mode: ignore
    trace_statements:
      - set(span.status.code, STATUS_CODE_OK) where span.attributes["http.response.status_code"] == 400
```

`set(span.name, ...)`이나 [`set_semconv_span_name`](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#set_semconv_span_name)으로 속성에서 스팬 이름을 설정하거나, [`ExtractPatterns`](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md#extractpatterns)와 `merge_maps`로 스팬 이름에서 속성을 추출할 수도 있다. 더 많은 예는 [transform 프로세서 예제](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor#examples)를 참고한다.

## 리소스 속성으로 텔레메트리 보강

**프로세서**:
[리소스 감지 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/resourcedetectionprocessor)와
[k8sattributes 프로세서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor)

이 프로세서들은 텔레메트리에 인프라 메타데이터를 추가한다. 그러면 문제가 서비스 자체가 아니라 호스트, 클라우드, 클러스터에서 비롯된 경우를 구분할 수 있다.

리소스 감지 프로세서는 클라우드 제공업체, 리전, 호스트 이름 같은 클라우드와 호스트 정보를 추가한다.

```yaml
processors:
  resourcedetection/system:
    # 클라우드 환경에 맞게 감지기 목록을 수정한다
    detectors: [env, system, gcp, ec2, azure]
    timeout: 2s
    override: false
```

k8sattributes 프로세서는 파드, 노드, 워크로드 이름 같은 쿠버네티스 메타데이터를 추가한다. 컬렉터 파드에는 [특정 쿠버네티스 RBAC API에 대한 읽기 권한](https://pkg.go.dev/github.com/open-telemetry/opentelemetry-collector-contrib/processor/k8sattributesprocessor#readme-role-based-access-control)이 필요하다. 기본 옵션을 사용하려면 빈 블록으로 구성한다.

```yaml
processors:
  k8sattributes/default:
```

## 더 알아보기

- [OTTL 시작하기](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/pkg/ottl#getting-started)와
  [언어 레퍼런스](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/LANGUAGE.md)는
  경로, 조건, 문법을 설명한다.
- [OTTL 함수 레퍼런스](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/ottlfuncs/README.md)는
  OTTL을 사용하는 대부분의 컴포넌트에서 쓸 수 있는 표준 함수를 나열한다.
- [transform 프로세서 README](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor)는
  구성, 프로세서 자체 함수, 예제, 문제 해결을 다룬다.
