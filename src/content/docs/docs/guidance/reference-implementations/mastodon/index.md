---
title: "Mastodon: 작은 팀이 프로덕션에서 OpenTelemetry 컬렉터 운영하기"
sidebar:
  label: Mastodon
---

작성: [Juliano Costa](https://github.com/julianocosta89)(Datadog),
[Tristan Sloughter](https://github.com/tsloughter)(커뮤니티),
[Johanna Öjeling](https://github.com/johannaojeling)(Grafana Labs),
[Damien Mathieu](https://github.com/dmathieu)(Elastic),
[Tim Campbell](https://github.com/timetinytim)(Mastodon) | 2026년 3월 18일

이 참조 구현은 놀랄 만큼 작은 팀으로 전 세계 규모의 서비스를 운영하는 비영리 단체
Mastodon이 프로덕션에서 OpenTelemetry 컬렉터를 어떻게 운영하는지 설명한다.

## Mastodon 개요

[Mastodon](https://joinmastodon.org)은 비영리 단체가 운영하는 무료 오픈 소스
분산형 소셜 미디어 플랫폼이다.

여기서 분산화는 마케팅 용어가 아니라 핵심 아키텍처 원칙이다. 누구나
[자신의 Mastodon 서버를 운영](https://docs.joinmastodon.org/user/run-your-own/)할 수
있으며, 독립적으로 운영되는 이 서버들은 *Fediverse*라고 하는 것의 일부로서 개방형
프로토콜로 상호 운용된다. Fediverse는 ActivityPub 같은 표준 프로토콜로 서로
통신하는 독립 소셜 플랫폼의 연합 네트워크다. 이메일처럼 사용자는 운영 주체와
관계없이 인스턴스를 넘나들며 소통할 수 있다.

이 철학은 Mastodon의 기능 결정뿐 아니라 옵저버빌리티에 대한 접근 방식에도
반영되어 있다.

### 조직 구조

Mastodon 조직 전체는 약 20명이며, 옵저버빌리티 인프라(OpenTelemetry 컬렉터 포함)는
엔지니어 한 명이 관리한다.

팀은 작지만 Mastodon은 대규모 프로덕션 Mastodon 인스턴스 두 개를 운영한다.

- [mastodon.social](https://mastodon.social)

  9~15개 노드(각 16코어, 64 GB RAM) 사이에서 오토스케일링하는 쿠버네티스에서
  실행된다. 웹 프런트엔드는 5~20개 파드로, 여러 Sidekiq 워커 풀은 10~40개 파드로
  스케일한다. mastodon.social은 평균적으로 항상 70~80개의 파드가 실행된다. 이
  플랫폼은 하루 최대 **활성 사용자 300,000명**과 분당 약 1,000만 건의 요청을
  처리한다.

- [mastodon.online](https://mastodon.online)

  3~6개 노드(각 8코어, 32 GB RAM) 사이에서 오토스케일링하는 쿠버네티스에서 실행된다.
  웹 프런트엔드는 3~10개 파드로, Sidekiq 풀은 5~15개 파드로 스케일해 평균 총
  20~30개의 파드가 된다. 이 인스턴스는 규모가 더 작지만 여전히 상당하다.

운영 여력이 이렇게 제한적이므로 단순성과 안정성은 타협할 수 없다.

### OpenTelemetry 도입: 설계에 담은 선택의 자유

Mastodon은 오픈 소스이며 다른 사람이 운영하도록 설계되었으므로, 팀은 운영자의
자유를 지키는 텔레메트리 솔루션을 원했다.

각 Mastodon 서버 운영자가 텔레메트리를 어떻게 수집할지, 또는 수집할지 말지를
결정할 수 있기 때문에 OpenTelemetry가 기본값이 되었다.

간단한
[환경 변수 구성](https://docs.joinmastodon.org/admin/config/#otel)으로 운영자는 다음
중에서 선택할 수 있다.

- 텔레메트리를 옵저버빌리티 백엔드로 직접 보낸다(Ruby SDK 구성만 사용)
- 텔레메트리를 OpenTelemetry 컬렉터를 거쳐 라우팅한다
- 텔레메트리를 완전히 비활성화한다

Mastodon 핵심 조직은 외부 인스턴스가 옵저버빌리티를 어떻게 처리하는지 추적하지
않는다. 중요한 것은 내보내는 텔레메트리가
<strong>[OpenTelemetry 시맨틱 컨벤션](/docs/specs/semconv/)</strong>을 엄격히 준수해 어디에서나
사용할 수 있다는 점이다.

이 접근 방식은 벤더 고유의 데이터 모델을 피하고, Mastodon이 자체 컨벤션을
유지보수하지 않고도 더 넓은 OpenTelemetry 생태계와의 호환성을 보장한다.

## 컬렉터 아키텍처: 네임스페이스당 하나, 그 이상은 없다

Mastodon의 컬렉터 아키텍처는 의도적으로 최소화되어 있다.

쿠버네티스 네임스페이스당 OpenTelemetry 컬렉터 하나가 트레이스, 메트릭, 로그의 모든
텔레메트리 시그널을 처리한다. 별도의 게이트웨이와 에이전트 계층도, 복잡한 라우팅
계층도, 자체 배포 도구도 없다.

![Mastodon 노드 아키텍처 다이어그램](../../../../../../assets/docs/guidance/reference-implementations/mastodon/mastodon-nodes.png)

규모와 트래픽을 고려해도 이 구성으로 충분하고도 남는다는 것이 입증되었다.

Mastodon의 소프트웨어 엔지니어 [Tim Campbell](https://github.com/timetinytim)은
컬렉터를 운영한 약 2년 동안 *단 한 번도 문제가 없었다*고 말했다.

> “놀랍게도, 아주 기분 좋게 놀랍게도, 문제를 단 하나도 겪지 않았다. 쿠버네티스
> Operator를 사용하고 있어서 문제가 생기더라도 자동으로 재시작된다. 적어도
> Datadog에 들어가는 실제 트레이스와 로그에서는 빈틈을 본 적이 없다. 메모리와
> 프로세스 면에서도 우리가 정한 한도 안에서 아주 안정적이었다.”

## 배포와 라이프사이클 관리

운영 오버헤드를 최대한 낮게 유지하기 위해 Mastodon은 다음에 의존한다.

- 쿠버네티스용 [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)
- Git 기반 배포와 승격을 위한 Argo CD

각 컬렉터는 `OpenTelemetryCollector` 사용자 정의 리소스로 정의한다. 그다음부터는
쿠버네티스가 조정, 재시작, 라이프사이클 관리를 자동으로 처리한다.

> “기본적으로 만들어야 하는 `OpenTelemetryCollector` 오브젝트마다 yaml 파일을 하나씩
> 만들기만 하면 Argo가 필요한 것을 자동으로 배포하고 업데이트한다.”

이 모델은 다음을 제공한다.

- 선언적 구성
- 장애 시 자동 복구
- Git 이력을 통한 명확한 감사 가능성

특히 Mastodon은 컬렉터 파드에 엄격한 CPU나 메모리 한도를 강제하지 않는다. 실제로
리소스 소비는 플랫폼의 나머지에 비해 무시할 만한 수준이었다.

## 샘플링을 통한 트래픽 관리

Mastodon은 리소스 한도에 의존하기보다 주로 테일 기반 샘플링으로 옵저버빌리티
오버헤드를 제어한다.

- mastodon.social에서는 성공한 트레이스를 약 0.1% 비율로 샘플링하므로, 트래픽이
  매우 많아도 분당 트레이스가 수십 개에 그친다.
- mastodon.online에서는 샘플링이 조금 더 느슨하지만 같은 원칙을 따른다.
- 오류 트레이스는 항상 모두 수집해 장애를 온전히 볼 수 있게 한다.

이 접근 방식은 가치 높은 진단 데이터를 보존하면서 데이터 볼륨을 예측 가능하게
유지한다.

## 구성: 뚜렷한 방침, 그러나 최소한

Mastodon은 주로 편의를 위해 OpenTelemetry 컬렉터 Contrib 배포판을 사용한다. 자체
빌드 없이도 필요한 것이 모두 들어 있기 때문이다.

구성은 다음에 초점을 둔다.

- 모든 시그널의 OTLP 수집
- 쿠버네티스 메타데이터 보강
- 리소스 감지
- 테일 기반 샘플링
- 백엔드 호환성을 위한 변환

참고할 수 있도록 전체 프로덕션 구성을 아래에 실었다([otelbin](https://www.otelbin.io/?#config=receivers%3A*N__otlp%3A*N____protocols%3A*N______grpc%3A*N________endpoint%3A_0.0.0.0%3A4317*N______http%3A*N________endpoint%3A_0.0.0.0%3A4318*N________cors%3A*N__________allowed*_origins%3A*N____________-_*%22http%3A%2F%2F***%22*N____________-_*%22https%3A%2F%2F***%22*N*Nprocessors%3A*N__batch%3A_%7B%7D*N__resource%3A*N____attributes%3A*N______-_key%3A_deployment.environment.name*N________value%3A_*%22production*%22*N________action%3A_upsert*N______-_key%3A_property*N________value%3A_*%22mastodon.social*%22*N________action%3A_upsert*N______-_key%3A_git.commit.sha*N________from*_attribute%3A_vcs.repository.ref.revision*N________action%3A_insert*N______-_key%3A_git.repository*_url*N________from*_attribute%3A_vcs.repository.url.full*N________action%3A_insert*N__k8sattributes%3A*N____auth*_type%3A_*%22serviceAccount*%22*N____passthrough%3A_false*N____extract%3A*N______metadata%3A*N________-_k8s.namespace.name*N________-_k8s.pod.name*N________-_k8s.pod.start*_time*N________-_k8s.pod.uid*N________-_k8s.deployment.name*N________-_k8s.node.name*N______labels%3A*N________-_tag*_name%3A_app.label.component*N__________key%3A_app.kubernetes.io%2Fcomponent*N__________from%3A_pod*N____pod*_association%3A*N______-_sources%3A*N__________-_from%3A_resource*_attribute*N____________name%3A_k8s.pod.ip*N______-_sources%3A*N__________-_from%3A_resource*_attribute*N____________name%3A_k8s.pod.uid*N______-_sources%3A*N__________-_from%3A_connection*N__resourcedetection%3A*N____detectors%3A_%5Bsystem%5D*N____system%3A*N______resource*_attributes%3A*N________os.description%3A*N__________enabled%3A_true*N________host.arch%3A*N__________enabled%3A_true*N________host.cpu.vendor.id%3A*N__________enabled%3A_true*N________host.cpu.family%3A*N__________enabled%3A_true*N________host.cpu.model.id%3A*N__________enabled%3A_true*N________host.cpu.model.name%3A*N__________enabled%3A_true*N________host.cpu.stepping%3A*N__________enabled%3A_true*N________host.cpu.cache.l2.size%3A*N__________enabled%3A_true*N__transform%3A*N____error*_mode%3A_ignore*N*N____*H_Proper_code_function_naming*N____trace*_statements%3A*N______-_context%3A_span*N________conditions%3A*N__________-_attributes%5B%22code.namespace%22%5D_%21*E_nil*N________statements%3A*N__________-_set*Cattributes%5B%22resource.name%22%5D%2C*N____________Concat*C%5Battributes%5B%22code.namespace%22%5D%2C*N____________attributes%5B%22code.function%22%5D%5D%2C_%22*H%22*D*D*N*N______*H_Proper_kubernetes_hostname*N______-_context%3A_resource*N________conditions%3A*N__________-_attributes%5B%22k8s.node.name%22%5D_%21*E_nil*N________statements%3A*N__________-_set_*Cattributes%5B%22k8s.node.name%22%5D%2C*N____________Concat*C%5Battributes%5B%22k8s.node.name%22%5D%2C_%22k8s-1%22%5D%2C_%22-%22*D*D*N____metric*_statements%3A*N______-_context%3A_resource*N________conditions%3A*N__________-_attributes%5B%22k8s.node.name%22%5D_%21*E_nil*N________statements%3A*N__________-_set_*Cattributes%5B%22k8s.node.name%22%5D%2C*N____________Concat*C%5Battributes%5B%22k8s.node.name%22%5D%2C_%22k8s-1%22%5D%2C_%22-%22*D*D*N____log*_statements%3A*N______-_context%3A_resource*N________conditions%3A*N__________-_attributes%5B%22k8s.node.name%22%5D_%21*E_nil*N________statements%3A*N__________-_set_*Cattributes%5B%22k8s.node.name%22%5D%2C*N____________Concat*C%5Battributes%5B%22k8s.node.name%22%5D%2C_%22k8s-1%22%5D%2C_%22-%22*D*D*N__attributes%2Fsidekiq%3A*N____include%3A*N______match*_type%3A_strict*N______attributes%3A*N________-_key%3A_messaging.sidekiq.job*_class*N____actions%3A*N______-_key%3A_resource.name*N________from*_attribute%3A_messaging.sidekiq.job*_class*N________action%3A_upsert*N__tail*_sampling%3A*N____policies%3A*N______%5B*N________%7B*N__________name%3A_errors-policy%2C*N__________type%3A_status*_code%2C*N__________status*_code%3A_%7B_status*_codes%3A_%5BERROR%5D_%7D%2C*N________%7D%2C*N________%7B*N__________name%3A_randomized-policy%2C*N__________type%3A_probabilistic%2C*N__________probabilistic%3A_%7B_sampling*_percentage%3A_0.1_%7D%2C*N________%7D%2C*N______%5D*N*Nconnectors%3A*N__datadog%2Fconnector%3A*N____traces%3A*N______compute*_stats*_by*_span*_kind%3A_true*N*Nexporters%3A*N__datadog%3A*N____api%3A*N______site%3A_*S%7BDD*_SITE%7D*N______key%3A_*S%7BDD*_API*_KEY%7D*N____traces%3A*N______compute*_stats*_by*_span*_kind%3A_true*N______trace*_buffer%3A_500*N*Nservice%3A*N__pipelines%3A*N____traces%2Fall%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A*N________%5B*N__________resource%2C*N__________k8sattributes%2C*N__________resourcedetection%2C*N__________transform%2C*N__________attributes%2Fsidekiq%2C*N__________batch%2C*N________%5D*N______exporters%3A_%5Bdatadog%2Fconnector%5D*N____traces%2Fsample%3A*N______receivers%3A_%5Bdatadog%2Fconnector%5D*N______processors%3A_%5Btail*_sampling%2C_batch%5D*N______exporters%3A_%5Bdatadog%5D*N____metrics%3A*N______receivers%3A_%5Bdatadog%2Fconnector%2C_otlp%5D*N______processors%3A*N________%5Bresource%2C_k8sattributes%2C_resourcedetection%2C_transform%2C_batch%5D*N______exporters%3A_%5Bdatadog%5D*N____logs%3A*N______receivers%3A_%5Botlp%5D*N______processors%3A*N________%5B*N__________resource%2C*N__________k8sattributes%2C*N__________resourcedetection%2C*N__________transform%2C*N__________attributes%2Fsidekiq%2C*N__________batch%2C*N________%5D*N______exporters%3A_%5Bdatadog%5D%7E)에서도 볼 수
있다).

<details><summary>Mastodon의 컬렉터 구성</summary>

```yaml
apiVersion: opentelemetry.io/v1beta1
kind: OpenTelemetryCollector
metadata:
  name: mastodon-social
  namespace: mastodon-social
spec:
  nodeSelector:
    joinmastodon.org/property: mastodon.social
  env:
    - name: DD_API_KEY
      valueFrom:
        secretKeyRef:
          name: datadog-secret
          key: api-key
    - name: DD_SITE
      valueFrom:
        secretKeyRef:
          name: datadog-secret
          key: site
  config:
    receivers:
      otlp:
        protocols:
          grpc:
            endpoint: 0.0.0.0:4317
          http:
            endpoint: 0.0.0.0:4318
            cors:
              allowed_origins:
                - 'http://*'
                - 'https://*'

    processors:
      batch: {}
      resource:
        attributes:
          - key: deployment.environment.name
            value: 'production'
            action: upsert
          - key: property
            value: 'mastodon.social'
            action: upsert
          - key: git.commit.sha
            from_attribute: vcs.repository.ref.revision
            action: insert
          - key: git.repository_url
            from_attribute: vcs.repository.url.full
            action: insert
      k8sattributes:
        auth_type: 'serviceAccount'
        passthrough: false
        extract:
          metadata:
            - k8s.namespace.name
            - k8s.pod.name
            - k8s.pod.start_time
            - k8s.pod.uid
            - k8s.deployment.name
            - k8s.node.name
          labels:
            - tag_name: app.label.component
              key: app.kubernetes.io/component
              from: pod
        pod_association:
          - sources:
              - from: resource_attribute
                name: k8s.pod.ip
          - sources:
              - from: resource_attribute
                name: k8s.pod.uid
          - sources:
              - from: connection
      resourcedetection:
        detectors: [system]
        system:
          resource_attributes:
            os.description:
              enabled: true
            host.arch:
              enabled: true
            host.cpu.vendor.id:
              enabled: true
            host.cpu.family:
              enabled: true
            host.cpu.model.id:
              enabled: true
            host.cpu.model.name:
              enabled: true
            host.cpu.stepping:
              enabled: true
            host.cpu.cache.l2.size:
              enabled: true
      transform:
        error_mode: ignore

        # 적절한 코드 함수 이름 지정
        trace_statements:
          - context: span
            conditions:
              - attributes["code.namespace"] != nil
            statements:
              - set(attributes["resource.name"],
                Concat([attributes["code.namespace"],
                attributes["code.function"]], "#"))

          # 적절한 쿠버네티스 호스트 이름
          - context: resource
            conditions:
              - attributes["k8s.node.name"] != nil
            statements:
              - set (attributes["k8s.node.name"],
                Concat([attributes["k8s.node.name"], "k8s-1"], "-"))
        metric_statements:
          - context: resource
            conditions:
              - attributes["k8s.node.name"] != nil
            statements:
              - set (attributes["k8s.node.name"],
                Concat([attributes["k8s.node.name"], "k8s-1"], "-"))
        log_statements:
          - context: resource
            conditions:
              - attributes["k8s.node.name"] != nil
            statements:
              - set (attributes["k8s.node.name"],
                Concat([attributes["k8s.node.name"], "k8s-1"], "-"))
      attributes/sidekiq:
        include:
          match_type: strict
          attributes:
            - key: messaging.sidekiq.job_class
        actions:
          - key: resource.name
            from_attribute: messaging.sidekiq.job_class
            action: upsert
      tail_sampling:
        policies:
          [
            {
              name: errors-policy,
              type: status_code,
              status_code: { status_codes: [ERROR] },
            },
            {
              name: randomized-policy,
              type: probabilistic,
              probabilistic: { sampling_percentage: 0.1 },
            },
          ]

    connectors:
      datadog/connector:
        traces:
          compute_stats_by_span_kind: true

    exporters:
      datadog:
        api:
          site: ${DD_SITE}
          key: ${DD_API_KEY}
        traces:
          compute_stats_by_span_kind: true
          trace_buffer: 500

    service:
      pipelines:
        traces/all:
          receivers: [otlp]
          processors:
            [
              resource,
              k8sattributes,
              resourcedetection,
              transform,
              attributes/sidekiq,
              batch,
            ]
          exporters: [datadog/connector]
        traces/sample:
          receivers: [datadog/connector]
          processors: [tail_sampling, batch]
          exporters: [datadog]
        metrics:
          receivers: [datadog/connector, otlp]
          processors:
            [resource, k8sattributes, resourcedetection, transform, batch]
          exporters: [datadog]
        logs:
          receivers: [otlp]
          processors:
            [
              resource,
              k8sattributes,
              resourcedetection,
              transform,
              attributes/sidekiq,
              batch,
            ]
          exporters: [datadog]
```

</details>

### 최신 상태 유지

Mastodon은 보통 각 릴리스가 나온 지 하루 이틀 안에 OpenTelemetry 컬렉터를
업그레이드한다.

> Tim은 릴리스 노트가 명확하다고 칭찬하며 “모든 것이 문서화되어 있고, 호환성을 깨는
> 변경 사항은 모두 제대로 자세히 설명되어 있다”고 말했다.

잦은 릴리스가 때때로 호환성을 깨는 변경을 가져오기도 하지만, 팀은 이를 건강하고
활발한 개발의 신호로 본다. 단, 최신 상태를 유지할 때의 이야기다.

### 교훈과 어려움

여정에서 가장 어려웠던 부분은 단순히 시작하는 것이었다. 특히 전담 옵저버빌리티
전문가가 없는 팀에게는 컬렉터의 컴포넌트가 어떻게 맞물리는지 이해하는 데 시간이
걸렸다. 최근에는 transform 프로세서의 고급 사용이 가장 복잡했는데, 특히 백엔드
고유의 이름 지정 요구사항에 맞춰 스팬 속성을 조정할 때 그랬다.

```yaml
transform:
  error_mode: ignore

  # 적절한 코드 함수 이름 지정
  trace_statements:
    - context: span
      conditions:
        - attributes["code.namespace"] != nil
      statements:
        - set(attributes["resource.name"], Concat([attributes["code.namespace"],
          attributes["code.function"]], "#"))
```

위 transform 프로세서 규칙에서는 `resource.name`(Datadog 고유 속성)을
`code.namespace#code.function` 값으로 설정하는 조건을 구성했다. 이렇게 설정하면
스팬이 백엔드에 도착할 때마다 정해 둔 이름에 매핑할 수 있었다. 이런 학습 곡선에도
불구하고 전반적인 경험은 기대 이상이었다.

> “원하는 것은 기본적으로 무엇이든 할 수 있다. 기대 이상이었다. 모든 것이 꽤 잘
> 동작한다.”

이러한 안정성과 유연성이 Mastodon이 프로덕션에서 OpenTelemetry 컬렉터를 계속
사용하는 이유다.

## 작은 팀을 위한 조언

Mastodon의 경험에서 두드러지는 교훈은 다음과 같다.

- **아키텍처를 단순하게 유지한다**: 컬렉터 하나로도 충분히 멀리 갈 수 있다
- 라이프사이클 관리에는 **쿠버네티스 Operator를 활용한다**
- **샘플링을 사용해** 비용을 제어한다
- 장기적인 종속을 피하려면 **시맨틱 컨벤션을 지킨다**
- 호환성을 깨는 변경의 고통을 줄이려면 **자주 업그레이드한다**

## 요약

Mastodon의 사례는 아주 작은 팀이라도 큰 운영 부담 없이 전 세계 규모로 프로덕션에서
OpenTelemetry 컬렉터를 성공적으로 운영할 수 있음을 보여준다.
