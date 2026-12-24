---
title: 컬렉터 호스팅 모범 사례
sidebar:
  label: 컬렉터 호스팅
---

OpenTelemetry(OTel) 컬렉터의 호스팅 환경을 구성할 때는 호스팅 인스턴스의 보안을 강화하는 다음 모범 사례를 고려한다.

## 데이터를 안전하게 저장

컬렉터 구성 파일에는 인증 토큰이나 TLS 인증서 같은 민감한 데이터가 포함될 수 있다. [구성 보호](/docs/security/config-best-practices/#create-secure-configurations) 모범 사례를 참고한다.

처리를 위해 텔레메트리를 저장한다면, 원시 데이터가 변조되지 않도록 해당 디렉터리의 접근을 제한한다.

## 시크릿을 안전하게 보관

쿠버네티스 [시크릿(Secret)](https://kubernetes.io/docs/concepts/configuration/secret/)은 기밀 데이터를 담는 자격 증명이다. 특권 접근을 인증하고 인가한다. 컬렉터를 쿠버네티스에 배포한다면 [권장 사례](https://kubernetes.io/docs/concepts/security/secrets-good-practices/)를 따라 클러스터의 보안을 강화한다.

## 최소 권한 원칙 적용

수집하는 데이터가 특권 위치에 있는 경우를 제외하면 컬렉터에는 특권 접근이 필요하지 않아야 한다. 예를 들어 쿠버네티스 배포에서는 시스템 로그, 애플리케이션 로그, 컨테이너 런타임 로그가 접근에 특별한 권한이 필요한 노드 볼륨에 저장되는 경우가 많다. 컬렉터가 노드에서 데몬셋으로 실행된다면, 이 로그에 접근하는 데 필요한 특정 볼륨 마운트 권한만 부여하고 그 이상은 주지 않는다. 특권 접근은 역할 기반 접근 제어(RBAC)로 구성할 수 있다. 자세한 내용은 [RBAC 모범 사례](https://kubernetes.io/docs/concepts/security/rbac-good-practices/)를 참고한다.

## 서버형 컴포넌트의 접근 제어

리시버와 익스포터 같은 일부 컬렉터 컴포넌트는 서버처럼 동작할 수 있다. 인가된 사용자로 접근을 제한하려면 다음과 같이 해야 한다.

- 예를 들어 베어러 토큰 인증 익스텐션과 기본 인증 익스텐션을 사용해 인증을 활성화한다.
- 컬렉터가 실행되는 IP를 제한한다.

## 리소스 사용량 보호

컬렉터의 [내부 텔레메트리](/docs/collector/internal-telemetry/)로 컬렉터의 성능을 모니터링한다. CPU, 메모리, 처리량 사용에 관한 메트릭을 컬렉터에서 수집하고 리소스 고갈 알림을 설정한다.

리소스 한도에 도달하면 여러 인스턴스를 부하 분산 구성으로 배포해 [컬렉터를 수평 확장](/docs/collector/scaling/)하는 것을 고려한다. 컬렉터를 확장하면 리소스 수요가 분산되고 병목이 방지된다.

배포 환경의 리소스 사용량을 보호했다면, 컬렉터 인스턴스의 [구성에도 보호 장치](/docs/security/config-best-practices/#safeguard-resource-utilization)를 적용했는지 확인한다.
