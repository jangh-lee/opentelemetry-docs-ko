---
title: 시작하기
description: 5분 안에 앱의 텔레메트리를 얻는다!
---

이 페이지에서는 Swift에서 OpenTelemetry를 시작하는 방법을 설명한다.

간단한 애플리케이션을 계측해 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/)(이벤트 포함)를 콘솔로 내보낸다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- [Swift](https://www.swift.org/)

## 예제 애플리케이션

다음 예시는 기본적인 [Vapor](https://vapor.codes) 애플리케이션을 사용한다. Vapor를 쓰지 않아도 괜찮다. OpenTelemetry Swift는 서버에서 실행하든 iOS 기기에서 실행하든 모든 Swift 애플리케이션에서 사용할 수 있다.

더 많은 예시는 [예시](https://github.com/open-telemetry/opentelemetry-swift/tree/main/Examples)를 참고한다.

### 의존성

먼저 새 디렉터리에 다음 내용으로 `Package.swift` 파일을 만든다.

```swift
// swift-tools-version:6.0
import PackageDescription

let package = Package(
    name: "dice-server",
    platforms: [
        .macOS(.v13)
    ],
    dependencies: [
        .package(url: "https://github.com/vapor/vapor.git", from: "4.99.0")
    ],
    targets: [
        .executableTarget(
            name: "DiceApp",
            dependencies: [
                .product(name: "Vapor", package: "vapor")
            ],
            path: "."
        )
    ]
)
```

### HTTP 서버 만들고 실행하기

같은 폴더에 `main.swift` 파일을 만들고 다음 코드를 추가한다.

```swift
import Vapor

@main
enum Entrypoint {
    static func main() async throws {
        let app = try await Application.make(.detect())
        do {
            app.get("rolldice") { req in
                let result = Int.random(in: 1..<7)
                return String(result)
            }
            try await app.execute()
            try await app.asyncShutdown()
        } catch {
            try? await app.asyncShutdown()
            throw error
        }
    }
}
```

다음 명령으로 애플리케이션을 빌드하고 실행한 다음, 웹 브라우저에서
<http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

```sh
swift run
```

계속하기 전에 Ctrl+C로 서버를 중지한다.

## 계측

애플리케이션에 OpenTelemetry를 추가하려면 `Package.swift`에 다음 의존성을 추가한다. 버전 2.6.0은 아래에서 사용하는 API를 제공한다.

```swift
// swift-tools-version:6.0
import PackageDescription

let package = Package(
    name: "dice-server",
    platforms: [
        .macOS(.v13)
    ],
    dependencies: [
        .package(url: "https://github.com/vapor/vapor.git", from: "4.99.0"),
        .package(url: "https://github.com/open-telemetry/opentelemetry-swift-core.git", from: "2.6.0"),
        .package(url: "https://github.com/open-telemetry/opentelemetry-swift.git", from: "2.6.0"),
    ],
    targets: [
        .executableTarget(
            name: "DiceApp",
            dependencies: [
                .product(name: "Vapor", package: "vapor"),
                .product(name: "OpenTelemetryApi", package: "opentelemetry-swift-core"),
                .product(name: "OpenTelemetrySdk", package: "opentelemetry-swift-core"),
                .product(name: "StdoutExporter", package: "opentelemetry-swift-core"),
                .product(name: "ResourceExtension", package: "opentelemetry-swift"),
            ],
            path: "."
        )
    ]
)
```

`main.swift`를 수정해 세 가지 시그널 모두의 stdout 익스포터를 구성한다. `rolldice` 요청마다 서버 스팬을 만들고, 카운터를 증가시키고, 로그 레코드를 내보내고, 이름이 있는 이벤트를 내보낸다.

```swift
import Vapor
import OpenTelemetryApi
import OpenTelemetrySdk
import StdoutExporter
import ResourceExtension

@main
enum Entrypoint {
    static func main() async throws {
        let resources = DefaultResources().get()
        let instrumentationScopeName = "DiceServer"
        let instrumentationScopeVersion = "semver:0.1.0"

        let spanExporter = StdoutSpanExporter()
        let spanProcessor = SimpleSpanProcessor(spanExporter: spanExporter)
        OpenTelemetry.registerTracerProvider(tracerProvider:
            TracerProviderBuilder()
                .add(spanProcessor: spanProcessor)
                .with(resource: resources)
                .build()
        )
        let tracer = OpenTelemetry.instance.tracerProvider.get(
            instrumentationName: instrumentationScopeName,
            instrumentationVersion: instrumentationScopeVersion
        )

        let metricReader = PeriodicMetricReaderBuilder(
            exporter: StdoutMetricExporter(isDebug: false)
        ).setInterval(timeInterval: 1).build()
        let meterProvider = MeterProviderSdk.builder()
            .setResource(resource: resources)
            .registerMetricReader(reader: metricReader)
            .registerView(
                selector: InstrumentSelector.builder()
                    .setMeter(name: instrumentationScopeName)
                    .build(),
                view: View.builder().build()
            )
            .build()
        OpenTelemetry.registerMeterProvider(meterProvider: meterProvider)
        let meter = meterProvider.meterBuilder(
            name: instrumentationScopeName
        ).build()
        let diceRolls = meter.counterBuilder(name: "dice.rolls").build()

        OpenTelemetry.registerLoggerProvider(loggerProvider:
            LoggerProviderBuilder()
                .with(resource: resources)
                .with(processors: [
                    SimpleLogRecordProcessor(logRecordExporter: StdoutLogExporter())
                ])
                .build()
        )
        let logger = OpenTelemetry.instance.loggerProvider.get(
            instrumentationScopeName: instrumentationScopeName
        )

        let app = try await Application.make(.detect())
        do {
            app.get("rolldice") { req in
                tracer.spanBuilder(spanName: "GET /rolldice")
                    .setSpanKind(spanKind: .server)
                    .withActiveSpan { _ in
                        let result = Int.random(in: 1..<7)
                        diceRolls.add(value: 1)
                        logger.logRecordBuilder()
                            .setSeverity(.info)
                            .setBody(.string("Rolled a dice"))
                            .emit()
                        logger.logRecordBuilder()
                            .setEventName("dice.rolled")
                            .setAttributes(["dice.value": .int(result)])
                            .emit()
                        return String(result)
                    }
            }

            try await app.execute()
            try await app.asyncShutdown()
        } catch {
            try? await app.asyncShutdown()
            throw error
        }
    }
}
```

서버를 다시 시작한 다음 다른 터미널에서 요청을 보낸다.

```sh
swift run
```

```sh
curl http://localhost:8080/rolldice
```

익스포터는 서버 콘솔에 JSON을 출력한다. 다음 필드를 확인한다(ID와 주사위 값은 다를 수 있다).

| 시그널 | 출력의 필드 |
| ------ | ------------------------------------------------------------- |
| 트레이스 | 이름이 `GET /rolldice`이고 `spanKind`가 `server`인 `span` |
| 메트릭 | `name`이 `dice.rolls`이고 `dataPoints` 값이 있음 |
| Log    | `body` containing `Rolled a dice`                             |
| 이벤트 | `eventName`이 `dice.rolled`이고 `dice.value` 속성이 있음 |

뷰는 `DiceServer` 미터의 측정 도구를 선택한다. 메트릭 리더는 누적 카운터 값을 1초에 한 번 내보낸다. 이벤트는 로그 API를 사용하며 `eventName`이 있는 로그 레코드로 나타난다.

`withActiveSpan`은 클로저 안에서 요청 스팬을 활성 상태로 만들므로, 로그와 이벤트에 해당 트레이스 ID와 스팬 ID가 포함된다. 클로저가 반환되면 스팬을 종료한다.

## 다음 단계

자동으로 생성된 계측을 자체 코드베이스의 [수동 계측](/docs/languages/swift/instrumentation/)으로 보강한다. 이렇게 하면 맞춤형 옵저버빌리티 데이터를 얻을 수 있다.

널리 쓰이는 프레임워크와 라이브러리의 텔레메트리 데이터를 생성하는 [계측 라이브러리](/docs/languages/swift/libraries/)를 살펴본다.
