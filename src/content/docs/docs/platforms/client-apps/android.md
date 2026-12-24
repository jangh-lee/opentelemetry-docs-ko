---
title: Android
description: Android 플랫폼에서 실행되는 앱에서 OpenTelemetry 사용
---

OpenTelemetry Android는 네이티브 Android 애플리케이션의 옵저버빌리티를 제공한다. [OpenTelemetry Java](/docs/languages/java/) 생태계를 기반으로 하며, 모바일 환경에 맞춘 자동 계측, 실사용자 모니터링(RUM), 수동 계측 기능을 제공한다.

## 기능

OpenTelemetry Android의 주요 기능은 다음과 같다.

- **자동 계측**: 흔한 Android 패턴을 위한 내장 모듈:
  - Activity 라이프사이클
  - Fragment 라이프사이클
  - ANR(Application Not Responding) 감지
  - 크래시 보고
  - 네트워크 변경 감지
  - 느린/멈춘 프레임 렌더링 감지
  - 시작 시간 측정
  - 화면 방향
  - 뷰 클릭 이벤트
- **세션 관리**: 구성 가능한 비활성 타임아웃과 최대 세션 수명으로 사용자
  세션을 추적한다.
- **오프라인 버퍼링**: 기기가 오프라인일 때 텔레메트리 데이터를 디스크에
  저장해 두어, 네트워크 장애 중에도 데이터가 손실되지 않게 한다.
- **속성의 민감 정보 삭제(redaction)**: 개인정보 보호 규정 준수를 위해 내보내기
  전에 스팬 속성을 삭제하거나 수정하는 기능.

## 시작하기

### 사전 준비

- Android SDK 21(Lollipop) 이상
- Kotlin을 사용하는 Gradle 프로젝트(Java도 가능할 수 있다)

### Gradle 설정

앱 수준 `build.gradle.kts` 파일에 OpenTelemetry Android Agent 의존성을 추가한다. 버전 관리에는 BOM(Bill of Materials)을 사용한다.

```kotlin
dependencies {
    implementation(platform("io.opentelemetry.android:opentelemetry-android-bom:1.9.0"))
    implementation("io.opentelemetry.android:android-agent")
}
```

