---
title: 보안
---

이 섹션에서는 OpenTelemetry 프로젝트가 취약점을 공개하고 인시던트에 대응하는 방법을 알아보고, 옵저버빌리티 데이터를 안전하게 수집하고 전송하기 위해 할 수 있는 일을 살펴본다.

## 일반 취약점 및 노출(CVE)

모든 리포지터리의 CVE는 [일반 취약점 및 노출](/docs/security/cve/)을 참고한다.

## 인시던트 대응

[커뮤니티 인시던트 대응 지침](/docs/security/security-response/)에서 취약점을 보고하는 방법이나 인시던트 대응 처리 방식을 알아본다.

## 컬렉터 보안

OpenTelemetry 컬렉터를 구성할 때는 호스팅 인프라와 컬렉터 구성 모두에 보안 모범 사례를 적용하는 것을 고려한다. 컬렉터를 안전하게 실행하면 다음에 도움이 된다.

- 개인 식별 정보(PII), 애플리케이션 고유 데이터, 네트워크 트래픽 패턴처럼 민감 정보를 담아서는 안 되지만 담을 수 있는 텔레메트리를 보호한다.
- 텔레메트리를 신뢰할 수 없게 만들고 인시던트 대응을 방해하는 데이터 변조를 방지한다.
- 데이터 개인정보 보호 및 보안 규정을 준수한다.
- 서비스 거부(DoS) 공격을 방어한다.

컬렉터 인프라를 보호하는 방법은 [호스팅 모범 사례](/docs/security/hosting-best-practices/)를 참고한다.

컬렉터를 안전하게 구성하는 방법은 [구성 모범 사례](/docs/security/config-best-practices/)를 참고한다.

컬렉터 컴포넌트 개발자는 [보안 모범 사례](https://github.com/open-telemetry/opentelemetry-collector/blob/main/docs/security-best-practices.md)를 참고한다.
