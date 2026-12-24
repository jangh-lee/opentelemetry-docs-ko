---
title: 구성
---

:::note[추가 정보]
이 페이지는 Java 에이전트에 구성을 제공하는 여러 방법을 설명한다. 구성 옵션 자체에 관한 정보는 [SDK 구성](/docs/languages/java/configuration/)을 참고한다.
:::

## 에이전트 구성

에이전트는 다음 소스 중 하나 이상에서 구성을 읽을 수 있다(우선순위가 높은 것부터 낮은 순).

- 시스템 속성
- [환경 변수](#configuring-with-environment-variables)
- [구성 파일](#configuration-file)
- [`AutoConfigurationCustomizer#addPropertiesSupplier()`](https://github.com/open-telemetry/opentelemetry-java/blob/f92e02e4caffab0d964c02a32fe305d6d6ba372e/sdk-extensions/autoconfigure-spi/src/main/java/io/opentelemetry/sdk/autoconfigure/spi/AutoConfigurationCustomizer.java#L73) 함수가 제공하는 속성. [`AutoConfigurationCustomizerProvider`](https://github.com/open-telemetry/opentelemetry-java/blob/main/sdk-extensions/autoconfigure-spi/src/main/java/io/opentelemetry/sdk/autoconfigure/spi/AutoConfigurationCustomizerProvider.java) SPI를 사용한다

<a id="configuring-with-environment-variables"></a>

## 환경 변수로 구성

특정 환경에서는 환경 변수로 설정을 구성하는 방식이 선호되는 경우가 많다. 시스템 속성으로 구성할 수 있는 설정은 모두 환경 변수로도 지정할 수 있다. 아래의 많은 설정은 두 형식의 예를 모두 제공하지만, 그렇지 않은 설정은 다음 단계로 원하는 시스템 속성에 대응하는 이름을 정한다.

- 시스템 속성 이름을 대문자로 바꾼다.
- 모든 `.`와 `-` 문자를 `_`로 바꾼다.

예를 들어 `otel.instrumentation.common.default-enabled`는 `OTEL_INSTRUMENTATION_COMMON_DEFAULT_ENABLED`가 된다.

<a id="configuration-file"></a>

## 구성 파일

다음 속성을 설정해 에이전트 구성 파일의 경로를 지정할 수 있다.

- 시스템 속성: `otel.javaagent.configuration-file`
- 환경 변수: `OTEL_JAVAAGENT_CONFIGURATION_FILE`

에이전트 구성이 담긴 유효한 Java 속성 파일의 경로다.

## 익스텐션

다음 속성을 설정해 [익스텐션](https://github.com/open-telemetry/opentelemetry-java-instrumentation/tree/main/examples/extension#readme)을 활성화할 수 있다.

- 시스템 속성: `otel.javaagent.extensions`
- 환경 변수: `OTEL_JAVAAGENT_EXTENSIONS`

익스텐션 jar 파일 또는 jar 파일이 든 폴더의 경로다. 폴더를 가리키면 폴더 안의 모든 jar 파일이 각각 별개의 독립된 익스텐션으로 취급된다.

## Java 에이전트 로깅 출력

에이전트의 로깅 출력은 다음 속성을 설정해 구성할 수 있다.

- 시스템 속성: `otel.javaagent.logging`
- 환경 변수: `OTEL_JAVAAGENT_LOGGING`

Java 에이전트의 로깅 모드다. 다음 세 가지 모드를 지원한다.

- `simple`: 에이전트가 표준 오류 스트림으로 로그를 출력한다. `INFO` 이상의 로그만 출력한다. Java 에이전트의 기본 로깅 모드다.
- `none`: 에이전트가 아무것도 기록하지 않는다. 자신의 버전조차 기록하지 않는다.
- `application`: 에이전트가 자신의 로그를 계측 대상 애플리케이션의 slf4j 로거로 리디렉션하려고 시도한다. 여러 클래스로더를 사용하지 않는 단순한 단일 jar 애플리케이션에서 가장 잘 동작하며, Spring Boot 앱도 지원한다. Java 에이전트의 출력 로그는 계측 대상 애플리케이션의 로깅 구성(예: `logback.xml`이나 `log4j2.xml`)으로 추가 구성할 수 있다. **프로덕션 환경에서 실행하기 전에 애플리케이션에서 이 모드가 동작하는지 반드시 테스트한다.**

<a id="sdk-configuration"></a>

## SDK 구성

에이전트의 기본 구성에는 SDK의 자동 구성 모듈을 사용한다. 내보내기나 샘플링 구성 같은 설정은 [문서](/docs/languages/java/configuration/)를 읽는다.

:::note[중요]
SDK 자동 구성과 달리, Java 에이전트 2.0 이상 버전과 OpenTelemetry Spring Boot starter는 기본 프로토콜로 `grpc`가 아니라 `http/protobuf`를 사용한다.
:::

<a id="enable-resource-providers-that-are-disabled-by-default"></a>

## 기본으로 비활성화된 리소스 프로바이더 활성화

SDK 자동 구성의 리소스 구성 외에도, 기본으로 비활성화된 추가 리소스 프로바이더를 활성화할 수 있다.

- 시스템 속성: `otel.resource.providers.aws.enabled`
- 환경 변수: `OTEL_RESOURCE_PROVIDERS_AWS_ENABLED`
- 기본값: `false`

[AWS 리소스 프로바이더](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/aws-resources)를 활성화한다.

- 시스템 속성: `otel.resource.providers.gcp.enabled`
- 환경 변수: `OTEL_RESOURCE_PROVIDERS_GCP_ENABLED`
- 기본값: `false`

[GCP 리소스 프로바이더](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/gcp-resources)를 활성화한다.

- 시스템 속성: `otel.resource.providers.azure.enabled`
- 환경 변수: `OTEL_RESOURCE_PROVIDERS_AZURE_ENABLED`
- 기본값: `false`

[Azure 리소스 프로바이더](https://github.com/open-telemetry/opentelemetry-java-contrib/tree/main/azure-resources)를 활성화한다.