:::note
최신 버전은 [OpenTelemetry Android 릴리스](https://github.com/open-telemetry/opentelemetry-android/releases)에서 확인한다.
:::

### 에이전트 초기화

`Application` 클래스의 `onCreate()` 메서드에서 OpenTelemetry를 초기화한다.

```kotlin
class MyApplication : Application() {
    lateinit var openTelemetryRum: OpenTelemetryRum

    override fun onCreate() {
        super.onCreate()
        openTelemetryRum = initializeOpenTelemetry(this)
    }
}

private fun initializeOpenTelemetry(context: Context): OpenTelemetryRum =
    OpenTelemetryRumInitializer.initialize(
        context = context,
        configuration = {
            httpExport {
                baseUrl = "https://your-collector-endpoint:4318"
                baseHeaders = mapOf("Authorization" to "Bearer <token>")
            }
            instrumentations {
                // 모든 계측은 기본적으로 활성화된다.
                // 필요에 따라 특정 계측을 비활성화한다:
                slowRendering { enabled(false) }
            }
            session {
                backgroundInactivityTimeout = 15.minutes
                maxLifetime = 4.days
            }
        }
    )
```

## 구성

OpenTelemetry Android는 위 초기화 예시처럼 구성에 Kotlin DSL을 사용한다. 다음 표는 사용할 수 있는 구성 옵션을 설명한다.

### 구성 옵션

| 블록 | 설명 |
| ----------------------------------------- | ------------------------------------------------- |
| `httpExport { baseUrl }` | 텔레메트리를 내보낼 OTLP 엔드포인트 URL |
| `httpExport { baseHeaders }` | 내보내기 요청에 포함할 사용자 정의 헤더 |
| `globalAttributes` | 모든 텔레메트리에 추가하는 속성 |
| `session { backgroundInactivityTimeout }` | 새 세션을 시작하기 전의 비활성 타임아웃 |
| `session { maxLifetime }` | 최대 세션 수명 |
| `instrumentations` | 개별 자동 계측 모듈 구성 |

## 자동 계측

OpenTelemetry Android는 활성화하거나 비활성화할 수 있는 자동 계측 모듈을 제공한다. 내보내는 텔레메트리와 구성 옵션 등 각 계측의 자세한 정보는 링크된 문서를 참고한다.

### Activity 라이프사이클

Activity 라이프사이클 이벤트(`onCreate`, `onStart`, `onResume`, `onPause`, `onStop`, `onDestroy`)의 스팬을 자동으로 수집한다. [Activity 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/activity/README.md)을 참고한다.

### Fragment 라이프사이클

Fragment 라이프사이클 이벤트의 스팬을 수집한다. 단일 Activity 아키텍처에서 화면 이동을 추적할 때 유용하다. [Fragment 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/fragment/README.md)을 참고한다.

### ANR 감지

ANR(Application Not Responding) 상태를 감지해 스팬으로 보고하므로 UI 스레드 블로킹 문제를 찾는 데 도움이 된다. [ANR 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/anr/README.md)을 참고한다.

### 크래시 보고

처리되지 않은 예외를 수집해 스택 트레이스와 함께 보고하므로, 크래시를 사용자 세션 및 트레이스와 연관 지을 수 있다. [Crash 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/crash/README.md)을 참고한다.

### 네트워크 모니터링

네트워크 상태 변화를 감지해 텔레메트리에 연결 정보를 추가하므로, 오류가 발생했을 때의 네트워크 상황을 파악하는 데 도움이 된다. [Network 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/network/README.md)을 참고한다.

### 느린 프레임과 멈춘 프레임

프레임 렌더링 성능을 모니터링해 느린 렌더링(>16ms)과 멈춘 프레임(>700ms)을 보고하므로 UI 성능 병목을 찾는 데 도움이 된다. [Slow rendering 계측](https://github.com/open-telemetry/opentelemetry-android/blob/main/instrumentation/slowrendering/README.md)을 참고한다.

## 수동 계측

수동 계측에 사용할 OpenTelemetry API에 접근한다.

```kotlin
val openTelemetry = openTelemetryRum.openTelemetry
val tracer = openTelemetry.getTracer("com.example.myapp")

val span = tracer.spanBuilder("my-operation")
    .startSpan()

try {
    span.makeCurrent().use {
        // 여기에 코드를 작성한다
    }
} finally {
    span.end()
}
```

## HTTP 클라이언트 계측

네트워크 요청을 트레이싱하도록 OkHttp 클라이언트를 계측한다.

```kotlin
val okHttpClient = OkHttpTelemetry.builder(openTelemetryRum.openTelemetry)
    .build()
    .newCallFactory(OkHttpClient.Builder().build())
```

## 모범 사례

### 리소스 제약

모바일 기기는 리소스가 제한적이다. 다음 권장 사항을 고려한다.

- **배치 내보내기**: 네트워크 호출과 배터리 소모를 줄이기 위해 배치 처리가
  기본으로 활성화되어 있다.
- **샘플링**: 대표성 있는 텔레메트리를 유지하면서 데이터 양을 줄이는 샘플링
  전략을 구현한다.
- **오프라인 버퍼링**: 간헐적인 연결에 대비해 디스크 저장이 기본으로
  활성화되어 있다.

### 개인정보 보호 고려 사항

- 내보내기 전에 속성의 민감 정보 삭제 기능으로 민감한 데이터를 제거한다.
- 텔레메트리 수집에 필요한 사용자 동의 요건을 고려한다.
- 스팬 이름이나 속성에 개인 식별 정보(PII)를 수집하지
  않는다.

### 테스트

에뮬레이터로 테스트할 때는 로컬 머신의 컬렉터에 접속하는 호스트 주소로 `10.0.2.2`를 사용한다.

```kotlin
httpExport {
    baseUrl = "http://10.0.2.2:4318"
}
```

## 참고 자료

- [OpenTelemetry Android GitHub](https://github.com/open-telemetry/opentelemetry-android)
- [OpenTelemetry Java 문서](/docs/languages/java/)
- [Android 시맨틱 컨벤션](/docs/specs/semconv/registry/android/)
- [예시 애플리케이션](https://github.com/open-telemetry/opentelemetry-android/tree/main/demo-app)

## 도움말과 피드백

질문이 있으면 [GitHub Issues](https://github.com/open-telemetry/opentelemetry-android/issues)나 [CNCF Slack](https://slack.cncf.io/)의 [#otel-android](https://cloud-native.slack.com/archives/C05J0T9K27Q) 채널로 문의한다.
