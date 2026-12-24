---
title: Spring Boot 스타터
---

OpenTelemetry로 [Spring Boot](https://spring.io/projects/spring-boot) 애플리케이션을 계측하는 방법은 두 가지다.

1. Spring Boot 애플리케이션 계측의 기본 선택은 바이트코드 계측을 사용하는
   [**OpenTelemetry Java 에이전트**](/docs/zero-code/java/agent/)다.
   - OpenTelemetry 스타터보다 **더 많은 기본 제공 계측**
2. **OpenTelemetry Spring Boot 스타터**는 다음 경우에 도움이 된다.
   - OpenTelemetry Java 에이전트가 동작하지 않는 **Spring Boot Native 이미지**
     애플리케이션
   - OpenTelemetry Java 에이전트의 **시작 오버헤드**가 요구 사항을 초과하는 경우
   - 다른 Java 모니터링 에이전트를 이미 사용하고 있어 OpenTelemetry Java
     에이전트가 그 에이전트와 함께 동작하지 않을 수 있는 경우
   - OpenTelemetry Java 에이전트에서는 동작하지 않는 **Spring Boot 구성
     파일**(`application.properties`, `application.yml`)로 OpenTelemetry Spring
     Boot 스타터를 구성하려는 경우
   - `application.yaml` 안에서 구조화된 YAML 형식을 사용하는
     **[선언적 구성](/docs/zero-code/java/spring-boot-starter/declarative-configuration/)**
