---
title: 계측 라이브러리
sidebar:
  label: 라이브러리
---

앱을 개발할 때 작업 속도를 높이려고 서드파티 라이브러리와 프레임워크를 사용할 수
있다. 이때 OpenTelemetry로 앱을 계측한다면, 사용하는 서드파티 라이브러리와
프레임워크에 트레이스, 로그, 메트릭을 직접 추가하는 데 시간을 더 들이고 싶지 않을
것이다.

많은 라이브러리와 프레임워크는 이미 OpenTelemetry를 지원하거나 OpenTelemetry
[계측](/docs/concepts/instrumentation/libraries/)으로 지원되므로, 옵저버빌리티
백엔드로 내보낼 수 있는 텔레메트리를 생성할 수 있다.

서드파티 라이브러리나 프레임워크를 사용하는 앱 또는 서비스를 계측한다면, 다음
안내에 따라 의존성에 네이티브 계측 라이브러리와 계측 라이브러리를 사용하는 방법을
알아본다.

## 네이티브로 계측된 라이브러리 사용

라이브러리가 OpenTelemetry 지원을 기본 제공한다면, 앱에 OpenTelemetry SDK를
추가하고 설정하는 것만으로 그 라이브러리가 내보내는 트레이스, 메트릭, 로그를 얻을
수 있다.

라이브러리에 따라 계측을 위한 추가 구성이 필요할 수 있다. 자세한 내용은 해당
라이브러리의 문서를 참고한다.

