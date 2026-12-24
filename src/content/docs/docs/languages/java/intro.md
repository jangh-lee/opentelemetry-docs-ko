---
title: OpenTelemetry Java 소개
description: OpenTelemetry Java 생태계 소개
---

OpenTelemetry Java는 Java 생태계를 위한 OpenTelemetry 옵저버빌리티 도구 모음이다. 크게 API, SDK, 계측으로 구성된다.

이 페이지에서는 개념 [개요](#overview), [문서 탐색](#navigating-the-docs) 안내, 릴리스와 아티팩트의 주요 정보를 담은 [리포지터리](#repositories) 목록으로 생태계를 소개한다.

<a id="overview"></a>

## 개요

API는 주요 옵저버빌리티 시그널의 텔레메트리를 기록하는 클래스와 인터페이스의 모음이다. 여러 구현을 지원하며, 오버헤드가 적은 최소한의 no-op 구현과 SDK 참조 구현을 기본 제공한다. 계측을 추가하려는 라이브러리, 프레임워크, 애플리케이션 소유자가 직접 의존성으로 가져다 쓰도록 설계되었다. 강력한 하위 호환성 보장을 제공하고, 전이 의존성이 전혀 없으며, Java 8+를 지원한다.

SDK는 API의 내장 참조 구현으로, 계측의 API 호출이 생성한 텔레메트리를 처리하고 내보낸다. SDK가 알맞게 처리하고 내보내도록 구성하는 일은 애플리케이션에 OpenTelemetry를 통합하는 데 필수 단계이다. SDK에는 자동 구성과 프로그래밍 방식 구성 옵션이 있다.

계측은 API를 사용해 텔레메트리를 기록한다. 계측에는 제로 코드 Java 에이전트, 제로 코드 Spring Boot 스타터, 라이브러리, 네이티브, 수동, 심 등 다양한 분류가 있다.

언어에 관계없는 개요는 [OpenTelemetry 개념](/docs/concepts/)을 참고한다.

<a id="navigating-the-docs"></a>

## 문서 탐색

OpenTelemetry Java 문서는 다음과 같이 구성되어 있다.

- [예제로 시작하기](/docs/languages/java/getting-started/): OpenTelemetry Java 에이전트를 간단한 웹 애플리케이션에 통합하는 과정을 보여주며, OpenTelemetry Java를 빠르게 시작하는 예제이다.
- [계측 생태계](/docs/languages/java/instrumentation/): OpenTelemetry Java 계측 생태계 가이드이다. OpenTelemetry Java를 애플리케이션에 통합하려는 애플리케이션 작성자에게 핵심 자료이다. 여러 계측 분류를 알아보고 적합한 것을 고른다.
- [API로 텔레메트리 기록하기](/docs/languages/java/api/): OpenTelemetry API의 기술 레퍼런스로, 동작하는 코드 예제와 함께 API의 모든 주요 측면을 살펴본다. 대부분의 사용자는 처음부터 끝까지 읽기보다 백과사전처럼 필요한 절을 색인에서 찾아본다.
- [SDK로 텔레메트리 관리하기](/docs/languages/java/sdk/): OpenTelemetry SDK의 기술 레퍼런스로, 동작하는 코드 예제와 함께 모든 SDK 플러그인 확장 지점과 프로그래밍 방식 구성 API를 살펴본다. 대부분의 사용자는 처음부터 끝까지 읽기보다 백과사전처럼 필요한 절을 색인에서 찾아본다.
- [SDK 구성하기](/docs/languages/java/configuration/): 제로 코드 자동 구성을 중심으로 한 SDK 구성 기술 레퍼런스이다. SDK 구성에 지원하는 모든 환경 변수와 시스템 속성의 레퍼런스를 담고 있다. 동작하는 코드 예제와 함께 모든 프로그래밍 방식 사용자 정의 지점을 살펴본다. 대부분의 사용자는 처음부터 끝까지 읽기보다 백과사전처럼 필요한 절을 색인에서 찾아본다.
- **더 알아보기**: 종단 간 [예제](https://github.com/open-telemetry/opentelemetry-java-docs#java-opentelemetry-examples), [Javadoc](/docs/languages/java/api/), 컴포넌트 [레지스트리](/ecosystem/registry/?language=java), [성능 레퍼런스](/docs/zero-code/java/agent/performance/) 같은 보충 자료이다.

<a id="repositories"></a>

## 리포지터리

OpenTelemetry Java 소스 코드는 여러 리포지터리로 구성되어 있다.

| 리포지터리 | 설명 | Group ID | 현재 버전 | 릴리스 주기 |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [opentelemetry-java](https://github.com/open-telemetry/opentelemetry-java) | 핵심 API와 SDK 컴포넌트 | `io.opentelemetry` | `1.69.1` | [매월 첫째 월요일 다음 금요일](https://github.com/open-telemetry/opentelemetry-java/blob/main/RELEASING.md#release-cadence) |
| [opentelemetry-java-instrumentation](https://github.com/open-telemetry/opentelemetry-java-instrumentation) | OpenTelemetry Java 에이전트를 포함해 OpenTelemetry가 관리하는 계측 | `io.opentelemetry.instrumentation` | `2.34.0` | [매월 둘째 월요일 다음 수요일](https://github.com/open-telemetry/opentelemetry-java-instrumentation/blob/main/RELEASING.md#release-cadence) |
| [opentelemetry-java-contrib](https://github.com/open-telemetry/opentelemetry-java-contrib) | 다른 리포지터리의 명시적 범위에 맞지 않는, 커뮤니티가 관리하는 컴포넌트 | `io.opentelemetry.contrib` | `1.63.0` | [매월 둘째 월요일 다음 금요일](https://github.com/open-telemetry/opentelemetry-java-contrib/blob/main/RELEASING.md#release-cadence) |
| [semantic-conventions-java](https://github.com/open-telemetry/semantic-conventions-java) | 시맨틱 컨벤션의 생성 코드 | `io.opentelemetry.semconv` | `1.45.0` | [semantic-conventions](https://github.com/open-telemetry/semantic-conventions) 릴리스를 따른다 |
| [opentelemetry-proto-java](https://github.com/open-telemetry/opentelemetry-proto-java) | OTLP의 생성 바인딩 | `io.opentelemetry.proto` | `1.3.2-alpha` | [opentelemetry-proto](https://github.com/open-telemetry/opentelemetry-proto) 릴리스를 따른다 |
| [opentelemetry-java-examples](https://github.com/open-telemetry/opentelemetry-java-examples) | API, SDK, 계측을 사용하는 다양한 패턴을 보여주는 종단 간 코드 예제 | n/a | n/a | n/a |

`opentelemetry-java`, `opentelemetry-java-instrumentation`, `opentelemetry-java-contrib`는 각각 많은 아티팩트를 게시한다. 자세한 내용은 리포지터리를 참고하거나, [Bill of Materials](#dependencies-and-boms) 표의 "Managed Dependencies" 열에서 관리되는 의존성 전체 목록을 확인한다.

일반적으로 같은 리포지터리에서 게시한 아티팩트는 버전이 같다. 예외는 `opentelemetry-java-contrib`인데, 공유 도구를 활용하려고 같은 리포지터리에 모아 둔 독립 프로젝트 모음으로 볼 수 있다. 지금은 `opentelemetry-java-contrib`의 아티팩트 버전이 맞춰져 있지만 이는 우연이며 앞으로 바뀔 것이다.

리포지터리의 릴리스 주기는 상위 수준의 의존 구조를 그대로 따른다.

- `opentelemetry-java`는 핵심이며 매월 가장 먼저 릴리스한다.
- `opentelemetry-java-instrumentation`은 `opentelemetry-java`에 의존하며 그다음에 게시한다.
- `opentelemetry-java-contrib`는 `opentelemetry-java-instrumentation`과 `opentelemetry-java`에 의존하며 마지막에 게시한다.
- `semantic-conventions-java`는 `opentelemetry-java-instrumentation`의 의존성이지만, 릴리스 일정이 독립적인 별도 아티팩트이다.

<a id="dependencies-and-boms"></a>

## 의존성과 BOM

[bill of materials](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html#Bill_of_Materials_.28BOM.29_POMs), 줄여서 BOM은 관련 의존성의 버전을 맞춰 유지하도록 돕는 아티팩트이다. OpenTelemetry Java는 여러 유스케이스에 맞는 BOM을 게시하며, 아래에는 범위가 좁은 것부터 나열했다. BOM 사용을 적극 권장한다.

:::note
BOM은 계층 구조이므로 여러 BOM에 의존성을 추가하는 것은 권장하지 않는다. 중복일 뿐 아니라 의존성 버전이 직관과 다르게 결정될 수 있다.
:::

"Managed Dependencies" 열의 링크를 클릭하면 BOM이 관리하는 아티팩트 목록을 볼 수 있다.

| 설명 | 리포지터리 | Group ID | Artifact ID | 현재 버전 | Managed Dependencies |
| -------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------- | ----------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| 안정 핵심 API 및 SDK 아티팩트 | `opentelemetry-java` | `io.opentelemetry` | `opentelemetry-bom` | `1.69.1` | [최신 pom.xml](https://repo1.maven.org/maven2/io/opentelemetry/opentelemetry-bom/1.69.1/opentelemetry-bom-1.69.1.pom) |
| `opentelemetry-bom` 전체를 포함한 실험적 핵심 API 및 SDK 아티팩트 | `opentelemetry-java` | `io.opentelemetry` | `opentelemetry-bom-alpha` | `1.69.1-alpha` | [최신 pom.xml](https://repo1.maven.org/maven2/io/opentelemetry/opentelemetry-bom-alpha/1.69.1-alpha/opentelemetry-bom-alpha-1.69.1-alpha.pom) |
| `opentelemetry-bom` 전체를 포함한 안정 계측 아티팩트 | `opentelemetry-java-instrumentation` | `io.opentelemetry.instrumentation` | `opentelemetry-instrumentation-bom` | `2.34.0` | [최신 pom.xml](https://repo1.maven.org/maven2/io/opentelemetry/instrumentation/opentelemetry-instrumentation-bom/2.34.0/opentelemetry-instrumentation-bom-2.34.0.pom) |
| `opentelemetry-instrumentation-bom` 전체를 포함한 실험적 계측 아티팩트 | `opentelemetry-java-instrumentation` | `io.opentelemetry.instrumentation` | `opentelemetry-instrumentation-bom-alpha` | `2.34.0-alpha` | [최신 pom.xml](https://repo1.maven.org/maven2/io/opentelemetry/instrumentation/opentelemetry-instrumentation-bom-alpha/2.34.0-alpha/opentelemetry-instrumentation-bom-alpha-2.34.0-alpha.pom) |

다음 코드 조각은 BOM 의존성을 추가하는 방법을 보여준다. `{{bomGroupId}}`, `{{bomArtifactId}}`, `{{bomVersion}}`은 각각 표의 "Group ID", "Artifact ID", "Current Version" 열을 가리킨다.

<div class="otel-tabs">
<input type="radio" name="tabs-59" id="tab-59-1" checked /><label for="tab-59-1">Gradle</label>
<section>

```kotlin
dependencies {
  implementation(platform("{{bomGroupId}}:{{bomArtifactId}}:{{bomVersion}}"))
  // bom이 버전을 관리하는 아티팩트에 의존성을 추가한다
  implementation("io.opentelemetry:opentelemetry-api")
}
```

</section>
<input type="radio" name="tabs-59" id="tab-59-2" /><label for="tab-59-2">Maven</label>
<section>

```xml
<project>
  <dependencyManagement>
    <dependencies>
      <dependency>
        <groupId>{{bomGroupId}}</groupId>
        <artifactId>{{bomArtifactId}}</artifactId>
        <version>{{bomVersion}}</version>
        <type>pom</type>
        <scope>import</scope>
      </dependency>
    </dependencies>
  </dependencyManagement>
  <!-- Add a dependency on an artifact whose version is managed by the bom -->
  <dependencies>
    <dependency>
      <groupId>io.opentelemetry</groupId>
      <artifactId>opentelemetry-api</artifactId>
    </dependency>
  </dependencies>
</project>
```

</section>
</div>
