---
title: 시작하기
---

## 준비

1.  `opentelemetry-java-instrumentation` 리포지터리의
    [Releases](https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases)에서 [opentelemetry-javaagent.jar](https://github.com/open-telemetry/opentelemetry-java-instrumentation/releases/latest/download/opentelemetry-javaagent.jar)를
    다운로드하고 원하는 디렉터리에 JAR을 둔다. 이 JAR 파일에는 에이전트와 계측
    라이브러리가 들어 있다.
2.  JVM 시작 인자에 `-javaagent:path/to/opentelemetry-javaagent.jar`와 그 밖의
    구성을 추가하고 앱을 실행한다.
    - 시작 명령에 직접 지정:

      ```shell
      java -javaagent:path/to/opentelemetry-javaagent.jar -Dotel.service.name=your-service-name -jar myapp.jar
      ```

    - `JAVA_TOOL_OPTIONS`와 그 밖의 환경 변수 사용:

      ```shell
      export JAVA_TOOL_OPTIONS="-javaagent:path/to/opentelemetry-javaagent.jar"
      export OTEL_SERVICE_NAME="your-service-name"
      java -jar myapp.jar
      ```

## 선언적 구성

선언적 구성은 환경 변수나 시스템 속성 대신 YAML 파일을 사용한다. 설정할 구성 옵션이 많거나, 환경 변수나 시스템 속성으로 제공되지 않는 구성 옵션을 사용하려 할 때 유용하다.

자세한 내용은 [선언적 구성](/docs/zero-code/java/agent/declarative-configuration/) 페이지를 참고한다.

## 에이전트 구성

에이전트는 다양하게 구성할 수 있다.

한 가지 방법은 `-D` 플래그로 구성 속성을 전달하는 것이다. 이 예시에서는 서비스 이름과 트레이스용 Zipkin 익스포터를 구성한다.

```sh
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.service.name=your-service-name \
     -Dotel.traces.exporter=zipkin \
     -jar myapp.jar
```

환경 변수로도 에이전트를 구성할 수 있다.

```sh
OTEL_SERVICE_NAME=your-service-name \
OTEL_TRACES_EXPORTER=zipkin \
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -jar myapp.jar
```

Java properties 파일을 지정해 구성 값을 불러올 수도 있다.

```sh
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -Dotel.javaagent.configuration-file=path/to/properties/file.properties \
     -jar myapp.jar
```

또는

```sh
OTEL_JAVAAGENT_CONFIGURATION_FILE=path/to/properties/file.properties \
java -javaagent:path/to/opentelemetry-javaagent.jar \
     -jar myapp.jar
```

전체 구성 옵션은 [에이전트 구성](/docs/zero-code/java/agent/configuration/)을 참고한다.

<a id="supported-libraries-frameworks-application-services-and-jvms"></a>

## 지원하는 라이브러리, 프레임워크, 애플리케이션 서비스, JVM

Java 에이전트는 널리 쓰이는 여러 컴포넌트용 계측 라이브러리를 포함해 배포된다. 전체 목록은 [지원하는 라이브러리, 프레임워크, 애플리케이션 서비스, JVM](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/docs/supported-libraries.md)을 참고한다.

## 문제 해결

- 시스템 속성: `otel.javaagent.debug`
- 환경 변수: `OTEL_JAVAAGENT_DEBUG`

디버그 로그를 보려면 `true`로 설정한다. 로그 양이 상당히 많다는 점에 유의한다.

## 다음 단계

앱이나 서비스에 자동 계측을 구성한 뒤, 사용자 정의 텔레메트리 데이터를 수집하려면 선택한 메서드에 [어노테이션을 붙이거나](/docs/zero-code/java/agent/annotations/) [수동 계측](/docs/languages/java/instrumentation/)을 추가할 수 있다.
