---
title: 시작하기
description: 5분 안에 앱에서 텔레메트리를 받아 본다!
---

이 페이지에서는 Ruby에서 OpenTelemetry를 시작하는 방법을 설명한다.

간단한 애플리케이션을 계측해 [트레이스](/docs/concepts/signals/traces/)를 콘솔로 내보내는 방법을 배운다.

## 사전 요구 사항

다음이 로컬에 설치되어 있는지 확인한다.

- CRuby >= `3.1`, JRuby >= `9.3.2.0`, 또는 TruffleRuby >= `22.1`
- [Bundler](https://bundler.io/)

:::caution
테스트는 했지만 현재 `jruby`와 `truffleruby` 지원은 가능한 범위 내에서만 제공한다(best-effort).
:::

## 예제 애플리케이션

다음 예시는 기본적인 [Rails](https://rubyonrails.org/) 애플리케이션을 사용한다. Rails를 쓰지 않아도 괜찮다. OpenTelemetry Ruby는 Sinatra, Rack 같은 다른 웹 프레임워크와도 함께 쓸 수 있다. 지원하는 프레임워크용 라이브러리 전체 목록은 [레지스트리](/ecosystem/registry/?component=instrumentation&language=ruby)를 참고한다.

더 정교한 예시는 [예시](https://github.com/open-telemetry/opentelemetry-ruby/tree/main/examples)를 참고한다.

### 의존성

먼저 Rails를 설치한다.

```sh
gem install rails
```

### 애플리케이션 만들기

`dice-ruby`라는 API 전용 애플리케이션을 새로 만들고, 새로 생성된 `dice-ruby` 폴더로 이동한다.

```sh
rails new --api dice-ruby
cd dice-ruby
```

주사위를 굴리는 컨트롤러를 만든다.

```sh
rails generate controller dice
```

이렇게 하면 `app/controllers/dice_controller.rb` 파일이 생성된다. 원하는 편집기에서 이 파일을 열고 다음 코드로 수정한다.

```ruby
class DiceController < ApplicationController
  def roll
    render json: rand(1..6).to_s
  end
end
```

다음으로 `config/routes.rb` 파일을 열고 다음 코드를 추가한다.

```ruby
Rails.application.routes.draw do
  get 'rolldice', to: 'dice#roll'
end
```

다음 명령으로 애플리케이션을 실행하고 웹 브라우저에서 <http://localhost:8080/rolldice>를 열어 동작하는지 확인한다.

```sh
rails server -p 8080
```

모두 정상이면 1에서 6 사이의 숫자가 반환된다. 이제 애플리케이션을 중지하고 OpenTelemetry로 계측할 수 있다.

### 계측

`opentelemetry-sdk`와 `opentelemetry-instrumentation-all` 패키지를 설치한다.

```sh
bundle add opentelemetry-sdk opentelemetry-instrumentation-all
```

`opentelemetry-instrumentation-all`을 포함하면 Rails, Sinatra, 여러 HTTP 라이브러리 등의 [계측](https://github.com/open-telemetry/opentelemetry-ruby-contrib/tree/main/instrumentation)을 사용할 수 있다.

Rails 애플리케이션에서는 보통 Rails initializer에서 OpenTelemetry를 초기화한다. 다른 Ruby 서비스에서는 시작 과정의 가능한 한 이른 시점에 초기화한다.

`config/initializers/opentelemetry.rb`라는 파일을 만들고 다음 코드를 넣는다.

```ruby
# config/initializers/opentelemetry.rb
require 'opentelemetry/sdk'
require 'opentelemetry/instrumentation/all'
OpenTelemetry::SDK.configure do |c|
  c.service_name = 'dice-ruby'
  c.use_all() # enables all instrumentation!
end
```

`c.use_all()` 호출은 `instrumentation/all` 패키지의 모든 계측을 활성화한다. 더 세부적인 구성이 필요하면 [특정 계측 라이브러리 구성](/docs/languages/ruby/libraries/#configuring-specific-instrumentation-libraries)을 참고한다.

### 계측한 앱 실행

이제 계측한 앱을 실행하고 우선 콘솔에 출력하게 할 수 있다.

```sh
env OTEL_TRACES_EXPORTER=console rails server -p 8080
```

웹 브라우저에서 <http://localhost:8080/rolldice>를 열고 페이지를 몇 번 새로 고친다. 다음과 같은 스팬이 콘솔에 출력된다.

```ruby
#<struct OpenTelemetry::SDK::Trace::SpanData
 name="DiceController#roll",
 kind=:server,
 status=#<OpenTelemetry::Trace::Status:0x000000010587fc48 @code=1, @description="">,
 parent_span_id="\x00\x00\x00\x00\x00\x00\x00\x00",
 total_recorded_attributes=8,
 total_recorded_events=0,
 total_recorded_links=0,
 start_timestamp=1683555544407294000,
 end_timestamp=1683555544464308000,
 attributes=
  {"http.method"=>"GET",
   "http.host"=>"localhost:8080",
   "http.scheme"=>"http",
   "http.target"=>"/rolldice",
   "http.user_agent"=>"curl/7.87.0",
   "code.namespace"=>"DiceController",
   "code.function"=>"roll",
   "http.status_code"=>200},
 links=nil,
 events=nil,
 resource=
  #<OpenTelemetry::SDK::Resources::Resource:0x000000010511d1f8
   @attributes=
    {"service.name"=>"<YOUR_SERVICE_NAME>",
     "process.pid"=>83900,
     "process.command"=>"bin/rails",
     "process.runtime.name"=>"ruby",
     "process.runtime.version"=>"3.2.2",
     "process.runtime.description"=>"ruby 3.2.2 (2023-03-30 revision e51014f9c0) [arm64-darwin22]",
     "telemetry.sdk.name"=>"opentelemetry",
     "telemetry.sdk.language"=>"ruby",
     "telemetry.sdk.version"=>"1.2.0"}>,
 instrumentation_scope=#<struct OpenTelemetry::SDK::InstrumentationScope name="OpenTelemetry::Instrumentation::Rack", version="0.23.0">,
 span_id="\xA7\xF0\x9B#\b[\xE4I",
 trace_id="\xF3\xDC\b8\x91h\xB0\xDF\xDEn*CH\x9Blf",
 trace_flags=#<OpenTelemetry::Trace::TraceFlags:0x00000001057b7b08 @flags=1>,
 tracestate=#<OpenTelemetry::Trace::Tracestate:0x00000001057b67f8 @hash={}>>
```

## 다음 단계

서비스 하나에 트레이싱을 추가한 것은 훌륭한 첫걸음이다. OpenTelemetry는 더 깊은 인사이트를 얻을 수 있는 기능을 몇 가지 더 제공한다!

- [익스포터](/docs/languages/ruby/exporters/)를 사용하면 원하는 백엔드로 데이터를 내보낼 수 있다.
- [컨텍스트 전파](/docs/languages/ruby/instrumentation/#context-propagation)는 OpenTelemetry에서 가장
  강력한 개념 중 하나일 것이다. 단일 서비스 트레이스를
  *분산 트레이스*로 확장해, OpenTelemetry 벤더가 프로세스와 네트워크 경계를
  넘어 요청을 처음부터 끝까지 시각화할 수 있게 해 준다.
- [스팬 이벤트](/docs/languages/ruby/instrumentation/#add-span-events)를 사용하면 스팬의 수명 동안 "어떤 일이 일어났음"을
  나타내는, 사람이 읽을 수 있는 메시지를 추가할 수 있다.
- [계측](/docs/languages/ruby/instrumentation/)을 사용하면 도메인 특화 데이터로
  트레이스를 풍부하게 만들 수 있다.
- [OpenTelemetry Demo](/docs/demo/)에는 Ruby 기반
  [Email Service](/docs/demo/services/email/)가 포함되어 있다.
