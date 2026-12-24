---
title: Kubernetes 워크로드를 위한 관리형 텔레메트리 플랫폼
sidebar:
  label: K8s 워크로드용 관리형 텔레메트리 플랫폼
---

## 요약

이 블루프린트는 플랫폼 엔지니어링 관행에 따라 엔지니어링 팀 전반에서 OpenTelemetry 도구와 표준을 쉽게 도입하려는 조직에 전략적 지침을 제공한다. 여기에는 SDK, 계측 라이브러리, 구성 패턴, 컬렉터(Collector) 아키텍처를 활용해, “서비스형(as-a-service)”으로 사용하도록 설계된 셀프 서비스 도구와 중앙 관리형 텔레메트리 플랫폼을 제공하는 방법이 포함된다.

클라우드와 Kubernetes 환경에서 운영하며, 자율성이 높은 제품 팀이 소유한 워크로드 전반에 일관되고 확장 가능하며 거버넌스를 갖춘 텔레메트리 플랫폼을 제공하려는 조직을 대상으로 한다. 목표로 하는 결과는 다음과 같다.

- SDK와 계측 구성이 일관되어, 모든 워크로드에서 조직별 표준을 쉽게 도입하게 함으로써 가치 실현 시간을 단축하고 제품 팀의 인지 부하를 줄인다.
- 클라이언트 측부터 인프라까지 시그널, 애플리케이션, 도메인 사이의 텔레메트리를 연관 지을 수 있는 일관된 시맨틱 컨벤션으로, 수동 또는 자동 분석에 활용할 고품질 텔레메트리를 제공한다.
- 컬렉터 구성의 난립을 없애고, 텔레메트리 파이프라인을 통합해 반복 운영 작업을 줄인다.
- 단일 장애 지점이 없는, 모든 텔레메트리 시그널을 위한 복원력 있고 확장 가능하며 신뢰할 수 있는 수집 파이프라인.
- 텔레메트리 거버넌스와 데이터 최적화를 중앙화해, 텔레메트리 처리에 필요한 저장, 네트워크 전송, 컴퓨팅을 최소화함으로써 운영 비용과 탄소 배출을 줄인다.
- 미래에 대비한 텔레메트리 파이프라인이 기반 옵저버빌리티 백엔드의 변화로부터 제품 팀을 보호해, 애플리케이션 계측이나 수집 인프라를 최소한만 바꾸고도 데이터 마이그레이션이나 멀티 벤더 전략을 실행할 수 있다.

## 배경

조직은 클라우드 네이티브 표준과 현대적 소프트웨어 전달 관행의 도입 속도를 높이면서, 팀이나 사업 부문이 높은 자율성을 갖고 시스템의 설계부터 프로덕션 운영까지 전체 소프트웨어 개발 수명 주기(SDLC)를 책임지는 연합형 모델을 채택하는 경우가 많다.

이 “직접 만들고 직접 운영한다(you build, you run it)” 모델은 제품 전달에 힘을 실으려는 것이지만, 의도치 않게 파편화된 서비스 관리 관행과 어지러운 옵저버빌리티 환경을 만들어 OpenTelemetry와 현대적 옵저버빌리티 도구의 이점을 거두지 못할 수 있다. 제품 팀은 텔레메트리 계측 같은 비기능 요구 사항(NFR)보다 기능 전달을 우선하며, 이런 작업을 전달 목표에 부담이 되는 것으로 본다.