:::note[도움을 기다립니다]
현재까지는 OpenTelemetry를 네이티브로 통합한 Swift 라이브러리가 알려진 바 없다. 그런 라이브러리를 알고 있다면 [알려주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용하기

OpenTelemetry-Swift는 설치하고 초기화하면 계측을 대신 생성해 주는 여러 [계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 제공한다.

예를 들어 [NSURLSession 계측](https://github.com/open-telemetry/opentelemetry-swift/tree/main/Sources/Instrumentation/URLSession)은 NSURLSessions로 보내는 모든 네트워크 요청의 [스팬](/docs/concepts/signals/traces/#spans)을 자동으로 만든다.

## 준비

모든 계측 라이브러리는 OpenTelemetry Swift에서 사용할 수 있다. 계측을 켜려면 해당 안내를 따른다.

## `SDKResourceExtension`

`SDKResourceExtension`은 기기의 세부 정보를 Resource로 제공한다.

### 사용법

`DefaultResource.get()`을 사용하면 모든 정보를 담은 리소스 객체를 생성할 수 있다. 이 리소스는 `TracerProvider`나 `MetricProvider`에 추가할 수 있다.

```swift
OpenTelemetry.registerTracerProvider(tracerProvider: TracerProviderBuilder()
            .with(resource: DefaultResource.get())
            .build())
```

### 세부 사항

`SDKResourceExtension`은 iOS 기기, OS 세부 정보, 애플리케이션 세부 정보를 담은 속성을 리소스 객체에 제공한다. 이 값들은 알맞은 [시맨틱 속성](/docs/specs/semconv/resource/#semantic-attributes-with-sdk-provided-default-value)에 적용한다.

#### 애플리케이션 정보

| 속성 | 값 예시 | 설명 |
| ------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `service.name` | `MyApplication` | `CFBundleName`. 앱의 info.plist에 정의한 애플리케이션 이름. |
| `service.version` | `1.0 (1234)` | `CFBundleShortVersion` & (`CFBundleVersion`). 앱의 info.plist에 정의한 애플리케이션 버전 |
| `service.namespace` | `com.myCompany.myApplication` | `CFBundleIdentifier`                                                                                     |

#### 기기 정보

| 속성 | 값 예시 | 설명 |
| ------------------------- | ----------------------- | ---------------------------------------------- |
| `device.model.identifier` | `iphone13,3` | 기기 유형에 따라 `sysctl`에서 가져옴 |
| `device.id` | `00000000-0000-0000000` | `identifierForVendor` uuid 문자열 |

#### 운영 체제 정보

| 속성 | 값 예시 | 설명 |
| ---------------- | --------------------------------- | ------------------------------------------------------ |
| `os.type` | `darwin` | `ResourceAttributes`에 미리 정의됨 |
| `os.name` | `iOS`, `watchOS`, `macOS` | `UIDevice.current.systemName` 또는 플랫폼에 따라 다름 |
| `os.version`     | `15.4.0`                          | `ProcessInfo.processInfo.operatingSystemVersion`       |
| `os.description` | `iOS Version 15.4 (Build 19E240)` | os 이름, 버전, 빌드의 조합. |

## `NSURLSession` 계측

이 계측은 NSURLSessions로 보내는 모든 네트워크 요청의 스팬을 만든다. 또한 계측한 네트워크 요청에 분산 트레이싱 헤더를 주입한다. `NetworkStatus`는 이 패키지의 의존성으로, 네트워크 스팬에 네트워크 상태 속성을 제공한다.

참고: NSURLSession 계측은 OpenTelemetry 객체의 전역 트레이서 프로바이더에 의존한다. 사용자 정의 트레이서 프로바이더는 이 계측보다 먼저 구성해 전역 프로바이더로 설정해야 한다.

### 사용법

모든 네트워크 호출을 자동으로 수집하려면 `URLSessionInstrumentation(configuration: URLSessionInstrumentationConfiguration())`로 클래스를 초기화한다.

이 동작은 `URLSessionInstrumentationConfiguration`에 정의된 선택적 콜백을 사용해 수정하거나 보강할 수 있다.

- `shouldInstrument: ((URLRequest) -> (Bool)?)?`

  계측할 요청을 필터링한다. 기본값은 전체다.

- `shouldRecordPayload: ((URLSession) -> (Bool)?)?`

  세션이 페이로드 데이터를 기록하게 하려면 구현한다. 기본값은 false다.

- `shouldInjectTracingHeaders: ((URLRequest) -> (Bool)?)?`

  트레이스를 따라가기 위한 헤더를 주입할 요청을 필터링할 수 있다. 기본값은 true다. 사용자 정의 헤더를 주입하려면 역시 true를 반환해야 한다.

- `injectCustomHeaders: ((inout URLRequest, Span?) -> Void)?`

  사용자 정의 헤더를 주입하거나 다른 방식으로 요청을 수정하려면 이 콜백을 구현한다.

- `nameSpan: ((URLRequest) -> (String)?)?`

  표준 OpenTelemetry 이름 대신 사용할, 지정한 요청의 이름을 수정한다.

- `createdRequest: ((URLRequest, Span) -> Void)?`

  요청이 생성된 뒤 호출되며, 스팬에 추가 정보를 넣을 수 있다.

- `receivedResponse: ((URLResponse, DataOrFile?, Span) -> Void)?`

  응답을 받은 뒤 호출되며, 스팬에 추가 정보를 넣을 수 있다.

- `receivedError: ((Error, DataOrFile?, HTTPStatus, Span) -> Void)?`

  오류를 받은 뒤 호출되며, 스팬에 추가 정보를 넣을 수 있다.

아래는 초기화 예시다. 애플리케이션의 필요에 맞게 `URLSessionInstrumentationConfiguration` 생성자에 위에서 정의한 파라미터를 전달할 수 있다.

```swift
let sessionInstrumentation = URLSessionInstrumentation(configuration: URLSessionInstrumentationConfiguration())
```

### 세부 사항

`NSURLSession` 계측은 네트워크 요청 시점의 기기 네트워크 상태를 자세히 알려주는 추가 속성도 제공한다.

| 속성 | 값 예시 | 설명 |
| ----------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| `net.host.connection.type` | `wifi`, `cell`, `unavailable` | 요청 시점에 기기가 사용한 연결 유형. |
| `net.host.connection.subtype` | `EDGE` `LTE` 등 | 셀룰러 연결 유형. 연결 유형이 `cell`일 때만 채워진다. |
| `net.host.carrier.name` | `T-Mobile`, `Verizon` 등 | 이동 통신사 이름. 셀룰러 연결 유형일 때만 채워진다. |
| `net.host.carrier.icc` | `DE` | 이동 통신망과 연관된 ISO 3166-1 alpha-2 두 글자 국가 코드. |
| `net.host.carrier.mcc`        | `310`                         | Mobile Country Code                                                                         |
| `net.host.carrier.mnc` | `001` | 모바일 네트워크 코드 |

## `SignpostIntegration`

이 패키지는 스팬이 시작되거나 종료될 때 `os_signpost`의 `begin`과 `end` 호출을 생성한다. OpenTelemetry로 계측한 애플리케이션을 자동으로 연동해 `Instruments` 같은 프로파일링 앱에서 스팬을 볼 수 있게 한다. 또한 게시에 사용하는 `OSLog`를 노출하므로 사용자가 signpost 이벤트를 추가할 수 있다. 이 기능은 `Simple Exporter` 예시에서 볼 수 있다.

### 버전 안내

- **iOS 15+, macOS 12+, tvOS 15+, watchOS 8+**: 효율성과 호환성을 높인
  최신 `OSSignposter` API를 활용하는
  <strong>`OSSignposterIntegration`</strong>을 사용한다.
- **이전 시스템**: 기존 `os_signpost` API에 의존하는 <strong>`SignPostIntegration`</strong>을
  사용한다.

### 사용법

배포 대상에 맞는 스팬 프로세서를 추가한다(프로바이더 구성에 관한 자세한 내용은 [수동 계측](/docs/languages/swift/instrumentation/) 문서를 참고한다).

#### iOS 15+, macOS 12+, tvOS 15+, watchOS 8+의 경우:

```swift
OpenTelemetry.instance.tracerProvider.addSpanProcessor(OSSignposterIntegration())
```

#### 이전 시스템의 경우

```swift
OpenTelemetry.instance.tracerProvider.addSpanProcessor(SignPostIntegration())
```

#### 또는 실행 시점에 자동으로 선택하려면:

```swift
if #available(iOS 15, macOS 12, tvOS 15, watchOS 8, *) {
    OpenTelemetry.instance.tracerProvider.addSpanProcessor(OSSignposterIntegration())
} else {
    OpenTelemetry.instance.tracerProvider.addSpanProcessor(SignPostIntegration())
}
```

## 사용할 수 있는 계측 라이브러리

OpenTelemetry가 제작한 계측 라이브러리의 전체 목록은 [opentelemetry-swift](https://github.com/open-telemetry/opentelemetry-swift/tree/main/Sources/Instrumentation) 리포지터리에서 볼 수 있다.

[레지스트리](/ecosystem/registry/?language=swift&component=instrumentation)에서 더 많은 계측을 찾을 수도 있다.

## 다음 단계

계측 라이브러리를 설정한 뒤에는 코드에 직접 [계측](/docs/languages/swift/instrumentation/)을 추가해 사용자 정의 텔레메트리 데이터를 수집할 수도 있다.
