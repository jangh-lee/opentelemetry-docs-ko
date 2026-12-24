---
title: Email 서비스
sidebar:
  label: Email
---

이 서비스는 주문이 접수되면 사용자에게 확인 이메일을 보낸다.

[Email 서비스 소스](https://github.com/open-telemetry/opentelemetry-demo/blob/main/src/email/)

## 트레이싱 초기화하기

핵심 OpenTelemetry SDK와 익스포터 Ruby gem, 그리고 자동 계측 라이브러리에 필요한 gem(예: Sinatra)을 require해야 한다.

```ruby
require "opentelemetry/sdk"
require "opentelemetry/exporter/otlp"
require "opentelemetry/instrumentation/sinatra"
```

Ruby SDK는 OpenTelemetry 표준 환경 변수를 사용해 OTLP 내보내기, 리소스 속성, 서비스 이름을 자동으로 구성한다. OpenTelemetry SDK를 초기화할 때 사용할 자동 계측 라이브러리(예: Sinatra)도 지정한다.

```ruby
OpenTelemetry::SDK.configure do |c|
  c.use "OpenTelemetry::Instrumentation::Sinatra"
end
```

## 트레이스

### 자동 계측된 스팬에 속성 추가하기

자동 계측된 코드가 실행되는 동안에는 컨텍스트에서 현재 스팬을 가져올 수 있다.

```ruby
current_span = OpenTelemetry::Trace.current_span
```

스팬에 여러 속성을 추가하려면 스팬 객체의 `add_attributes`를 사용한다.

```ruby
current_span.add_attributes({
  "demo.order.id" => data.order.order_id,
})
```

속성 하나만 추가할 때는 스팬 객체의 `set_attribute`를 사용할 수 있다.

```ruby
span.set_attribute("demo.order.id", data.order.order_id)
```

### 새 스팬 생성하기

OpenTelemetry Tracer 객체의 `in_span`을 사용해 새 스팬을 생성하고 활성 컨텍스트에 넣을 수 있다. `do..end` 블록과 함께 사용하면 블록 실행이 끝날 때 스팬이 자동으로 종료된다.

```ruby
tracer = OpenTelemetry.tracer_provider.tracer('email')
tracer.in_span("send_email") do |span|
  # 여기에 스팬 컨텍스트 안의 로직을 작성한다
end
```

## 메트릭

### 메트릭 초기화하기

OpenTelemetry Metrics SDK와 OTLP 메트릭 익스포터는 `email_server.rb` 파일의 루트 수준에서 초기화한다. 먼저 `require` 문으로 이들을 불러와야 한다.

```ruby
require "opentelemetry-metrics-sdk"
require "opentelemetry-exporter-otlp-metrics"
```

Ruby SDK는 OpenTelemetry 표준 환경 변수를 사용해 OTLP 내보내기, 리소스 속성, 서비스 이름을 자동으로 구성한다. OpenTelemetry Metrics SDK를 초기화할 때는 미터 프로바이더와 메트릭 리더도 구성해야 한다.

```ruby
otlp_metric_exporter = OpenTelemetry::Exporter::OTLP::Metrics::MetricsExporter.new
OpenTelemetry.meter_provider.add_metric_reader(otlp_metric_exporter)
meter = OpenTelemetry.meter_provider.meter("email")
```

미터 프로바이더가 있으면 미터를 사용할 수 있고, 이 미터로 전역 메트릭(예: `counter`)을 만들 수 있다.

```ruby
$confirmation_counter = meter.create_counter("demo.notification.confirmations", unit: "1", description: "Counts the number of order confirmation emails sent")
```

### 사용자 정의 메트릭

현재 제공되는 사용자 정의 메트릭은 다음과 같다.

- `demo.notification.confirmations`: 발송한 주문 확인 이메일의 누적 개수

## 로그

### 로그 초기화하기

OpenTelemetry Logs SDK와 OTLP 로그 익스포터는 `email_server.rb` 파일의 루트 수준에서 초기화한다. 먼저 `require` 문으로 이들을 불러와야 한다.

```ruby
require "opentelemetry-logs-sdk"
require "opentelemetry-exporter-otlp-logs"
```

Ruby SDK는 OpenTelemetry 표준 환경 변수를 사용해 OTLP 내보내기, 리소스 속성, 서비스 이름을 자동으로 구성한다. OpenTelemetry Logs SDK를 초기화할 때는 전역 로거를 만들기 위한 로거 프로바이더가 필요하다.

```ruby
$logger = OpenTelemetry.logger_provider.logger(name: 'email')
```

### 구조화된 로그 생성하기

로거의 `on_emit` 메서드로 구조화된 로그를 작성할 수 있다. `severity_text`(예: `INFO`, `ERROR`), 사람이 읽을 수 있는 `body`, 이벤트 종류를 식별하는 `event_name`, 그리고 나중에 로그를 조회할 때 도움이 되는 `demo.order.id` 속성을 포함한다.

```ruby
$logger.on_emit(
  timestamp: Time.now,
  severity_text: 'INFO',
  body: 'Order confirmation email sent',
  attributes: { 'demo.order.id' => data.order.order_id },
  event_name: 'email.confirmation_sent',
)
```

## 기능 플래그

서비스는 OpenFeature SDK를 통해 `emailMemoryLeak` [기능 플래그](/docs/demo/feature-flags/)를 읽는다. `FLAGD_PROTOCOL` 환경 변수는 서비스가 flagd에 연결하는 방식을 선택한다. flagd gRPC 프로바이더(`grpc`, 기본값) 또는 `FLAGD_HOST`와 `FLAGD_OFREP_PORT`를 사용하는 OFREP 프로바이더(`ofrep`)다.

플래그는 `send_email` 스팬 안에서 평가한다. OFREP 프로바이더에는 타기팅 키가 필요하므로, 평가 컨텍스트에 주문 ID를 전달한다.