이를 해결하려고 조직들은 인지 부하를 줄이고 복잡성을 추상화하는 클라우드 네이티브 플랫폼 엔지니어링 모델을 널리 도입하고 있다. 옵저버빌리티를 잘 다듬은 내부 [플랫폼 제품](https://platformengineering.org/talks-library/platform-as-a-product)으로 다루면, 조직은 마찰을 최소화하면서 컨텍스트가 풍부한 고품질 옵저버빌리티를 보장하는 포장된 길, 즉 골든 패스를 제공할 수 있다. 동시에 팀은 기본 제공 텔레메트리로는 담을 수 없는 도메인 고유 개념의 계측에 계속 집중할 수 있다.

## 공통 과제

이런 연합형 분산 환경을 운영하는 조직은 대개 효과적인 옵저버빌리티와 클라우드 네이티브 성숙도를 가로막는 고유한 과제에 직면한다.

<a id="challenge-1"></a>

### 1. 일관성 없는 구성과 낮은 조직 표준 도입률

제품 팀이 자율적으로 일하는 환경에서는 공유 컴퓨팅 계층 위에서 운영하면서도, 개별 애플리케이션과 서비스의 옵저버빌리티를 구성하는 서로 다른 방식이 공존할 수 있다. 여기에는 애플리케이션용 OpenTelemetry SDK 설정, 계측 패키지와 라이브러리 구성, 의존성과 옵저버빌리티 컨텍스트를 주고받는 방식 결정이 포함된다.

조직에는 모든 엔지니어가 따르기를 바라는 문서화된 엔지니어링 표준이 있을 수 있지만, 구성 변경과 코드 수준 변경을 포함해 각 팀이 이 표준을 직접 구현하는 데 의존하는 경우가 많다. 팀은 이를 소프트웨어 설계 과정의 일부가 아니라 나중에 생각할 일로 취급하고, 분산 시스템 전체를 총체적으로 고려하지 않은 채 특정 애플리케이션에만 집중하는 경우가 많다.

```mermaid
---
title: "Figure 1: Silos due to lack of consistent semantic conventions and context propagation."
config:
  flowchart:
    curve: basis
---
flowchart LR
  subgraph K8sNode["Kubernetes Node"]
    direction TB
    AppA["📦 App A"]:::node
    AppB["📦 App B"]:::node
    Collector["🔀 Collector"]:::node
  end

  subgraph TracesDB["🧵️Traces Backend"]
    direction LR
    TraceX[("🧵 Trace X")]:::node
    TraceY[("🧵 Trace Y")]:::node
  end

  subgraph MetricsDB["📈 Metrics Backend"]
    Metrics[("📈 Container Metrics")]:::node
  end

  User["👤 User"]:::node

  User L_User_AppA@-- Inbound request --> AppA
  AppA L_AppA_AppB@-. "Dependency<br>(broken trace context)" .-x AppB
  TracesDB L_TracesDB_MetricsDB@x-. "Broken correlation<br>(missing k8s.* attributes)" .-x MetricsDB
  AppA L_AppA_TraceX@== Spans ==> TraceX
  AppB L_AppB_TraceY@== Spans ==> TraceY
  Collector L_Collector_MetricsDB@== "Metrics<br>(k8s.pod.name=app-...)" ==> MetricsDB

  classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
  style K8sNode fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style TracesDB fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  style MetricsDB fill:#eef2ff, stroke:#818cf8, stroke-width:2px, color:#818cf8
  linkStyle 0 stroke:#7dd3fc, fill:none, stroke-width:3px
  linkStyle 1 stroke:#fca5a5, fill:none, stroke-width:3px
  linkStyle 2 stroke:#fca5a5, fill:none, stroke-width:3px
  linkStyle 3,4,5 stroke:#a3e635, fill:none, stroke-width:3px

  L_User_AppA@{ animation: slow }
  L_AppA_AppB@{ animation: slow }
  L_TracesDB_MetricsDB@{ animation: slow }
  L_AppA_TraceX@{ animation: fast }
  L_AppB_TraceY@{ animation: fast }
  L_Collector_MetricsDB@{ animation: fast }
```

그 결과는 다음과 같다.

- **일관성 없는 [시맨틱 컨벤션](/docs/concepts/semantic-conventions/):** 텔레메트리에 공통 [리소스](/docs/concepts/resources/) 속성(예: `service.version`, `k8s.cluster.name`, `example.cost.center`)이 없어 서로 다른 시그널, 애플리케이션, 시스템 계층 간의 상관 분석이 깨지고, 자동 분석에 대한 옵저버빌리티 데이터의 유용성이 제한된다.
- **컨텍스트 사일로:** 모든 SDK에 일관된 [컨텍스트 전파](/docs/concepts/context-propagation/)(예: W3C Trace Context)가 내장되어 있지 않으면 분산 트레이스가 서비스 경계에서 끊겨, 백엔드 성능 저하를 고객이 겪는 비즈니스 영향과 연결할 수 없다.
- **SDK 버전 파편화**: 크게 다른 버전의 OpenTelemetry SDK가 프로덕션에서 실행되어 유지보수와 보안 문제를 일으킨다.
- **높은 인지 부하:** 개발자가 새 서비스마다 SDK와 계측 패키지를 직접 구성해야 해 반복 수작업과 설정 오류 위험이 커진다.
- **개발 속도 저하:** 텔레메트리 계측에 관한 엔지니어링 표준이 바뀌거나, 데이터 또는 프로토콜 마이그레이션처럼 기반 옵저버빌리티 백엔드가 바뀌면 마찰이 생기고, 결국 수작업 구현이 기술 도입을 가로막아 조직의 전체 속도가 떨어진다.

<a id="challenge-2"></a>

### 2. 클러스터 전반의 컬렉터 구성 난립

OpenTelemetry 도입이 확대되고 조직이 수십, 수백 개의 Kubernetes 클러스터에 배포하면, 이 환경 전반에서 개별 OpenTelemetry 컬렉터 구성을 수동으로 관리하는 일이 유지보수 부담이 된다. 서로 다른 컬렉터 배포를 서로 다른 팀이 담당하는 조직에서는 특히 어렵다.

그 결과는 다음과 같다.

- **구성 드리프트:** 클러스터마다 파싱 규칙, 필터링 로직, 엔드포인트 구성이 달라져 텔레메트리 동작을 예측할 수 없게 된다.
- **관심사 분리 부족:** 컬렉터의 여러 계층에서 수행하는 텔레메트리 처리 유형(예: 어디서 변환하고 어디서 샘플링할지)이 명확히 구분되지 않아, 데이터가 일관되지 않거나 불완전해질 수 있다.
- **반복 수작업:** 플랫폼 팀이 확장 가능한 솔루션을 만들기보다 반복적인 구성 작업과 수동 업데이트에 지나치게 많은 시간을 쓴다.
- **신뢰할 수 없는 롤아웃:** 버전 관리되고 감사 가능한 배포가 없으면, 플릿 전체에 수정이나 새 구성을 적용하는 일이 매우 위험하고 오류가 생기기 쉽다.

<a id="challenge-3"></a>

### 3. 옵저버빌리티 데이터 요구 사항에 최적화되지 않은 데이터 파이프라인

일부 레거시 계측 모델에서는 애플리케이션이나 계측 에이전트가 텔레메트리 백엔드로 직접 텔레메트리를 내보내는 경우가 많다. 이 모델에는 애플리케이션과 백엔드 사이에서 텔레메트리를 처리하고 변환할 방법이 없어 데이터 주권이 약해진다. 백엔드가 서드파티 벤더이거나 공용 트래픽 또는 인증이 필요한 엔드포인트라면 복잡성이 늘어날 수도 있다. 수천 개 애플리케이션의 자격 증명을 관리하기는 어려울 수 있으며, 단일 익스포터와 공용 엔드포인트 사이의 간헐적인 네트워크 연결 문제가 서비스 중단을 일으킬 수 있다.

반대로 데이터 파이프라인을 중앙화한 환경에서는 텔레메트리 데이터의 요구 사항이 다른 유형의 데이터 요구 사항과 섞이는 경우가 많다. 이렇게 되면 컨텍스트를 인식하는 변환과 저지연 처리보다 완전성(예: 감사 로깅, 재무 데이터 보고)에 최적화된 솔루션이 나올 수 있다. 그 결과 데이터 생성부터, 안정적인 운영 유지에 필요한 실행 가능한 인사이트를 얻기까지의 시간이 늘어난다.

그 결과는 다음과 같다.

- **단일 장애 지점:** 수백 개의 개별 애플리케이션이 인터넷으로 직접 송신하면, 조직은 중앙 네트워크 거버넌스와 로드 밸런싱된 내보내기를 잃는다.
- **지연 시간과 운영 가치:** 결국 오래된 옵저버빌리티 데이터는 옵저버빌리티 데이터가 없는 것이나 다름없다. 지나치게 복잡한 로깅 파이프라인은 상당한 지연을 일으켜, 중대 인시던트 중에 실시간 운영 경보를 쓸모없게 만들 수 있다.
- **중앙 제어 부족:** 구성이 개별 애플리케이션 깊숙이 박혀 있으면 플랫폼 팀은 데이터 경로를 바꾸거나, 벤더를 교체하거나, 전역 네트워크 정책을 적용하기 어렵다.

:::note[도움을 기다립니다]
이 블루프린트의 범위는 저지연과 효율적인 리소스 사용에 최적화된 파이프라인을 제공하려는 플랫폼 팀이 흔히 겪는 과제로 정의한다. 감사 로깅이나 비즈니스 보고가 필요한 시나리오처럼 일부 상황에서는 완전성이나 내구성 보장의 균형을 맞추는 것이 중요하다. 이런 과제는 이 블루프린트의 범위를 벗어나며 별도 블루프린트에서 다룰 수 있다. 기여에 관심이 있다면 [지침](/docs/guidance/)을 참고한다.
:::

<a id="challenge-4"></a>

### 4. 텔레메트리 거버넌스 부재와 낮은 ROI

중앙 거버넌스와 측정 가능한 옵저버빌리티 표준 도입이 없으면, 자율적인 팀이 가치가 낮은 데이터를 대량으로 생성해 신호 대 잡음비가 낮아질 수 있다. OpenTelemetry 시그널이 본래 목적대로 사용되지 않는 경우가 많아, 결국 플랫폼 팀이 이를 유지하기가 더 어려워진다(예: 특정 서비스의 요청 수를 계산하기 위해서만 며칠 또는 몇 주치 개별 로그를 빠르고 정확하게 쿼리할 수 있어야 한다). 트래픽이 늘고 텔레메트리 양이 증가하면, 옵저버빌리티 담당 팀은 전체 환경의 데이터 품질을 확보할 확장 가능한 방법을 잃는다.

그 결과는 다음과 같다.

- **귀속되지 않는 데이터 품질 문제**: 일관된 시맨틱 컨벤션이 강제되지 않으면, 플랫폼 팀은 텔레메트리 지출이나 데이터 품질을 특정 사업 부문이나 엔지니어링 팀과 연결할 수 없다.
- **비효율적인 데이터 유형:** 원시 로그나 다른 시그널을 본래 목적대로 사용하지 않으면 조직은 막대한 저장 및 인덱싱 비용을 부담하면서도, 옵저버빌리티 데이터에서 얻는 인사이트의 전반적 품질은 떨어진다.
- **불필요한 비용**: 시스템을 안정적으로 운영하는 데 필요한 인사이트를 늘 개선하지는 않는 데이터 때문에 저장, 네트워크 송신, 특정 백엔드로의 수집 비용이 늘어난다.
- **탄소 배출**: 가치가 낮은 데이터를 처리하면 친환경 소프트웨어 목표 달성에 해가 될 수 있다. 옵저버빌리티 데이터를 빠르게 조회하는 데 필요한 장치(예: SSD)의 내재 탄소에서 비롯되는 scope 3 배출도 여기에 포함된다.
- **높은 인지 부하**: 대량의 데이터는 불필요한 비용뿐 아니라 잡음도 늘려, 사용자와 에이전트가 관련 텔레메트리를 찾으려고 저품질 데이터를 걸러야 하게 만들 수 있다.

:::note[도움을 기다립니다]
멀티 테넌트 환경은 엄격한 컴플라이언스 요구 사항(GDPR, HIPAA, PCI)과, 파이프라인 계층 간 인증 및 암호화 같은 보안 문제를 다루는 경우가 많다. 이런 과제는 이 블루프린트의 범위를 벗어나며 별도 블루프린트에서 다룰 수 있다. 기여에 관심이 있다면 [지침](/docs/guidance/)을 참고한다.
:::

<a id="challenge-5"></a>

### 5. SDK와 데이터 파이프라인의 낮은 옵저버빌리티와 운영 효율

프로덕션에서 OpenTelemetry SDK와 컬렉터를 운영할 때의 과제 중 하나는, 텔레메트리 데이터의 큐잉, 재시도, 배치에 적용한 기본 구성이 특정 환경에 최적이 아닌지, 언제 그런지를 파악하는 것이다. OpenTelemetry의 합리적인 기본값은 리소스 사용을 더 가볍게 하는 방식이나 더 높은 신뢰성 보장 어느 쪽에도 적합하지 않을 수 있다. 이는 사용하는 아키텍처 패턴에 따라 달라질 수 있다. 예를 들어 로컬 클러스터 엔드포인트로 내보낼 때는 공용 인터넷 엔드포인트보다 버퍼링이 덜 필요할 수 있다.

그 결과는 다음과 같다.

- **조용한 데이터 드롭과 내보내기 실패:** 백엔드나 컬렉터로의 데이터 내보내기가 실패해 결국 데이터가 버려지지만, 이런 오류가 관찰되거나 경보로 알려지지 않는다.
- **불필요한 리소스 사용:** 운영자가 SDK와 컬렉터에 리소스를 과도하게 프로비저닝해 리소스 사용률이 늘고, 성능 오버헤드와 비용에 영향을 줄 수 있다.

## 일반 지침

<a id="guideline-1"></a>

### 1. SDK와 계측 패키지의 확장 가능한 기본 구성을 중앙화한다

**해결하는 과제**: [1](#challenge-1), [4](#challenge-4) | **구현 작업**: [1](#action-1), [2](#action-2)

옵저버빌리티 도구를 담당하는 팀이 [SDK](/docs/languages/sdk-configuration/)와 [계측 라이브러리](/docs/concepts/instrumentation/libraries/)의 기본 구성을 바로 사용할 수 있게 제공하는 리소스 모음을 유지하기를 권장한다([작업 1](#action-1) 참고). 목표는 Kubernetes 클러스터에 배포한 애플리케이션이, 예를 들어 기껏해야 어노테이션을 추가하거나 공유 내부 라이브러리를 호출하는 정도의 최소 입력만으로, 기본 수준의 텔레메트리를 생성하고 의존성과 컨텍스트를 주고받게 하는 것이다.

플랫폼 팀은 이 기본 구성이 확장 가능하게 유지되도록 해야 한다. 그래야 애플리케이션 소유자가 자기 애플리케이션 고유의 요구를 충족하도록 SDK(예: 버퍼 크기, 익스포터 재시도)와 계측 라이브러리의 여러 측면을 제어할 수 있다.

조직은 이 지침을 구현해 다음을 기대할 수 있다.

- **일관된 조직 표준:** 조직별 표준(예: 리소스 속성, 익스포터 엔드포인트 등)이 스택 전반에 자동으로 적용된다.
- **일관된 컨텍스트 전파:** 호환되는 전파자 구성을 사용해 서비스 간에 Trace Context가 전파된다.
- **낮은 인지 부하:** 애플리케이션 소유자가 OpenTelemetry SDK 설정 같은 저수준 구성을 신경 쓰지 않아도 된다.
- **더 쉬운 유지보수:** 새 표준을 내부 도구의 버전 업으로 롤아웃할 수 있어, 옵저버빌리티의 엔지니어링 표준과 모범 사례를 도입하는 노력이 최소화된다.

<a id="guideline-2"></a>

### 2. 텔레메트리 생성에 대한 공동 책임을 확립한다

**해결하는 과제**: [4](#challenge-4), [5](#challenge-5) | **구현 작업**: [1](#action-1), [2](#action-2), [5](#action-5)

거버넌스와 자율성의 균형을 맞추려면, 이 블루프린트에서 설명한 환경의 플랫폼 팀은 계측을 “시프트 레프트”해, 애플리케이션 소유자가 자기 애플리케이션이 생성하는 텔레메트리를 완전히 제어하고 소유하게 해야 한다. [지침 1](#guideline-1)의 기본 구성은 기술 속성(예: 클러스터, 디플로이먼트, 파드)과 조직 정보(예: 팀, 비즈니스 도메인)를 포함해 데이터의 출처가 보장되도록 해, 텔레메트리의 소스와 담당 팀을 쉽게 식별할 수 있게 해야 한다.

OpenTelemetry [클라이언트 설계 원칙](/docs/specs/otel/library-guidelines/#opentelemetry-client-generic-design)은 기본적으로 no-op 구현인 API와, 등록 시 그 API의 구현을 제공하는 SDK를 명확히 분리한다. 이렇게 책임이 명확히 나뉘므로, 애플리케이션 소유자는 OpenTelemetry API에만 의존해 일반적인 방법으로는 담을 수 없는 도메인 고유 컨텍스트(예: 비즈니스 트랜잭션, 사용자 ID)로 텔레메트리를 풍부하게 하는 데 집중하면서, 제공되는 기본 구성에 의존해 텔레메트리를 바로 생성할 수 있다.

```mermaid
---
title: "Figure 2: Shared ownership model between platform teams and application owners."
config:
  flowchart:
    curve: basis
---
flowchart TD
    subgraph User["Application Ownership"]
        Application["Application"]:::node
        Config["⚙️<br>Config"]:::node
    end

    subgraph Platform["Platform Ownership"]
        Collector[("🔀️<br>Collector<br>Pipelines")]:::node
        BaseConfig["⚙️<br>Base Config"]:::node
    end

    subgraph Application["Application"]
        AppCode["💼<br>Biz Logic"]:::node
        ThirdParty["👽<br>3rd-Party Libs"]:::node
        subgraph OTel["OpenTelemetry"]
            InstLibs["📦<br>Instrumentation"]:::node
            OTelSDK["📦<br>OTel SDK"]:::node
            OTelAPI["📦<br>OTel API"]:::node
        end
    end

    Sink[("🗄️ Observability Backend")]:::node

    AppCode L_AppCode_API@-- Uses --> OTelAPI
    ThirdParty L_ThirdParty_API@-- Uses --> OTelAPI
    InstLibs L_InstLibs_API@-- Uses --> OTelAPI
    OTelAPI L_SDK_API@-. Implemented By .-> OTelSDK

    Config L_Config_InstLibs@-.-> InstLibs
    Config L_Config_SDK@-.-> OTelSDK
    OTelSDK L_SDK_Collector@-- Exports --> Collector
    Collector L_Collector_Sink@--> Sink
    BaseConfig L_BaseConfig_Config@-- Extended By --> Config

    classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
    style User fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style Platform fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style Application fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style OTel fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    linkStyle 0,1,2 stroke:#7dd3fc, fill:none, stroke-width:3px
    linkStyle 3,4,5,8 stroke:#fde68a, fill:none, stroke-width:3px
    linkStyle 6,7 stroke:#a3e635, fill:none, stroke-width:3px

    L_AppCode_API@{ animation: fast }
    L_ThirdParty_API@{ animation: fast }
    L_InstLibs_API@{ animation: fast }
    L_SDK_API@{ animation: slow }
    L_Config_InstLibs@{ animation: slow }
    L_Config_SDK@{ animation: slow }
    L_SDK_Collector@{ animation: fast }
    L_Collector_Sink@{ animation: fast }
    L_BaseConfig_Config@{ animation: slow }
```

이 모델은 OpenTelemetry의 API 설계를 이용해 구현 세부 사항을 추상화한다. 각 시그널 API를 직접 사용하는 것을 고려하고, 구현 세부 사항을 감추는 것 이상의 가치가 없다면 그 위에 추가 추상화를 만들지 않기를 권장한다. 필요하면 SDK 기능(예: [메트릭 뷰](/docs/specs/otel/metrics/sdk/#view)나 [Span Processor](/docs/specs/otel/trace/sdk/#span-processor))을 활용해 애플리케이션 수준에서 텔레메트리를 변환할 수 있다([지침 4](#guideline-4) 참고).

:::note[도움을 기다립니다]
[Weaver](https://github.com/open-telemetry/weaver)는 팀이 조직별 시맨틱 컨벤션 레지스트리를 관리하고 준수 여부를 측정하고 검증하도록 도와, 설계 단계부터 계측 품질을 확보하게 한다. Weaver에 관한 자세한 내용은 [이 블로그 글](/blog/2025/otel-weaver/)에서 볼 수 있다. 시맨틱 컨벤션 거버넌스는 이 블루프린트의 범위를 벗어나며 향후 블루프린트에서 다룰 수 있다. 기여에 관심이 있다면 [지침](/docs/guidance/)을 참고한다.
:::

결국 애플리케이션 소유자는 자기 애플리케이션이 생성하는 텔레메트리 데이터(수동 계측과 자동 계측 모두)의 소유자로 남아야 하며, 그 품질과 복원력에 책임을 져야 한다. 여기에는 지원하는 언어에서 플랫폼 팀이 자동으로 구성하는 [SDK 텔레메트리](/docs/specs/semconv/otel/sdk-metrics/)를 모니터링하고 경보를 설정하는 것, 그리고 애플리케이션의 특정 요구에 맞춰 구성을 최적화하는 것이 포함된다. 텔레메트리 양에 따라 `BatchSpanProcessor`나 `PeriodicMetricReader` 같은 SDK 컴포넌트를 조정해 버퍼 크기, 재시도 큐, 카디널리티 한도, 타임아웃을 바꾸는 일이 여기에 해당한다.

조직은 이 지침을 구현해 다음을 기대할 수 있다.

- **비즈니스 결과와의 연관:** 애플리케이션이 생성하는 텔레메트리에 사용자 경험을 기술 컴포넌트 및 인프라와 연관 짓는 데 필요한 도메인 및 비즈니스 로직 컨텍스트가 담긴다.
- **명확한 소유와 책임:** 데이터 출처가 보장되어, 팀이 텔레메트리 품질을 측정하고 표준이 대규모로 도입되도록 할 수 있다.
- **텔레메트리 시그널 활용 향상:** 애플리케이션 소유자가 조직 표준의 안내를 받아 OpenTelemetry 시그널에 익숙해질수록 OpenTelemetry API를 더 잘 활용하게 된다.
- **신뢰할 수 있는 텔레메트리 생성:** 내부 SDK 메트릭을 모니터링하면 애플리케이션 또는 플랫폼 소유자가 텔레메트리 데이터의 큐잉, 재시도, 배치를 최적화하는 데 필요한 정보를 얻는다.

<a id="guideline-3"></a>

### 3. 중앙에서 관리하는 컬렉터 게이트웨이를 유지한다

**해결하는 과제**: [2](#challenge-2), [3](#challenge-3), [4](#challenge-4) | **구현 작업**: [1](#action-1), [3](#action-3), [5](#action-5)

이런 Kubernetes 환경에서는 텔레메트리가 OpenTelemetry [컬렉터 게이트웨이](/docs/collector/deploy/gateway/)로 배포한 중앙 계층에 자동으로 수집되게 하기를 권장한다. [지침 1](#guideline-1)에서 제공하는 기본 구성은 텔레메트리가 OTLP를 사용해 이 계층으로 내보내지도록 해야 한다.

```mermaid
---
title: "Figure 3: General behaviour of an OpenTelemetry Collector Gateway."
config:
  flowchart:
    curve: basis
---
flowchart LR
    subgraph App["Application"]
        SDK["📦 OTel SDK"]:::node
    end

    LB["⚖️Load Balancer"]:::node

    subgraph OTelCol["Collector Gateway"]
        direction TB
        C1["🔀 Collector 1"]:::node
        C2["🔀 Collector 2"]:::node
        C3["🔀 Collector 3"]:::node
    end

    Backend[("🗄️ Backend")]:::node

    SDK L_SDK_LB@-- "OTLP" --> LB

    LB L_LB_C1@--> C1
    LB L_LB_C2@--> C2
    LB L_LB_C3@--> C3

    C1 L_C1_Backend@--> Backend
    C2 L_C2_Backend@--> Backend
    C3 L_C3_Backend@--> Backend

    classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
    style App fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style OTelCol fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    linkStyle 0,1,2,3,4,5,6 stroke:#a3e635, fill:none, stroke-width:3px

    L_SDK_LB@{ animation: fast }
    L_LB_C1@{ animation: fast }
    L_LB_C2@{ animation: fast }
    L_LB_C3@{ animation: fast }
    L_C1_Backend@{ animation: fast }
    L_C2_Backend@{ animation: fast }
    L_C3_Backend@{ animation: fast }
```

멀티 테넌트 환경에서는 다양한 시나리오에 대응하기 위해 여러 컬렉터 게이트웨이를 연결해야 할 수 있다. 예를 들어 클러스터별 로컬 게이트웨이와 테일 샘플링용 전역 게이트웨이를 둔 멀티 클러스터 구성([지침 4](#guideline-4) 참고)이나, 연합이 강한 환경에서 독립 팀이 관리하는 네임스페이스 범위 게이트웨이가 클러스터 전체 게이트웨이로 데이터를 보내는 구성이 있다.

이상적으로는 기본 SDK 구성이 애플리케이션 환경에서 얻을 수 있는 정보에 따라 가장 적합한 컬렉터 엔드포인트와 필요한 자격 증명을 자동으로 선택해야 한다(예: 위치 기반 트래픽 라우팅, 환경 이름에 따른 조건부 서버 주소 변경 등).

마지막으로 조직별 조건에 따라 OpenTelemetry 시그널마다 서로 다른 비기능 요구 사항을 둘 수 있다. 예를 들어 메트릭은 텔레메트리 양이 안정적이고 중요한 경보에 쓰이므로 스팬보다 높은 신뢰성 요구 사항을 부여해, 메트릭에 영향을 주기 전에 스팬 데이터를 먼저 버리도록 할 수 있다. 이런 조건에 대응하기 위해 플랫폼 팀은 다음을 비롯한 여러 방안을 고려할 수 있다.

- **시그널별 격리 게이트웨이:** 로그, 메트릭, 스팬에 별도의 게이트웨이를 배포한다. 배포를 격리하면 시그널별 컴퓨팅 리소스 할당과 용량 계획이 단순해지지만, 공유 프로세서 구성을 게이트웨이마다 중복해야 한다. Kapitan, Kustomize 같은 외부 템플릿 도구나, 여러 구성 [위치](/docs/collector/configuration/#location)를 사용해 서로 재정의하는 방식으로 관리할 수 있다. 다만 반복 유지보수 작업이 늘 수 있다.
- **단일 게이트웨이의 여러 메모리 리미터:** 시그널별로 임계값이 다른 별도의 [memory_limiter](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor/memorylimiterprocessor/README.md) 구성을 정의한다. 이 방식은 `memory_limiter` 앞의 OTLP 리시버가 텔레메트리를 거부할 때 OTLP 클라이언트(예: SDK나 다른 컬렉터)에 재시도 가능한 오류 코드를 반환해, 필요에 따라 백프레셔를 적용하는 데 의존한다. 그러면 우선순위가 낮은 파이프라인은 메모리 리미터 임계값을 더 낮게 설정해 더 일찍 백프레셔를 적용하고, 우선순위가 높은 파이프라인에 메모리 여유를 남길 수 있다.

플랫폼 엔지니어는 [컬렉터 내부 텔레메트리](/docs/collector/internal-telemetry/)를 활용해 파이프라인이 수집, 처리, 내보내는 데이터의 신뢰성을 확보하고 그에 맞춰 구성을 최적화해야 한다. 여기에는 `memory_limiter` 같은 컴포넌트나 `sending_queue`, `retry_on_failure` 같은 OTLP 옵션 구성이 포함된다. 이 메트릭을 사용해 컬렉터 게이트웨이의 기본 CPU 기반 오토스케일링을 피하고, 갑작스러운 텔레메트리 급증에 대응하도록 파이프라인 큐 깊이나 메모리 소비량을 기준으로 플릿을 스케일해야 한다.

조직은 이 지침을 구현해 다음을 기대할 수 있다.

- **옵저버빌리티 데이터 요구 사항에 최적화된 파이프라인:** OTLP 익스포터 및 리시버 구성을 로드 밸런싱된 신뢰할 수 있는 컬렉터 파이프라인과 결합해, 팀이 시그널별로 신뢰성 요구 사항을 충족할 수 있다.
- **컴퓨팅 리소스의 효율적 사용:** 이기종 멀티 테넌트 환경에서 수평 확장된 중앙 게이트웨이는 노드별 DaemonSet이나 파드별 사이드카보다 컴퓨팅 리소스를 효율적으로 사용한다. DaemonSet은 다양한 노드 크기(노드 하나가 애플리케이션 파드 4개를 담당할 수도, 40개를 담당할 수도 있다)와 시간에 따라 변하는 파드별 텔레메트리 양을 감당하려면 대개 과잉 프로비저닝해야 한다. 팀은 작은 노드에 워크로드를 스케줄하는 데 어려움을 겪는 경우가 많으므로 노드당 점유를 작게 유지하는 것이 중요하다. 중앙 게이트웨이 계층은 전체 텔레메트리 양에 맞춰 독립적으로 스케일한다.
- **통합된 컬렉터 구성:** [작업 3](#action-3)에서 설명하듯, 이 모델은 여러 계층에 걸친 컬렉터 구성을 통합 배포할 수 있게 해 반복 유지보수 작업을 최소화하고 변경 실패 위험을 줄인다.

<a id="guideline-4"></a>

### 4. 여러 계층에서 텔레메트리를 효율적으로 집계, 처리, 샘플링한다

**해결하는 과제**: [3](#challenge-3), [4](#challenge-4) | **구현 작업**: [2](#action-2), [4](#action-4)

애플리케이션 수준에서 OpenTelemetry 클라이언트 설계는 계측 API와 그 SDK 구현을 분리한다. 그 덕분에 계측 작성자(애플리케이션 또는 라이브러리 소유자 포함)는 메모리에서 어떻게 집계하고, 처리하고, 최종적으로 내보낼지 정의하지 않고도 API를 사용해 [측정값을 기록](/docs/specs/otel/metrics/#programming-model)하고, [스팬을 생성](/docs/specs/otel/trace/api/#span-creation)하고, [로그 레코드를 생성](/docs/specs/otel/logs/api/#emit-a-logrecord)할 수 있다. 이 결정은 SDK 설정의 일부로 [미터](/docs/specs/otel/metrics/sdk/#meterprovider), [트레이서](/docs/specs/otel/trace/sdk/#tracer-provider), [로거](/docs/specs/otel/logs/sdk/#loggerprovider) 프로바이더를 생성하는 시점까지 미룰 수 있다. 이 측면의 구성은 공유해야 하며, 플랫폼 팀이 기본 계층의 구성을 제공하고 애플리케이션 소유자가 각자의 유스케이스에 맞게 확장한다.

분산 시스템 수준에서는 여러 [트레이스 샘플링](/docs/concepts/sampling/) 기법을 사용해 가장 가치 있는 트레이스를 일관되게 효율적으로 저장할 수 있다. 이 기법의 소개는 [부록 1](#appendix-1)을 참고한다.

트레이스 샘플링을 구현하면 시맨틱 컨벤션의 일관된 사용이 중요해진다. 메트릭은 텔레메트리의 완전하지만 집계된 관점을 제공하며, [이그젬플러(exemplar)](/docs/specs/otel/metrics/sdk/#exemplar)를 사용해 특정 작업의 고정밀 트레이스 스팬과 연관 지을 수 있고, 이 스팬은 다시 로그와 다른 텔레메트리 시그널(예: 프로파일)로 연결된다. 표준 시맨틱 컨벤션과 일관된 _Resource_ 속성을 사용하면 이 시그널 간의 상관 분석도 가능해져, 운영자가 장기간의 집계된 메트릭 스트림에서 매우 세밀하고 컨텍스트가 풍부한 트레이스로 “확대”해 들어갈 수 있다.

다음 다이어그램은 테일 샘플링을 사용하는 멀티 클러스터 시나리오에서 집계, 처리, 샘플링을 구성할 수 있는 여러 계층을 요약한다.

```mermaid
---
title: "Figure 4: Multi-tenant architecture with Trace ID based global load balancing and tail sampling."
config:
  flowchart:
    curve: basis
---
flowchart LR
    subgraph LocalA["Local Gateway"]
        direction LR
        LA1["🔀 Collector"]:::node ~~~ LA2["🔀 Collector"]:::node
    end
    subgraph ClusterA["Cluster A"]
        direction TB
        AppA["📦 OTel SDK"]:::node
        LocalA
    end

    subgraph LocalB["Local Gateway"]
        direction LR
        LB1["🔀 Collector"]:::node ~~~ LB2["🔀 Collector"]:::node
    end

    subgraph ClusterB["Cluster B"]
        direction TB
        AppB["📦 OTel SDK"]:::node
        LocalB
    end

    subgraph LB_Layer["Load Balancing Layer"]
        direction TD
        GLB1["🔀 Collector"]:::node ~~~ GLB2["🔀 Collector"]:::node ~~~ GLB3["🔀 Collector"]:::node
    end

    subgraph SamplingLayer["Tail Sampling Layer"]
        direction TD
        TS1["🔀 Collector"]:::node ~~~ TS2["🔀 Collector"]:::node ~~~ TS3["🔀 Collector"]:::node
    end

    subgraph GlobalTier["Unified Global Gateway"]
        direction LR
        LB_Layer
        SamplingLayer
    end

    ObsBackend[("🗄️ Observability Backend")]:::node

    AppA L_AppA_LocalA@-- OTLP --> LocalA
    AppB L_AppB_LocalB@-- OTLP --> LocalB

    LocalA L_LocalA_LBLayer@-- "OTLP (spans)" --> LB_Layer
    LocalB L_LocalB_LBLayer@-- "OTLP (spans)" --> LB_Layer
    LB_Layer L_LBLayer_Sampling@-- "Route by<br>Trace ID" --> SamplingLayer

    LocalA L_LocalA_Backend@-- "OTLP (metrics & logs)" --> ObsBackend
    LocalB L_LocalB_Backend@-- "OTLP (metrics & logs)" --> ObsBackend
    SamplingLayer L_Sampling_Backend@-- "OTLP (sampled spans)" --> ObsBackend

    AppB -.- n1["Head sampling, aggregation, limits, etc."]:::note
    LocalA -.- n2["Redaction, enrichment, OTTL, governance, etc."]:::note
    SamplingLayer -.- n4["Sample traces, post-processing"]:::note

    classDef node fill:#ffffff, stroke:#818cf8, stroke-width:2px, color:#6b7280
    classDef note fill:#f9fafb, stroke:#c7d2fe, stroke-width:1px, color:#9ca3af
    style ClusterA fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style ClusterB fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style LocalA fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style LocalB fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style GlobalTier fill:#eef2ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style LB_Layer fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    style SamplingLayer fill:#dde4ff, stroke:#818cf8, stroke-width:1px, color:#818cf8
    linkStyle 6,7 stroke:#7dd3fc, fill:none, stroke-width:3px
    linkStyle 8,9,10,13 stroke:#a3e635, fill:none, stroke-width:3px
    linkStyle 11,12 stroke:#fde68a, fill:none, stroke-width:3px
    linkStyle 14,15,16 stroke:#c7d2fe, fill:none, stroke-width:1px

    L_AppA_LocalA@{ animation: fast }
    L_AppB_LocalB@{ animation: fast }
    L_LocalA_LBLayer@{ animation: fast }
    L_LocalB_LBLayer@{ animation: fast }
    L_LBLayer_Sampling@{ animation: fast }
    L_LocalA_Backend@{ animation: fast }
    L_LocalB_Backend@{ animation: fast }
    L_Sampling_Backend@{ animation: fast }
```

일반적으로 텔레메트리 처리는 컴퓨팅과 전송 비용을 피하도록 애플리케이션 계층에 최대한 가깝게 수행해야 한다. 그러나 유지보수를 쉽게 하거나, 표준을 적용하거나, [OTTL](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/pkg/ottl/README.md)로 고급 필터링/변환을 수행하거나, 민감 정보가 특정 백엔드에 절대 도달하지 않도록 [redaction](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/redactionprocessor/README.md) 규칙으로 파이프라인을 보호하는 등 특정 상황에서는 처리 결정을 여러 컬렉터 계층으로 미루는 것이 바람직할 수 있다.

이 아키텍처는 지능형 샘플링, 여러 계층의 메트릭 집계, 잡음이 많은 텔레메트리를 줄이는 중앙 변환/필터 프로세서를 결합해, 엔지니어링 팀의 운영 가시성을 유지하면서 전송 및 컴퓨팅 비용을 줄일 수 있다.

조직은 이 지침을 구현해 다음을 기대할 수 있다.

- **효율적인 텔레메트리 양:** OpenTelemetry 시그널, 샘플링, 집계를 최적으로 활용하면 조직이 높은 세분성, 비용, 옵저버빌리티 요구 사항 사이에서 균형을 맞출 수 있는 텔레메트리 양이 된다.
- **컴퓨팅 리소스의 효율적 사용:** 데이터 처리를 여러 계층에 배치하면, 초기 단계에서 집계하거나 필터링할 수 있는 데이터에 드는 데이터 전송과 컴퓨팅 리소스를 제한할 수 있다.
- **중앙 거버넌스와 가드레일:** 플랫폼 팀이 데이터 방출을 제어하는 중앙 지점을 갖게 되어, 조직 표준을 따르지 않거나 데이터 양 한도를 지키지 않는 텔레메트리를 필터링, 변환, 삭제(redact)하거나 완전히 차단해, 조직이 원치 않는 데이터를 백엔드로 내보내지 않도록 보호할 수 있다.

## 구현

<a id="action-1"></a>

### 1. 애플리케이션 수준 구성에 OpenTelemetry Operator 또는 내부 공유 패키지 사용하기

**구현하는 지침:** [1](#guideline-1)

대상 환경이 지원하는 [Kubernetes 버전](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/getting-started/compatibility.md#compatibility-matrix)과 [계측 지원 언어](https://github.com/open-telemetry/opentelemetry-operator/blob/main/docs/auto-instrumentation/README.md)에 해당하면, [자동 계측](/docs/platforms/kubernetes/operator/automatic/)에 [Kubernetes용 OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)를 우선 사용하기를 권장한다. 여기에는 다음이 포함된다.

- OpenTelemetry Operator 설치.
- SDK와 계측을 구성하는 데 필요한 `Instrumentation` CR 생성.
- 개별 파드 또는 네임스페이스(네임스페이스의 모든 파드를 계측하려면)에 어노테이션 추가.

OpenTelemetry Operator를 배포할 수 없거나 호환되지 않으면, 애플리케이션 소유자가 OpenTelemetry SDK와 계측 라이브러리를 쉽게 구성할 수 있는 빌드 시점 리소스를 제공하기를 권장한다. 두 가지 주요 모델로 구현할 수 있다.

- [제로 코드 계측](/docs/zero-code/)을 지원하는 언어는, 계측 에이전트/라이브러리를 내려받고, 기본 구성을 제공하고, 결과 컨테이너 이미지의 기본 `CMD`가 이 설정을 사용하도록 구성하는 베이스 컨테이너 이미지를 제공하기를 권장한다.
- 제로 코드 계측을 지원하지 않는 언어는, OpenTelemetry SDK와 계측 라이브러리 구성을 프로그래밍 방식으로 처리하고, 라이브러리 사용자가 필요에 따라 구성을 확장할 수 있는 훅을 제공하는 공유 [언어별 라이브러리](/docs/languages/)를 제공하기를 권장한다.

operator를 사용하지 않는 이 모델에서는 애플리케이션 소유자가 코드베이스에서 이 베이스 컨테이너 이미지나 공유 라이브러리를 사용할 책임을 진다. 처음에는 자동으로 연결되는 계측보다 노력이 더 들 수 있지만, 플랫폼 팀이 내부 라이브러리의 마이너 버전 업만으로 단계적 업그레이드나 구성 변경을 관리할 수 있어, 애플리케이션 소유자는 코드를 더 바꿀 필요가 없다.

베이스 컨테이너 이미지나 내부 라이브러리에서 중앙 구성을 관리할 때, 언어가 지원하면 [선언적 구성](/docs/languages/sdk-configuration/declarative-configuration/) 사용으로 표준화하기를 권장한다. 아직 모든 언어가 완전히 지원하지는 않지만, 이 YAML 기반 구성 모델은 SDK와 계측 구성에 일관성을 제공한다.

<a id="action-2"></a>

### 2. 확장 가능한 애플리케이션 수준 기본 구성에 조직 표준 포함하기

**구현하는 지침:** [1](#guideline-1), [2](#guideline-2), [4](#guideline-4)

[작업 1](#action-1)에서 구성을 어떻게 전달하든, 플랫폼 팀이 제공하는 구성에 다음 최소 기본 구성을 포함하기를 권장한다.

- **익스포터:** 가장 적합한 컬렉터(예: 같은 클러스터의 로컬 게이트웨이)로 내보내도록 구성한 OTLP HTTP/protobuf(기본값) 또는 OTLP gRPC. 표준 Kubernetes 서비스에서 OTLP gRPC를 사용할 때의 부작용은 [부록 2](#appendix-2)와 [작업 3](#action-3)을 참고한다.
  - **참고:** 백엔드/SaaS 엔드포인트나 API 키는 컬렉터 게이트웨이에서 처리하기를 권장하므로, 애플리케이션 수준 구성에 포함해서는 안 된다.
- **전파자:** 분산 트레이스가 서비스 경계에서 끊기지 않도록 W3C Trace Context(`tracecontext`)를 사용한다. 필요하면 레거시 형식을 보조 옵션으로 포함한다(Propagators API는 구성한 순서대로 우선순위를 둔다).
- **리소스 감지기:** 수동 입력 없이 일관성을 확보하도록 기반 인프라(예: 클라우드 제공업체, Kubernetes, OS, 컨테이너)를 위한 자동 감지기.
- **계측 라이브러리**: 최소한의 계측 라이브러리 집합이 기본으로 구성되게 한다. 자동 계측을 사용하는 경우, 플랫폼 팀은 모든 계측 라이브러리를 기본으로 활성화해서는 안 되며, 환경에 가장 중요한 것을 신중히 선택하고 클라이언트 및 서버 계측(예: gRPC, HTTP, 메시징, 데이터베이스)을 우선한다.
- **프로세서, 리더, 뷰**: 사용하는 백엔드에 특화된 설정(예: 집계 시간성, 내보내기 주기, 속성 한도)이나 조직 전체 표준(예: 스팬/메트릭 속성).
  - **참고:** 언어 구현에 따라 OTLP 익스포터는 HTTP `429`, `503`, 또는 선택적 `RetryInfo`가 있는 gRPC `UNAVAILABLE` 같은 재시도 가능한 오류를 받으면 재시도할 수 있다. 그러나 이 익스포터는 전송 큐 면에서 컬렉터와 같은 기능이 없으며, 실패하면 데이터 배치를 버린다. 플랫폼 팀은 이 버퍼 크기의 합리적인 기본값을 관리하고, 텔레메트리를 최대한 빠르고 안정적으로 애플리케이션 프로세스 밖으로 옮기도록 로컬 컬렉터(예: 클러스터 로컬 게이트웨이)로 내보내기를 우선해야 한다. 애플리케이션 소유자는 [SDK 텔레메트리](/docs/specs/semconv/otel/sdk-metrics/)를 사용할 수 있으면 모니터링하고 그에 맞게 대응해야 한다.

- **조직별 리소스 속성:** 라우팅, 과금, 소유 관계에 중요한 표준 규칙. 최소한 다음을 권장한다.
  - `service.name`: 이상적으로는 기존 환경 변수나 CI/CD 도구가 주입한 레이블에서 추출한다.
  - `service.version`: 블루/그린 배포나 점진적 롤아웃 중에 텔레메트리 소스를 식별한다.
  - `service.namespace` 또는 `service.owner`: 리소스 소유 관계.
  - `deployment.environment.name`(예: `production`, `staging`).
  - 애플리케이션 배포 템플릿 전반에서 표준화한, Kubernetes [Downward API](https://kubernetes.io/docs/concepts/workloads/pods/downward-api/)(즉, `valueFrom.fieldRef.fieldPath`)를 통해 환경 변수로 주입하는 기타 속성.

플랫폼 팀은 애플리케이션 소유자가 이 기본 구성을 재정의하고 확장할 방법을 제공해야 한다. 그 메커니즘은 OTel 구성 제공을 위해 [작업 1](#action-1)에서 정한 방법에 따라 다르다. 가능한 옵션은 [부록 3](#appendix-3)에 정리되어 있다

<a id="action-3"></a>

### 3. OpenTelemetry Operator 또는 Helm 차트로 컬렉터 게이트웨이 배포하기

**구현하는 지침:** [3](#guideline-3)

중앙 게이트웨이 계층을 배포할 때 플랫폼 팀은 [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/) 또는 공식 [OpenTelemetry Helm 차트](/docs/platforms/kubernetes/helm/) 중 하나로 표준화해야 한다. 둘 다 GitOps 워크플로를 지원하지만, 엔터프라이즈 워크로드에서는 각각 고려해야 할 아키텍처 사항이 있다.

- **OpenTelemetry Operator**: 애플리케이션 자동 계측([작업 1](#action-1))에 이미 Operator를 사용한다면 이상적이다. `OpenTelemetryCollector` CR을 생성하고 (요구 사항에 따라) `mode: deployment` 또는 `mode: statefulset`을 설정해 게이트웨이를 배포할 수 있다. Operator는 Kubernetes 상용구의 상당 부분을 추상화한다. 오토스케일링 활성화 방법은 Operator [문서](/docs/platforms/kubernetes/operator/horizontal-pod-autoscaling/)를 참고한다.
- **공식 Helm 차트**: 인프라 팀이 CRD에 의존하지 않고 네이티브 Kubernetes 매니페스트를 세밀하게 제어(예: 특정 `Ingress` 구성, `PodDisruptionBudgets`, 복잡한 어피니티 규칙)하기를 선호한다면 더 나은 선택이다.

어떤 배포 도구를 선택하든 게이트웨이 계층은 핵심 지점이며, 소유자는 처음부터 복원력이 구성되게 해야 한다.

- **[memory_limiter](https://github.com/open-telemetry/opentelemetry-collector/tree/main/processor/memorylimiterprocessor/README.md) 구성**: 모든 컬렉터 파이프라인의 첫 번째
  프로세서로 구성하면, 메모리 사용량이 설정한 임계값에 도달했을 때 컬렉터가 데이터를
  버리거나 백프레셔를 걸도록 강제해 대규모 텔레메트리 급증 중의
  Out-of-Memory(OOM) 충돌을 막는다.
  [가이드라인 3](#guideline-3)에서 설명한 대로 시그널마다 서로 다른
  `memory_limiter` 프로세서가 필요할 수 있다.
- **[otlp](https://github.com/open-telemetry/opentelemetry-collector/tree/main/exporter/otlpexporter/README.md) 또는 [otlp_http](https://github.com/open-telemetry/opentelemetry-collector/blob/main/exporter/otlphttpexporter/README.md) 익스포터 구성:** 큐와
  재시도 설정이 안정성과 리소스 소비에 대한 기대치에 맞는지 확인하고,
  데이터를 버리기 전에 일시적인 백엔드 장애를 처리하게 한다. 특히
  효율적인 네트워크 전송과 백프레셔 전파를 가능하게 하는 `batch`,
  큐(영속 큐 또는 인메모리 큐)가 가득 찼을 때 컬렉터가 데이터를 버릴지
  공간이 생길 때까지 기다릴지를 제어하는 `block_on_overflow` 같은
  `sending_queue` 옵션을 검토한다.
- **[file_storage](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/extension/storage/filestorage/README.md) 익스텐션 검토**: 옵저버빌리티 백엔드 서비스가 장시간
  중단될 때 데이터가 버려지는 것이 업무 운영에 치명적이라면, OTLP
  익스포터의 `sending_queue.storage`를 [file_storage](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/extension/storage/filestorage/README.md) 익스텐션과 함께 구성하는 것을
  검토한다. 이 익스텐션을 구성하면 백엔드를 사용할 수 없거나 내보내기에 속도
  제한이 걸릴 때 컬렉터가 데이터를 디스크에 버퍼링하고 자동으로 재시도해 데이터
  손실을 막는다. `file_storage` 익스텐션 배포 시 참고 사항은
  [부록 4](#appendix-4)를 본다.
- **gRPC 로드 밸런싱**: OTLP/gRPC는 매우 효율적일 수 있지만, 쿠버네티스의
  표준 서비스 라우팅에서는 비효율적이 될 수 있다. gRPC 로드 밸런싱을 구현하려면
  [부록 2](#appendix-2)를 보거나, OTLP/HTTP(대부분의 SDK 기본값)를
  검토한다.
- **메모리와 내부 텔레메트리 기준 스케일:** 쿠버네티스 Horizontal
  Pod Autoscaler(HPA)를 사용자 정의 메트릭과 함께 활용한다([조치 5](#action-5) 참고).
  메모리 사용률, 활성 연결 수, 파이프라인 큐 깊이를 기준으로 게이트웨이
  레플리카를 스케일하도록 클러스터를 구성한다.
- **코드형 구성(configuration as code)**: Helm 값이나 Operator CR을 중앙 Git
  리포지터리에 저장하고 ArgoCD나 Flux 같은 도구로 배포한다. 이렇게 하면
  감사 추적이 남고 단계적 롤아웃과 즉시 롤백이 가능하다.

<a id="action-4"></a>

### 4. 효율적인 텔레메트리 볼륨을 위한 컬렉터 프로세서 구성

**구현하는 가이드라인:** [4](#guideline-4)

텔레메트리를 인프라 컨텍스트로 보강하고, 가치가 낮은 텔레메트리 데이터의
전송·수집 비용을 줄이며, 데이터가 사내 네트워크를 벗어나기 전에 규정 준수를
강제하려면, 플랫폼 팀은 컬렉터 게이트웨이의 파이프라인에서 다음 처리 단계를
(순서대로) 실행하도록 구성하는 것을 검토해야 한다.

- [**k8s_attributes**](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/k8sattributesprocessor/README.md) **프로세서:** 일부 쿠버네티스 리소스 정보(파드 ID나
  네임스페이스 이름 등)는 애플리케이션 수준에서 덧붙일 수 있지만([조치 2](#action-2)
  참고), 플랫폼 팀은 관리 대상이 아닌 워크로드에도 100% 준수를 보장해야 한다.
  여기에는 Downward API로 얻을 수 없는 필드도 포함된다. 들어오는 연결의 파드 IP를
  기준으로 `k8s.deployment.name`, `k8s.statefulset.name` 같은 속성을 추출해
  덧붙이도록 이 프로세서를 구성한다. `k8s_attributes` 프로세서를 사용할 때
  고려할 사항은 [부록 5](#appendix-5)를 본다.
- **데이터를 필터링하고 변환하는 프로세서:** 컬렉터로 보내기 전에 SDK 수준에서
  이 설정을 적용하지 못한 애플리케이션을 위한 대비책으로, [attributes](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/attributesprocessor/README.md), [filter](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/filterprocessor/README.md),
  [redaction](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/redactionprocessor/README.md), [resource](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/resourceprocessor/README.md), [transform](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/transformprocessor/README.md) 같은 프로세서를 사용해 다음 규칙을 정의한다.
  - 일상적인 엔드포인트(`/health`, `/metrics`, `/ready`)의 단일 스팬 트레이스와
    액세스 로그, 또는 조치할 일이 없는 디버그 로그(`level=DEBUG` 또는
    `level=TRACE`)를 버린다.
  - 노이즈가 많은 특정 속성(예: `process.command_line`)을 제거한다. CI/CD
    파이프라인에 이런 속성이 있는 쿠버네티스 환경에서는 유용성이 낮을 수
    있다.
  - 그 밖에 가치가 낮고 노이즈가 많은 텔레메트리를 제거하는 처리를 한다.
- [**tail_sampling**](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor/README.md) **프로세서:** 엄격한 보존 정책을 정의한다. 예를 들어
  오류가 있거나 지연 시간 임계값을 넘는 트레이스는 100% 보존하고, 정상 지속
  시간으로 성공한 요청은 작은 기준 비율(예: 5%)만 보존한다.
  [가이드라인 4](#guideline-4)에 설명한 대로 이 방식에는 컬렉터 두 계층이
  필요하며, 첫 번째 계층에서 [load_balancing](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter/README.md) 익스포터를 사용해 Trace ID를
  기준으로 트레이스를 두 번째 계층으로 라우팅한다. 로드 밸런싱 내보내기에 대한
  자세한 내용은 [문서](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter/README.md)를 본다.

이 목록이 전부는 아니다. OpenTelemetry 컬렉터에는 조직이 텔레메트리 데이터에서
더 많은 가치를 끌어낼 수 있는 [프로세서](/docs/collector/components/processor/)와 [커넥터](/docs/collector/components/connector/)가 많이
있다.

<a id="action-5"></a>

### 5. 안정성 요구사항을 보장하기 위한 SDK와 컬렉터 모니터링

**구현하는 가이드라인:** [2](#guideline-2), [3](#guideline-3)

OpenTelemetry SDK와 컬렉터는 동작 중인 컴포넌트의 내부 상태를 설명하는 표준
텔레메트리를 내보낸다. 애플리케이션 소유자와 플랫폼 팀은 이 텔레메트리가
안정적으로 생성되고, 모니터링되며, 필요에 따라 조치되도록 해야 한다.

텔레메트리가 애플리케이션 프로세스를 벗어나기도 전에 발생하는 데이터
손실(예: SDK 내부 큐가 가득 차는 경우)을 식별하고 모니터링하려면 다음을
권장한다.

- 언어 생태계가 지원하는 경우(예: Java는 `opentelemetry-sdk` 계측
  라이브러리, Go는 `sdk/metric` 패키지) SDK 자체 메트릭을 활성화해 내부 큐
  용량, 버려진 스팬, 익스포터 지연 시간을 노출한다.
  SDK가 생성해야 하는 텔레메트리는 [OpenTelemetry SDK 시맨틱 컨벤션](/docs/specs/semconv/otel/)에
  정의되어 있지만, 지원 수준은 언어마다 다르다.
- 내부 텔레메트리용 SDK 메트릭을 기본 지원하지 않는 언어도 다른 방식으로
  내부 진단을 지원할 수 있다(예: .NET의 `EventSource`, Java의
  `java.util.logging`, Node.js의 `diag`). 사용자는 각 구현체를 참고해 필요와
  로그 상세 레벨에 맞게 구성해야 한다.

집계·처리 계층의 상태를 모니터링하려면 플랫폼 팀이 내부
[컬렉터 텔레메트리](/docs/collector/internal-telemetry/)를 적극적으로 수집하고 알림을 설정해야 한다. 다음
단계를 따르기를 권장한다.

- **OTLP로 내부 텔레메트리 내보내기:** 전사 표준에 따라 내부 메트릭을 OTLP로
  옵저버빌리티 백엔드에 내보내도록 `service.telemetry` 블록을 구성한다. 이
  메트릭은 모니터링뿐 아니라 오토스케일링 판단의 데이터 소스로도 사용해야
  한다([조치 3](#action-3) 참고). 이 OTLP 구성은 컬렉터 파이프라인에 설정한
  OTLP 익스포터와는 별개라는 점에 유의한다.
- **모니터링과 문제 해결:** 컬렉터 문서의 [모니터링](/docs/collector/internal-telemetry/) 및
  [문제 해결](/docs/collector/troubleshooting/) 절에 있는 조언을 따르고, 개별 레플리카에서 데이터가
  버려지기 전에 리소스 고갈과 수신·내보내기 실패를 감지할 수 있도록 필요한
  높은 우선순위의 알림을 만든다.

<a id="reference-implementations"></a>

## 참조 구현

- [Adobe: 대규모에서도 단순하게 설계한 OpenTelemetry 파이프라인](/docs/guidance/reference-implementations/adobe/)
- [Mastodon: 작은 팀이 프로덕션에서 OpenTelemetry 컬렉터
  운영하기](/docs/guidance/reference-implementations/mastodon/)
- [Skyscanner: 프로덕션 클러스터 24개에 걸친 OpenTelemetry 컬렉터
  관리](/docs/guidance/reference-implementations/skyscanner/)

<a id="appendix"></a>

## 부록

<a id="appendix-1"></a>

### 1. 분산 트레이스 샘플링 기법

크게 보면 샘플링은 주로 서로 다른 두 계층에서 구성할 수 있다.

- **SDK:** SDK 수준에서 구성하는 헤드 샘플링은 샘플링되지 않은 트레이스를
  애플리케이션이 기록하거나 내보내지 않으므로 컴퓨팅 리소스를 효율적으로
  사용한다. 하지만 샘플링 결정을 스팬 생성 시점에 내려야 하므로 보통 확률적
  샘플링이 되며, 중요한 트레이스(예: 오류가 있는 트레이스)를 놓칠 수
  있다.
- **컬렉터**: 컬렉터는 두 가지 주요 샘플링 기법을 지원한다.
  - [_확률적_](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/probabilisticsamplerprocessor/README.md) _샘플링:_ 어느 컬렉터 계층에서나 구성할 수 있으며, 같은
    트레이스에 같은 알고리즘과 시드를 사용하는 한 컬렉터 간 조율이
    필요 없다.
  - [_테일_](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor/README.md) _샘플링:_ 하나의 컬렉터 레플리카가 결정을 내리기 전에 해당
    트레이스의 모든 스팬을 메모리에 저장해야 한다. 프로덕션 환경에서는 단일
    레플리카 배포를 권장하지 않으므로, 이 모델에는 보통 trace ID에 따라
    스팬을 [로드 밸런싱](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/exporter/loadbalancingexporter/README.md)하는 컬렉터 계층 하나와 샘플링을 수행하는 또 하나의
    계층이 필요하다.

테일 샘플링은 운영하고 유지하는 데 더 많은 리소스가 든다. 대신 서비스 운영에
중요한 트레이스만 효율적으로 저장할 수 있도록 샘플링 정책을 더 풍부하게 정의할
수 있다. 예를 들어 지속 시간이 특정 임계값보다 긴 트레이스나, 트레이스 내
어느 스팬에든 오류가 있는 트레이스를 저장할 수 있다.

:::note[도움을 기다립니다]
분산 트레이스 샘플링은 모든 계층에 걸친 샘플링 아키텍처를 설계해야 하는, 그
자체로 복잡한 주제다. 이러한 과제는 이 블루프린트의 범위를 벗어나며 별도의
블루프린트에서 다룰 수 있다. 기여에 관심이 있다면
[가이드](/docs/guidance/)를 참고한다.
:::

<a id="appendix-2"></a>

### 2. gRPC 로드 밸런싱

gRPC는 HTTP/2를 기반으로 하며, 오래 유지되는 단일 TCP 연결 위에서 많은 요청을
다중화한다. 표준 쿠버네티스 서비스는 `kube-proxy`를 사용해 4계층(TCP)에서
동작하므로 개별 *요청*이 아니라 *연결*을 분산한다. SDK나 로컬 컬렉터, 또는
애플리케이션이 표준 쿠버네티스 서비스를 통해 게이트웨이에 연결하면 TCP 연결
하나를 맺고 무기한 유지한다. 그 결과 해당 에이전트의 텔레메트리 100%가 게이트웨이
파드 하나로 흘러간다.

처리량이 많은 환경에서는 새로 스케일한 파드가 트래픽을 받지 못해 특정
게이트웨이 레플리카에 핫스팟이 생긴다. 이는 수평 파드 오토스케일링의 효과를
떨어뜨리고, 오래 실행된 파드의 리소스가 고갈될 위험을 만든다.

텔레메트리를 고르게 분산하려면 플랫폼 팀은 다음 세 가지 패턴 중 하나를
검토해야 한다.

<a id="client-side-load-balancing"></a>

#### 클라이언트 측 로드 밸런싱

OTLP gRPC 익스포터는 클라이언트 측에서 로드 밸런싱을 할 수 있다. 쿠버네티스
DNS에 질의해 사용 가능한 모든 게이트웨이 파드의 IP를 찾고, 라운드 로빈 방식으로
요청을 분산한다.

이를 위해서는 DNS 질의가 단일 가상 IP가 아니라 파드 IP 목록을 반환하도록
게이트웨이 계층을 Headless 서비스와 함께 배포해야 한다.

- **OpenTelemetry Operator:** `OpenTelemetryCollector` CR을 `statefulset`
  모드로 배포하면 Operator가 `{collector-name}-collector-headless.{namespace}.svc.cluster.local`이라는
  headless 서비스를 자동으로 생성한다. `deployment`로 배포하면
  `ClusterIP: None`인 headless 쿠버네티스 서비스를 직접
  만들어야 한다.
- **Helm 차트:** 게이트웨이를 배포할 때 `service.clusterIP: None`을 설정한다.

보내는 쪽 OTLP 익스포터는 DNS 리졸버와 라운드 로빈 밸런서를 사용하도록
구성해야 한다. 컬렉터에서 OTLP 익스포터를 구성할 때(예: 로컬 컬렉터에서
게이트웨이로)는 다음과 같다.

- <strong>`endpoint`</strong>는 gRPC 클라이언트가 지속적으로 DNS를 조회하도록 반드시
  `dns:///`로 시작해야 한다.
- <strong>`balancer_name`</strong>은 `round_robin`으로 설정해야 한다(`v0.105.0`부터
  컬렉터의 기본값).

클라이언트 SDK마다 gRPC 클라이언트를 구성하는 방법이 다를 수 있다. 클라이언트 측
gRPC 로드 밸런싱을 구성하려면 각 클라이언트 구현체를 참고한다.

<a id="layer-7-proxy-service-mesh"></a>

#### 7계층 프록시 / 서비스 메시

이 방식에서는 OTLP gRPC 익스포터와 게이트웨이 계층 사이에 HTTP/2를 인식하는
7계층 프록시를 둔다. 프록시는 7계층에서 동작하므로 HTTP/2 프레임을 이해한다.
오래 유지되는 단일 TCP 연결을 받아 개별 gRPC 요청을 검사하고, 모든 백엔드
게이트웨이 파드에 고르게 분산한다.

**구현 방법:**

- **서비스 메시(예: Istio, Linkerd):** 클러스터에 이미 서비스 메시가 있으면
  gRPC 로드 밸런싱이 자동으로 처리된다. 메시 사이드카(또는 이에 해당하는
  것)가 엣지 에이전트의 송신 트래픽을 가로채 게이트웨이 파드에 분산한다.
- **독립 프록시(예: Envoy, NGINX):** 게이트웨이 계층 바로 앞에
  (`grpc_pass`용으로 구성한) Envoy 또는 NGINX 프록시를 배포한다. 엣지
  에이전트는 프록시의 쿠버네티스 서비스를 가리키고, 프록시가 게이트웨이로 가는
  트래픽을 분산한다.
- **인그레스 컨트롤러:** SDK나 로컬 컬렉터가 클러스터 외부에서(또는 클러스터
  간에) 텔레메트리를 보낸다면, 인그레스 컨트롤러(예: NGINX Ingress, Traefik,
  AWS ALB)가 gRPC와 HTTP/2 백엔드 라우팅을 지원하도록 명시적으로 구성되어
  있는지 확인한다.

<a id="server-side-connection-recycling"></a>

#### 서버 측 연결 재순환

마지막으로, `keepalive.server_parameters.max_connection_age`를 사용해 게이트웨이
OTLP gRPC 리시버가 오래 유지된 연결을 정해진 시간이 지나면 닫도록 구성할 수
있다. 연결이 이 수명에 도달하면 서버가 `GoAway` 프레임을 보내 클라이언트가 다시
연결하도록 강제한다. 다시 연결할 때 표준 쿠버네티스 서비스 라우팅이 클라이언트를
사용 가능한 게이트웨이 파드에 재분배한다.

이 방법은 클라이언트 측 변경이 전혀 필요 없고 게이트웨이 리시버 구성만
수정하면 된다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        keepalive:
          server_parameters:
            max_connection_age: 60s
            max_connection_age_grace: 10s
```

이 방식은 요청별 분산보다 덜 정밀하고(트래픽은 요청마다가 아니라 다시 연결할
때만 재분배된다), 새로 스케일한 파드는 기존 연결이 만료될 때까지 트래픽을 받지
못한다. 하지만 headless 서비스, DNS 리졸버, L7 프록시가 필요 없어 가장 간단한
선택지다.

#### 권장 사항

조직에서 이미 서비스 메시를 운영한다면 L7 프록시 방식은 OpenTelemetry 쪽에
아무 구성도 필요 없다. 서비스 메시가 없고 트래픽이 같은 클러스터 안에 머문다면
클라이언트 측 로드 밸런싱이 가장 정밀하게 분산한다. 둘 다 사용할 수 없을 때는
서버 측 연결 재순환이 가장 간단한 출발점이다. 또는 운영자가 수신 백엔드를 제어할
수 없는 경우(예: 공용 인터넷으로 라우팅되는 연결)를 포함해, HTTP/1.1이나 수명이
짧은 HTTP/2 연결로 동작하여 같은 고정 현상이 생기지 않는 OTLP/HTTP 사용을
검토한다([조치 2](#action-2) 참고).

<a id="appendix-3"></a>

### 3. SDK 구성 재정의

OTel 구성을 제공하기 위해 [조치 1](#action-1)에서 정한 방법에 따라, 플랫폼 팀은
개발자가 기준 구성을 어떻게 상속받고 어떻게 확장할 수 있는지 정확히 문서화해야
한다.

- **OpenTelemetry Operator**: 플랫폼 팀이 클러스터에 중앙 `Instrumentation`
  CR을 프로비저닝한다. 애플리케이션 소유자는 파드/네임스페이스 어노테이션으로
  참여하거나 제외할 수 있다.
  - _기본 재정의:_ 애플리케이션 소유자는 표준 [환경 변수](/docs/specs/otel/configuration/sdk-environment-variables/)를 파드 스펙에
    직접 주입해 특정 기준 속성을 재정의할 수 있다. 언어별 환경 변수 지원
    현황은 [준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md#environment-variables)에 자세히 나와
    있다. 또한 일부 언어 구현체(예: [Java](/docs/zero-code/java/agent/configuration/))는 라이브러리별 환경
    변수로 계측 라이브러리를 구성할 수 있다.
  - _복잡한 재정의:_ 팀이 `Instrumentation` CR 자체를 수정해야 한다면(예:
    사용자 정의 샘플러나 특정 자동 계측 라이브러리 추가) 플랫폼 팀이 Helm이나
    Kustomize로 CR을 관리해야 한다. 이렇게 하면 플랫폼은 기본 템플릿을
    유지하고, 애플리케이션 소유자는 클러스터에 배포하기 전에 병합되는 로컬
    재정의나 값 파일을 제공할 수 있다.
- **베이스 컨테이너 이미지**: 위와 비슷하게, 팀은 베이스 이미지에 설정된
  기본값을 덮어쓰는 환경 변수로 특정 항목을 재정의할 수 있다.
- **내부 라이브러리:** 내부 공유 라이브러리는 필요에 따라 사용자가 표준 구성
  블록을 전달할 수 있는 훅(hook)을 제공해야 한다. 예를 들어 JavaScript에서
  Node SDK를 설정하는 래퍼 라이브러리는 사용자가 `resource`나
  `traceExporter` 같은 표준 [NodeSDKConfiguration](https://github.com/open-telemetry/opentelemetry-js/blob/main/experimental/packages/opentelemetry-sdk-node/src/types.ts) 구성을 제공할 수 있게
  해야 한다.
- **선언적 구성**: 플랫폼 팀은 파일 기반 구성의 환경 변수 보간 기능을 활용해
  애플리케이션 소유자가 설정한 로컬 환경 변수를 기본 YAML 파일이 읽게 할 수
  있다. 또는 파일 기반 구성 표준이 성숙하면 구성 병합을 사용해 개발자가 제공한
  `custom-otel.yaml`을 플랫폼의 `base-otel.yaml`과 섞을 수 있다.

<a id="appendix-4"></a>

### 4. `file_storage` 익스텐션 배포 참고 사항

[file_storage](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/extension/storage/filestorage/README.md) 익스텐션과 OTLP 익스포터의
`sending_queue.storage`를 사용하면 완전성 보장이 더해지지만, 상태 비저장
배포에서 벗어나게 되어 게이트웨이를 `PersistentVolumeClaims`가 있는
`StatefulSet`으로 배포해야 한다. OTLP 익스포터 설정과 마찬가지로 운영자는
데이터(이 경우 오래되었을 수 있는 데이터)를 버리는 일의 심각성과 유지보수 수고 및
지원 비용(예: 디스크 압박 관리, 볼륨 크기 조정 등) 사이의 절충을 따져야
한다.

또한 영속 큐를 활성화하면 다운스트림 클라이언트로의 백프레셔 전파가 늦어진다.
메모리 압박이 쌓이기 전에 데이터가 디스크에 버퍼링되므로 `memory_limiter`가
조기에 백프레셔를 걸지 않는다. 영속 큐가 가득 차면 파이프라인이 블록되고 리시버는
클라이언트에 재시도 가능한 오류(예: `429`)를 반환해 백프레셔를 알린다.

운영자는 이에 맞춰 영속 큐의 크기를 정하고 디스크 사용량을 모니터링해야 한다.

<a id="appendix-5"></a>

### 5. `k8s_attributes` 프로세서 배포 참고 사항

텔레메트리를 내보내는 파드와 이를 처리하는 컬렉터 사이에 프록시가 있다면,
게이트웨이가 프록시의 IP가 아니라 애플리케이션의 원래 파드 IP를 볼 수 있도록
프록시에서 패스스루 모드를 활성화한다. 또는 OTel SDK를 구성할 때 Downward
API로 얻을 수 있는 필드(예: `k8s.pod.uid`)를 리소스 속성으로 주입하고, 들어오는
리소스 속성을 특정 파드와 매칭하도록 `k8s_attributes`의 파드 연관 규칙을
구성한다.

`k8s_attributes` 프로세서를 사용할 때는 컬렉터가 사용하는 `ServiceAccount`에
추출하려는 속성에 해당하는 쿠버네티스 리소스의 RBAC `get`, `watch`, `list`
권한을 부여해야 한다. 예를 들어 `k8s.deployment.name`과
`k8s.deployment.uid`에는 `deployments` 권한이 필요하다. 하나라도 빠지면
컬렉터는 영향받는 속성의 보강을 아무 알림 없이 건너뛴다.

마지막으로, 게이트웨이에서 이 프로세서를 실행하면 각 컬렉터의 메모리 사용률이
클러스터 크기에 비례해 높아진다. `k8s_attributes` 프로세서는 클러스터의
오브젝트와 관련된 메타데이터를 메모리에 보관하며, 캐시할 오브젝트가 많을수록
컬렉터가 더 많은 메모리를 소비한다.

게이트웨이로 실행하면 컬렉터 디플로이먼트(Deployment) 또는
스테이트풀셋(StatefulSet)의 각 파드가 클러스터 전체의 메타데이터를 모두 기억해야
한다(데몬셋(DaemonSet)으로 실행하면 파드는 자기 노드의 메타데이터만 알면 된다).
[배포 및 스케일링 고려 사항](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/main/processor/k8sattributesprocessor/README.md#production-deployment-guide)은
컴포넌트 문서에 자세히 나와 있다.
