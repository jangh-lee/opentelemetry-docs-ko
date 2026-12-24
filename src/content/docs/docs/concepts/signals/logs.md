---
title: 로그
description: 이벤트를 기록한 것.
---

**로그**는 타임스탬프가 있는 텍스트 기록이다. 구조화(권장)되었거나 비구조화된 형태이며, 메타데이터를 선택적으로 담는다. 모든 텔레메트리 시그널 가운데 로그는 가장 오랜 유산을 지닌다. 대부분의 프로그래밍 언어에는 내장 로깅 기능이나 널리 알려져 많이 쓰는 로깅 라이브러리가 있다.

## OpenTelemetry 로그

OpenTelemetry는 로그 레코드를 생성하는 Logs API와 SDK를 제공하며, 언어 SDK와 로깅 브리지로 기존 로깅 프레임워크와 통합할 수 있다. 로그는 Logging Provider를 거쳐 보내는 모든 것이며, 이벤트는 로그의 특수한 유형이다. 모든 로그가 이벤트는 아니지만 모든 이벤트는 로그다. Logs API는 공개 API이며 애플리케이션 코드에서 직접 쓰거나 기존 로깅 라이브러리와 브리지를 통해 간접적으로 쓸 수 있다.

OpenTelemetry는 이미 생성하고 있는 로그를 그대로 활용하도록 설계되었다. 로그를 다른 시그널과 연관 짓고, 컨텍스트 속성을 추가하고, 서로 다른 소스를 처리와 내보내기에 쓸 공통 표현으로 정규화하는 도구를 제공한다.

### OpenTelemetry 컬렉터의 OpenTelemetry 로그

[OpenTelemetry 컬렉터(Collector)](/docs/collector/)는 로그를 다루는 여러 도구를 제공한다.

- 알려진 특정 로그 데이터 소스의 로그를 파싱하는 여러 리시버.
- `filelogreceiver`. 어떤 파일에서든 로그를 읽으며, 다양한 형식으로 파싱하거나
  정규 표현식을 사용하는 기능을 제공한다.
- 중첩 데이터 파싱, 중첩 구조 평탄화, 값 추가/삭제/갱신 등을 할 수 있는
  `transformprocessor` 같은 프로세서.
- OpenTelemetry가 아닌 형식으로 로그 데이터를 내보내는 익스포터.

OpenTelemetry 도입의 첫 단계로는 컬렉터를 범용 로깅 에이전트로 배포하는 경우가 많다.

### 애플리케이션용 OpenTelemetry 로그

애플리케이션에서 OpenTelemetry 로그는 어떤 로깅 라이브러리나 내장 로깅 기능으로도 생성한다. 자동 계측을 추가하거나 SDK를 활성화하면 OpenTelemetry가 기존 로그를 활성 상태인 트레이스 및 스팬과 자동으로 연관 짓고, 로그 본문에 해당 ID를 함께 담는다. 즉, OpenTelemetry는 로그와 트레이스를 자동으로 연관 짓는다.

### 언어 지원

