---
title: "Keycloak: 프로젝트 메인테이너 관점의 네이티브 OpenTelemetry 지원"
sidebar:
  label: Keycloak
---

작성: [Marcin "Perk" Stożek](https://github.com/perk)(Elastic),
[Martin Bartoš](https://github.com/mabartos)(IBM),
[Juliano Costa](https://github.com/julianocosta89)(Dash0),
[Johanna Öjeling](https://github.com/johannaojeling)(커뮤니티),
[Fabrizia Rossano](https://github.com/frossano-grafana)(Grafana Labs),
[Alexander Schwartz](https://github.com/ahus1)(IBM) | 2026년 11월 2일

이 참조 구현은 CNCF 프로젝트이자 널리 쓰이는 커뮤니티 주도 오픈 소스 IAM(Identity
and Access Management) 시스템인 [Keycloak](https://www.keycloak.org/)을 다룬다.
Keycloak은 OpenID Connect(OIDC), OAuth 2.0, SAML 같은 업계 표준 프로토콜로 사람과
비인간 사용자를 인증해 애플리케이션을 보호한다. 다른 참조 구현은 조직이
OpenTelemetry를 배포하는 방법을 설명하지만, 이 페이지는 자신이 배포하는
소프트웨어에 네이티브 OpenTelemetry 지원을 추가하는 프로젝트 메인테이너의 관점에서
작성했다.

Keycloak 팀의 [Martin Bartoš](https://github.com/mabartos)와
[Alexander Schwartz](https://github.com/ahus1)는 시스템의 프로덕션 준비 수준을
높이려 하면서 필요한 것이 모두 갖춰진("batteries-included") 옵저버빌리티 경험을
구상했다. [Quarkus](https://quarkus.io/) Java 프레임워크를 기반으로, 중요도가 높은
인증 흐름에서 사용자가 믿을 수 있는 네이티브 텔레메트리를 만드는 것이 목표였다.
하지만 매끄러운 OpenTelemetry 통합으로 가는 과정은, 메인테이너에게 그 여정이 새
시그널 구현만큼이나 아키텍처의 절충에 관한 일인 경우가 많다는 점을 드러냈다.

## 네이티브가 에이전트를 앞서는 경우: Java 세계의 교훈

가장 먼저 떠오른 방법은
[OpenTelemetry Java 에이전트](/docs/zero-code/java/agent/)였다. 시작할 때 연결해
바이트코드를 즉석에서 다시 작성함으로써 어떤 JVM 앱에도 코드 없이 트레이싱을 넣는
방법이다. 덕분에 팀은 OpenTelemetry의 기능을 빠르게 살펴볼 수 있었지만 비용이 바로
드러났다. Keycloak에서는 에이전트 때문에 거의 즉시 끝나던 시작 시간이 수십 초
늘었다. 이는 Keycloak만의 문제가 아니다. 에이전트는 애플리케이션이 로드하는 모든
클래스를 검사하고 필요하면 변환해야 하며, 에이전트 메인테이너도
[이 시작 오버헤드가 이 접근 방식에 내재한 것임을 확인했다](https://github.com/open-telemetry/opentelemetry-java-instrumentation/issues/8629).
사용자들은 시작 시간이 약 3분의 1 늘었다고 보고했다.

> Alexander Schwartz는 인터뷰에서 "OpenTelemetry Java 에이전트 덕분에 기능을 살펴볼
> 수 있었지만, Keycloak의 시작이 매우 느려졌다"고 말했다. "즉각적인 성능과 빠른
> 스케일링이 중요한, 보안에 민감한 애플리케이션에서 시작 시간에 수십 초를 더하는
> 것은 도저히 지원하고 싶지 않은 일이었다."

팀은 네이티브 Quarkus 통합으로 전환해, 필요한 텔레메트리를 유지하면서 빠른 시작을
지켰다. 비슷하게 성능에 민감한 애플리케이션의 메인테이너라면 범용 에이전트보다
네이티브 프레임워크 지원을 우선할 만하다.

## 시그널 통합: 메트릭과 트레이스

Keycloak의 옵저버빌리티 여정은 메트릭에서 시작했고, 메트릭은 곧바로 가치를 냈다.
하지만 팀은 깊이 있는 근본 원인 분석에 빠진 고리가 트레이싱이라는 것을 곧
깨달았다. 데이터베이스나 LDAP 병목이 얽힌 복잡한 흐름에서 트레이싱은 요청이 정확히
어디에서 지체되는지 짚는 데 필요한 컨텍스트를 제공했다. 이 시그널들을 연결하는
힘은 이그젬플러(exemplar)에서 가장 분명해졌다. 개발자는 메트릭 급증에서 대표
트레이스로 바로 이동할 수 있게 되었고, 99번째 백분위수 지연 시간의 문제 해결에 드는
시간이 크게 줄었다.

파편화된 아키텍처의 어려움을 돌아보며 Martin Bartoš는 이렇게 말했다.

> "밋업과 컨퍼런스에서 커뮤니티 메인테이너들로부터 파편화된 옵저버빌리티 스택을
> 설정하는 일이 몹시 혼란스럽다는 말을 자주 듣는다. Keycloak의 목표는 사용자가
> 서로 끊어진 Prometheus 엔드포인트, 별도의 트레이싱 익스텐션, 독립된 로그 수집기를
> 다루게 하지 않고, 이 경험을 하나의 네이티브 방식으로 완전히 통합하는 것이다."

## Keycloak에서 트레이싱 활성화

트레이싱은 Keycloak 자체 구성으로 활성화한다. OpenTelemetry 지원은 기본으로 켜져
있지만, 실제로 사용하려면 트레이싱 같은 컴포넌트를 하나 이상 활성화해야 한다. 다음
구성을 사용하면 Keycloak이 트레이스를 내보내기 시작한다.

```sh
bin/kc.sh start --tracing-enabled=true ...
```

또는 쿠버네티스에서 Operator로 Keycloak을 배포할 때는 다음과 같다.

```yaml
apiVersion: k8s.keycloak.org/v2alpha1
kind: Keycloak
metadata:
  name: example-kc
spec:
  telemetry:
    endpoint: http://localhost:4317 # default option
    serviceName: keycloak # default option
    protocol: grpc # default option
  tracing:
    enabled: true
```

이 기능을 설정하는 전체 가이드는 Keycloak 공식 문서의
[텔레메트리](https://www.keycloak.org/observability/telemetry)와
[트레이싱](https://www.keycloak.org/observability/tracing)을 참고한다.

![HTTP 요청, 인증 흐름, 데이터베이스 쿼리의 스팬이 있는 Keycloak 트레이스를 보여주는 Jaeger UI](../../../../../../assets/docs/guidance/reference-implementations/keycloak/jaeger-tracing.png)

_이미지 출처:
[Keycloak 트레이싱 가이드](https://www.keycloak.org/observability/tracing)._

## "신뢰"의 절충: 푸시 모델과 풀 모델

OpenTelemetry로의 전환은 데이터 신뢰에 관한 근본적인 논쟁도 드러냈다. Prometheus
같은 전통적인 풀 기반 모델은 스크레이퍼가 알려진 신뢰할 수 있는 엔드포인트에
연결하므로 신뢰도가 높다. Alexander Schwartz는 우려를 이렇게 설명했다.

> "전통적인 Prometheus 배경에서 온 나는 풀 기반 시스템의 내장 백프레셔와 신뢰할 수
> 있는 고정점을 중요하게 여긴다. 아키텍처가 열린 TCP 소켓 위의 푸시 기반
> 텔레메트리에 전적으로 의존하면 플랫폼 운영자에게 복잡한 경계 문제가 생긴다. 그
> 메트릭이 주장하는 출처 파드를 정말 검증할 수 있는가, 아니면 침해된 파드가 가짜
> 시그널로 인프라를 압도할 수 있는가?"

푸시 기반 시그널에 내장 백프레셔가 없다는 점은 메인테이너에게 여전히 핵심
우려다. 메인테이너는 옵저버빌리티 스택 자체가 부담이 될 수 있는 과부하로부터
애플리케이션 환경을 보호해야 한다.

## 교훈과 어려움

앞으로는 더 많은 표준화와 더 나은 도구가 필요하다는 요구가 분명하다. Keycloak의
경우 ID 프로바이더용 표준 [시맨틱 컨벤션](/docs/specs/semconv/)이 없어 사용자 정의
접두사에 의존해야 하며, 이는 생태계 전반의 일관성을 기대하는 사용자에게 불편을
준다.

Martin Bartoš는 비전문가에게는 진입 장벽이 여전히 높다고 강조했다.

> "대부분의 개발자는 OpenTelemetry 전문가가 아니다. 업무 규정 준수 요구사항을
> 구현하는 초심자다. 가파른 학습에서부터 길이 시작되므로, 생태계에는 명확한 모범
> 사례 안내서와 배포 전에 호환성을 깨는 변경을 막는 자동 검증 도구가 시급히
> 필요하다."

팀은 OpenTelemetry를 도입하려는 메인테이너에게
[Weaver](https://github.com/open-telemetry/weaver) 같은 더 나은 검증 도구와, 초심자가
통합 과정을 헤쳐 나가도록 돕는 포괄적인 가이드가 도움이 될 것이라고도 말했다.

## 다른 조직을 위한 조언

자기 프로젝트에 OpenTelemetry 지원을 추가하는 메인테이너에게 Keycloak 팀은 먼저
에이전트를 도입하기 전에 그 비용을 측정하라고 조언한다. Keycloak은 빠르게 시작하고
스케일해야 했고, 네이티브 프레임워크 지원이 더 잘 맞았다. 팀은 가장 먼저 효과를
내는 시그널부터 시작할 것도 권장하는데, 이들에게는 메트릭이었다. 다음 단계는
사용자가 파편화된 스택을 직접 조립하지 않아도 되도록 모든 시그널을 하나의 네이티브
구성으로 노출하는 것이다.

텔레메트리를 푸시하면 메인테이너가 보호해야 할 대상도 달라진다. 수신 측에 데이터의
출처를 검증할 방법이 필요하기 때문이다. 그리고 시맨틱 컨벤션이 아직 프로젝트의
도메인을 다루지 않는 곳에서는, 속성 이름을 신중하게 고르고 업스트림 컨벤션이 생기면
옮겨 갈 계획을 세우라고 조언한다.
