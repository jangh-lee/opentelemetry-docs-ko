---
title: 계측 구성
sidebar:
  label: 계측 구성
---

이 페이지는 여러 계측에 한꺼번에 적용되는 공통 설정을 설명한다.

## 피어 서비스 이름

[피어 서비스 이름](/docs/specs/semconv/general/attributes/#general-remote-service-attributes)은 연결 대상인 원격 서비스의 이름이다. 로컬 서비스의 [리소스](/docs/specs/semconv/resource/#service)에 있는 `service.name`에 해당한다.

- 시스템 속성: `otel.instrumentation.common.peer-service-mapping`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_PEER_SERVICE_MAPPING`

호스트 이름이나 IP 주소를 피어 서비스에 매핑하는 데 사용하며, `<host_or_ip>=<user_assigned_name>` 쌍을 쉼표로 구분한 목록이다. 호스트나 IP 주소가 매핑과 일치하는 스팬에 피어 서비스가 속성으로 추가된다.

예를 들어 다음과 같이 설정한다고 하자.

```text
1.2.3.4=cats-service,dogs-abcdef123.serverlessapis.com=dogs-api
```

그러면 `1.2.3.4`로 보내는 요청의 `peer.service` 속성은 `cats-service`가 되고, `dogs-abcdef123.serverlessapis.com`으로 보내는 요청의 속성은 `dogs-api`가 된다.

Java 에이전트 `1.31.0` 버전부터는 포트와 경로를 지정해 `peer.service`를 정의할 수 있다.

예를 들어 다음과 같이 설정한다고 하자.

```text
1.2.3.4:443=cats-service,dogs-abcdef123.serverlessapis.com:80/api=dogs-api
```

그러면 `1.2.3.4`로 보내는 요청에는 `peer.service` 속성 재정의가 적용되지 않는다. 반면 `1.2.3.4:443`의 `peer.service`는 `cats-service`가 되고, `dogs-abcdef123.serverlessapis.com:80/api/v1`로 보내는 요청의 속성은 `dogs-api`가 된다.

## DB 문장 정제

에이전트는 `db.statement` 시맨틱 속성을 설정하기 전에 모든 데이터베이스 쿼리/문장을 정제한다. 쿼리 문자열의 모든 값(문자열, 숫자)은 물음표(`?`)로 바뀐다.

참고: JDBC 바인드 파라미터는 `db.statement`에 수집되지 않는다. 바인드 파라미터를 수집하려면 [관련 이슈](https://github.com/open-telemetry/opentelemetry-java-instrumentation/issues/7413)를 참고한다.

예시:

- SQL 쿼리 `SELECT a from b where password="secret"`은 내보낸 스팬에
  `SELECT a from b where password=?`로 나타난다.
- Redis 명령 `HSET map password "secret"`은 내보낸 스팬에
  `HSET map password ?`로 나타난다.

이 동작은 모든 데이터베이스 계측에서 기본으로 켜져 있다.

:::caution[⚠️ 이 기능은 비활성화하지 않는 것이 좋다.]
비활성화하면 개인 식별 정보(PII)나 보안 자격 증명을 포함한 민감한 정보가 애플리케이션 경계 밖으로 유출될 수 있다.
:::

비활성화하려면 다음 속성을 사용한다.

- 시스템 속성: `otel.instrumentation.common.db-statement-sanitizer.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_DB_STATEMENT_SANITIZER_ENABLED`
- 기본값: `true`

DB 문장 정제를 활성화한다.

## 메시징 계측에서 컨슈머 메시지 수신 텔레메트리 수집

메시징 계측에서 컨슈머 메시지 수신 텔레메트리를 수집하도록 에이전트를 구성할 수 있다. 활성화하려면 다음 속성을 사용한다.

- 시스템 속성: `otel.instrumentation.messaging.experimental.receive-telemetry.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_MESSAGING_EXPERIMENTAL_RECEIVE_TELEMETRY_ENABLED`
- 기본값: `false`

컨슈머 메시지 수신 텔레메트리를 활성화한다.

이 설정을 켜면 컨슈머 쪽에서 새 트레이스를 시작하며, 프로듀서 트레이스와는 스팬 링크로만 연결된다는 점에 유의한다.

> **참고**: 표에 나열한 속성/환경 변수 이름은 아직 실험적이므로 변경될 수 있다.

## enduser 속성 수집

[JavaEE/JakartaEE Servlet](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/servlet)과 [Spring Security](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/instrumentation/spring/spring-security-config-6.0) 같은 계측 라이브러리에서 [일반 신원 속성](/docs/specs/semconv/registry/enduser/)(`enduser.id`, `enduser.role`, `enduser.scope`)을 수집하도록 에이전트를 구성할 수 있다.

> **참고**: 관련 데이터가 민감하므로 이 기능은 기본으로 꺼져 있으며, 특정 속성만 선택해 활성화할 수 있다. 데이터 수집을 활성화하기 전에 각 속성이 개인정보에 미치는 영향을 신중하게 평가해야 한다.

- 시스템 속성: `otel.instrumentation.common.enduser.id.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_ENDUSER_ID_ENABLED`
- 기본값: `false`

`enduser.id` 시맨틱 속성을 수집할지 결정한다.

- 시스템 속성: `otel.instrumentation.common.enduser.role.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_ENDUSER_ROLE_ENABLED`
- 기본값: `false`

`enduser.role` 시맨틱 속성을 수집할지 결정한다.

- 시스템 속성: `otel.instrumentation.common.enduser.scope.enabled`
- 환경 변수: `OTEL_INSTRUMENTATION_COMMON_ENDUSER_SCOPE_ENABLED`
- 기본값: `false`

`enduser.scope` 시맨틱 속성을 수집할지 결정한다.

### Spring Security

Spring Security에서 사용자 정의 [granted authority 접두사](https://docs.spring.io/spring-security/reference/servlet/authorization/architecture.html#authz-authorities)를 사용하는 경우, 다음 속성으로 `enduser.*` 속성 값에서 접두사를 제거해 실제 역할과 스코프 이름을 더 잘 나타낼 수 있다.

- 시스템 속성: `otel.instrumentation.spring-security.enduser.role.granted-authority-prefix`
- 환경 변수: `OTEL_INSTRUMENTATION_SPRING_SECURITY_ENDUSER_ROLE_GRANTED_AUTHORITY_PREFIX`
- 기본값: `ROLE_`

`enduser.role` 시맨틱 속성에 수집할 역할을 식별하는 granted authority의 접두사다.

- 시스템 속성: `otel.instrumentation.spring-security.enduser.scope.granted-authority-prefix`
- 환경 변수: `OTEL_INSTRUMENTATION_SPRING_SECURITY_ENDUSER_SCOPE_GRANTED_AUTHORITY_PREFIX`
- 기본값: `SCOPE_`

`enduser.scopes` 시맨틱 속성에 수집할 스코프를 식별하는 granted authority의 접두사다.