로그는 OpenTelemetry 명세에서 [안정(stable)](/docs/specs/otel/versioning-and-stability/#stable) 시그널이다. Logs API와 SDK의 언어별 구현 상태는 다음과 같다.

언어 | 로그 |
| --- | --- |
| [C++](/docs/languages/cpp/) | Stable |
| [C#/.NET](/docs/languages/dotnet/) | Stable |
| [Erlang/Elixir](/docs/languages/erlang/) | Development |
| [Go](/docs/languages/go/) | Stable |
| [Java](/docs/languages/java/) | Stable |
| [JavaScript](/docs/languages/js/) | Development |
| [PHP](/docs/languages/php/) | Stable |
| [Python](/docs/languages/python/) | Development |
| [Ruby](/docs/languages/ruby/) | Development |
| [Rust](/docs/languages/rust/) | Stable |
| [Swift](/docs/languages/swift/) | Development |

## 구조화, 비구조화, 반구조화 로그

OpenTelemetry는 모든 로그 형식을 받아들이지만, 모든 형식이 분석에 똑같이 유용한 것은 아니다. 다음 절에서는 구조화, 반구조화, 비구조화 로그의 차이를 설명한다. 중요: JSON으로 인코딩한 로그라고 해서 안정적인 스키마를 갖췄다는 의미의 "구조화" 로그가 자동으로 되는 것은 아니다. 반구조화 로그일 수 있다. 구조화 로그는 일관된 스키마나 잘 정의된 타입 필드를 갖춰, 다운스트림 처리에서 안심하고 의존할 수 있어야 한다.

### 구조화 로그

구조화 로그는 다운스트림 시스템이 안정적으로 파싱하고 해석할 수 있도록 정의된 일관된 스키마나 타입 필드를 갖춘 로그다. 텍스트 인코딩은 JSON, protobuf 또는 다른 형식일 수 있다. 로그를 구조화 로그로 만드는 것은 단순히 유효한 JSON이라는 점이 아니라 안정적인 스키마(필드 이름, 타입, 의미)의 존재다. 예를 들어 구조화된 JSON 로그는 다음과 같은 모습이다.

```json
{
  "timestamp": "2024-08-04T12:34:56.789Z",
  "level": "INFO",
  "service": "user-authentication",
  "environment": "production",
  "message": "User login successful",
  "context": {
    "userId": "12345",
    "username": "johndoe",
    "ipAddress": "192.168.1.1",
    "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36"
  },
  "transactionId": "abcd-efgh-ijkl-mnop",
  "duration": 200,
  "request": {
    "method": "POST",
    "url": "/api/v1/login",
    "headers": {
      "Content-Type": "application/json",
      "Accept": "application/json"
    },
    "body": {
      "username": "johndoe",
      "password": "******"
    }
  },
  "response": {
    "statusCode": 200,
    "body": {
      "success": true,
      "token": "jwt-token-here"
    }
  }
}
```

인프라 컴포넌트에서는 Common Log Format(CLF)을 흔히 사용한다.

```text
127.0.0.1 - johndoe [04/Aug/2024:12:34:56 -0400] "POST /api/v1/login HTTP/1.1" 200 1234
```

혼합 형식이나 확장 형식(예: CLF 필드 뒤에 JSON blob이 붙은 형태)도 흔히 볼 수 있다.

```text
192.168.1.1 - johndoe [04/Aug/2024:12:34:56 -0400] "POST /api/v1/login HTTP/1.1" 200 1234 "http://example.com" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36" {"transactionId": "abcd-efgh-ijkl-mnop", "responseTime": 150, "requestBody": {"username": "johndoe"}, "responseHeaders": {"Content-Type": "application/json"}}
```

이런 경우에는 필요한 부분을 파싱하거나 추출해 정규화된 레코드로 만들어, 다운스트림 도구가 일관되게 분석할 수 있게 한다. [OpenTelemetry 컬렉터](/docs/collector/)의 `filelogreceiver`는 혼합 형식을 파싱하는 헬퍼를 제공한다.

프로덕션에서는 구조화 로그가 선호된다. 스키마가 안정적이어서 검증, 파싱, 트레이스 및 메트릭과의 연관, 대규모 분석이 쉽기 때문이다.

### 비구조화 로그

비구조화 로그는 일관된 구조를 따르지 않는 로그다. 사람이 읽기에는 더 편할 수 있어 개발 중에 자주 쓴다. 그러나 대규모로 파싱하고 분석하기가 훨씬 어려우므로 프로덕션 옵저버빌리티 용도로는 비구조화 로그를 권하지 않는다.

비구조화 로그의 예:

```text
[ERROR] 2024-08-04 12:45:23 - Failed to connect to database. Exception: java.sql.SQLException: Timeout expired. Attempted reconnect 3 times. Server: db.example.com, Port: 5432

System reboot initiated at 2024-08-04 03:00:00 by user: admin. Reason: Scheduled maintenance. Services stopped: web-server, database, cache. Estimated downtime: 15 minutes.

DEBUG - 2024-08-04 09:30:15 - User johndoe performed action: file_upload. Filename: report_Q3_2024.pdf, Size: 2.3 MB, Duration: 5.2 seconds. Result: Success
```

프로덕션에서 비구조화 로그를 저장하고 분석할 수는 있지만, 기계가 읽을 수 있도록 파싱하거나 전처리하는 데 상당한 작업이 필요할 수 있다. 예를 들어 위의 로그 세 개는 타임스탬프를 파싱하는 정규 표현식과 로그 메시지 본문을 일관되게 추출하는 사용자 정의 파서가 필요하다. 로깅 백엔드가 타임스탬프를 기준으로 로그를 정렬하고 정리하려면 보통 이 작업이 있어야 한다. 분석을 위해 비구조화 로그를 파싱할 수는 있지만, 애플리케이션에서 표준 로깅 프레임워크를 쓰는 식으로 구조화 로깅으로 전환하는 것보다 더 많은 작업이 들 수 있다.

### 반구조화 로그

반구조화 로그는 기계가 읽을 수 있는 키/값 쌍이나 구분된 필드를 담지만, 생성 주체 전반에 걸친 안정적인 스키마는 보장하지 않는다. 예를 들면 key=value 로깅(아래 참고)이나 메시지마다 필드 이름과 타입이 다른 JSON blob이 있다. 반구조화 로그는 대개 비구조화 로그보다 파싱하기 쉽지만, 분석 전에 처리와 정규화가 필요할 수 있다.

반구조화 로그의 예:

```text
2024-08-04T12:45:23Z level=ERROR service=user-authentication userId=12345 action=login message="Failed login attempt" error="Invalid password" ipAddress=192.168.1.1 userAgent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36"
```

반구조화 로그를 다운스트림 분석에 온전히 활용하려면 수집 시 매핑과 타입 변환이 필요할 수 있다.

## 로깅 활성화 여부 확인

애플리케이션 코드에서 로깅을 호출하기 전에 로깅이 활성화되어 있는지 확인해야 하느냐는 질문이 자주 나온다. 예를 들면 다음과 같다.

```text
if (logger.Enabled(...)) {
  logger.Info("Hello {name}", name);
}
```

대부분의 경우 이 확인은 불필요하며 권장하지 않는다. OpenTelemetry SDK는 효율적으로 동작하도록 설계되어, 로거가 활성화되어 있지 않으면 로깅 API 호출의 오버헤드가 아주 작다. `logger.Enabled`를 추가로 호출하면 성능이 떨어지고 코드를 읽기 어려워진다.

`Enabled` API는 로깅 호출에 전달할 _인수를 평가하는_ 작업 자체가 비싸고, 로거가 활성화되지 않았을 때 그 비용을 피하려는 경우에만 유용하다. 예를 들어 본문이나 속성을 데이터베이스에서 가져오거나 비용이 큰 연산으로 계산해야 하는 경우다.

```text
if (logger.Enabled(...)) {
  logger.Info("Order total {total}", ComputeExpensiveTotal());
}
```

보호되는 코드는 로깅이 활성화되어 있을 때만 실행되므로, 부작용이 없는 표현식만 이렇게 감싼다. 부작용이 있거나 다른 로직이 의존하는 코드를 감싸면 애플리케이션 동작이 로깅 구성에 좌우되며, 이는 대개 찾기 어려운 버그의 원인이 된다.

그렇더라도 `Enabled`의 결과는 고정되어 있지 않다는 점에 유의한다. 구성이 바뀌면 시간에 따라 달라질 수 있으므로, 로그 레코드마다 평가해야 하며 캐시해서는 안 된다.

규범적인 API 지침은 [Logs API 명세](/docs/specs/otel/logs/api/#enabled)를 참고한다.

## OpenTelemetry 로깅 컴포넌트

다음 개념과 컴포넌트가 OpenTelemetry의 로깅 지원을 이룬다.

<a id="log-appender--bridge"></a>

### 로그 어펜더 / 브리지

애플리케이션 개발자는 **Logs Bridge API**를 직접 호출하지 않아야 한다. 이 API는 로깅 라이브러리 작성자가 로그 어펜더 / 브리지를 만들 수 있도록 제공되기 때문이다. 대신 원하는 로깅 라이브러리를 사용하고, OpenTelemetry LogRecordExporter로 로그를 내보낼 수 있는 로그 어펜더(또는 로그 브리지)를 사용하도록 구성하면 된다.

OpenTelemetry 언어 SDK가 이 기능을 제공한다.

<a id="logger-provider"></a>

### 로거 프로바이더

> **Logs Bridge API**의 일부이며, 로깅 라이브러리를 작성하는 경우에만 사용해야
> 한다.

로거 프로바이더(`LoggerProvider`라고 부르기도 한다)는 `Logger`를 만드는 팩토리다. 대부분의 경우 로거 프로바이더는 한 번 초기화되며 수명 주기가 애플리케이션의 수명 주기와 같다. 로거 프로바이더를 초기화할 때 리소스와 익스포터도 초기화한다.

### 로거

> **Logs Bridge API**의 일부이며, 로깅 라이브러리를 작성하는 경우에만 사용해야
> 한다.

로거는 로그 레코드를 생성한다. 로거는 로그 프로바이더에서 만든다.

### 로그 레코드 익스포터

로그 레코드 익스포터는 로그 레코드를 소비자에게 보낸다. 소비자는 디버깅과 개발 중에 쓰는 표준 출력, OpenTelemetry 컬렉터, 또는 원하는 오픈 소스나 벤더 백엔드일 수 있다.

### 로그 레코드

로그 레코드는 이벤트를 기록한 것이다. OpenTelemetry의 로그 레코드에는 두 종류의 필드가 있다.

- 특정 타입과 의미를 가진 이름 있는 최상위 필드
- 임의의 값과 타입을 갖는 리소스 및 속성 필드

최상위 필드는 다음과 같다.

| 필드 이름 | 설명 |
| -------------------- | ---------------------------------------------------- |
| Timestamp | 이벤트가 발생한 시각. |
| ObservedTimestamp | 이벤트가 관측된 시각. |
| TraceId              | Request trace ID.                                    |
| SpanId               | Request span ID.                                     |
| TraceFlags | W3C 트레이스 플래그. |
| SeverityText | 심각도 텍스트(로그 레벨이라고도 한다). |
| SeverityNumber | 심각도의 숫자 값. |
| Body | 로그 레코드의 본문. |
| Resource | 로그의 소스를 설명한다. |
| InstrumentationScope | 로그를 방출한 범위를 설명한다. |
| Attributes | 이벤트에 대한 추가 정보. |
| EventName | 이벤트의 클래스나 유형을 식별하는 이름. |

로그 레코드와 로그 필드의 자세한 내용은 [로그 데이터 모델](/docs/specs/otel/logs/data-model/)을 참고한다.

### 명세

OpenTelemetry의 로그를 더 알아보려면 [로그 명세](/docs/specs/otel/overview/#log-signal)를 참고한다.
