---
title: 계측
description: OpenTelemetry Ruby의 계측
---

[계측](/docs/concepts/instrumentation/)은 앱에 옵저버빌리티 코드를 직접 추가하는
작업이다.

앱을 계측한다면 해당 언어의 OpenTelemetry SDK를 사용해야 한다. SDK로
OpenTelemetry를 초기화하고 API로 코드를 계측한다. 그러면 앱과, 설치한 라이브러리 중
계측이 함께 제공되는 것에서 텔레메트리가 내보내진다.

라이브러리를 계측한다면 해당 언어의 OpenTelemetry API 패키지만 설치한다.
라이브러리는 스스로 텔레메트리를 내보내지 않으며, OpenTelemetry SDK를 사용하는
앱의 일부일 때만 내보낸다. 라이브러리 계측에 대한 자세한 내용은
[라이브러리](/docs/concepts/instrumentation/libraries/)를 참고한다.

OpenTelemetry API와 SDK에 대한 자세한 내용은
[명세](/docs/specs/otel/)를 참고한다.

## 준비

먼저 SDK 패키지가 설치되어 있는지 확인한다.

```sh
gem install opentelemetry-sdk
```

그런 다음 프로그램이 초기화될 때 실행되는 구성 코드를 넣는다. 서비스 이름을 구성해(예: `OTEL_SERVICE_NAME` 환경 변수) `service.name`이 설정되도록 한다.

계측을 하나씩 활성화하지 않고 널리 쓰이는 여러 라이브러리를 계측하려면 `opentelemetry-instrumentation-all`을 사용한다.

```sh
gem install opentelemetry-instrumentation-all
```

그런 다음 사용할 수 있는 계측을 활성화하도록 SDK를 구성한다.

```ruby
require 'opentelemetry/sdk'
OpenTelemetry::SDK.configure do |c|
  c.use_all
end
```

:::tip
Ruby on Rails 앱에서는 이 구성을 `config/initializers/opentelemetry.rb`에 둘 수 있다.
:::

이 방식은 지원하는 라이브러리 계측을 자동으로 활성화한다. 따라서 보통은 아래 [트레이스](#traces) 절의 계측별 단계를 따를 필요가 없다. 다만 배포 환경에 맞는 익스포터와 환경 변수는 구성해야 할 수 있다.

<a id="traces"></a>

## 트레이스

<a id="acquiring-a-tracer"></a>

### 트레이서 얻기

[트레이싱](/docs/concepts/signals/traces/)을 시작하려면 [`TracerProvider`](/docs/concepts/signals/traces/#tracer-provider)에서 가져온 [`Tracer`](/docs/concepts/signals/traces/#tracer)가 초기화되어 있어야 한다.

가장 쉽고 흔한 방법은 전역에 등록된 TracerProvider를 사용하는 것이다. Rails 앱처럼 [계측 라이브러리](/docs/languages/ruby/libraries/)를 사용하면 TracerProvider가 자동으로 등록된다.

```ruby
# Rails 앱이라면 이 코드는 config/initializers/opentelemetry.rb에 둔다
require "opentelemetry/sdk"

OpenTelemetry::SDK.configure do |c|
  c.service_name = '<YOUR_SERVICE_NAME>'
end

# 이제 코드 전체에서 'Tracer'를 사용할 수 있다
MyAppTracer = OpenTelemetry.tracer_provider.tracer('<YOUR_TRACER_NAME>')
```

`Tracer`를 가져왔으면 코드를 직접 트레이싱할 수 있다.

### 현재 스팬 가져오기

프로그램 어딘가에서 현재 [스팬](/docs/concepts/signals/traces/#spans)에 정보를 추가하는 일은 아주 흔하다. 이렇게 하려면 현재 스팬을 가져와 [속성](/docs/concepts/signals/traces/#attributes)을 추가한다.

```ruby
require "opentelemetry/sdk"

def track_extended_warranty(extended_warranty)
  # 현재 스팬을 가져온다
  current_span = OpenTelemetry::Trace.current_span

  # 그리고 유용한 정보를 추가한다!
  current_span.add_attributes({
    "com.extended_warranty.id" => extended_warranty.id,
    "com.extended_warranty.timestamp" => extended_warranty.timestamp
  })
end
```

<a id="creating-new-spans"></a>

### 새 스팬 만들기

[스팬](/docs/concepts/signals/traces/#spans)을 만들려면 [구성된 `Tracer`](#acquiring-a-tracer)가 필요하다.

보통 새 스팬을 만들 때는 그 스팬을 활성(현재) 스팬으로 만들고 싶을 것이다. 이때는 `in_span`을 사용한다.

```ruby
require "opentelemetry/sdk"

def do_work
  MyAppTracer.in_span("do_work") do |span|
    # 'do_work' 스팬이 추적할 작업을 수행한다!
  end
end
```

예외가 `in_span` 블록 밖으로 빠져나가면 트레이서는 기본적으로 스팬에 예외를 기록하고, 스팬 상태를 `Error`로 설정한 뒤 예외를 다시 발생시킨다. `in_span` 메서드에 `record_exception: false` 인수를 넘기면 자동 예외 기록을 끌 수 있다.

블록 안에서 예외를 rescue하고 다시 발생시키지 않는다면, 필요에 따라 스팬 상태를 설정하고 예외를 직접 기록한다.

```ruby
MyAppTracer.in_span("do_work") do |span|
  begin
    # 예외가 발생할 수 있는 작업 수행
  rescue StandardError => e
    span.status = OpenTelemetry::Trace::Status.error(e.message)
    span.record_exception(e)

    # 대체 값을 반환하는 것처럼, 예외를 다시 발생시키지 않고 처리한다.
  end
end
```

### 중첩 스팬 만들기

다른 작업의 일부로 추적하고 싶은 별개의 하위 작업이 있다면, 그 관계를 나타내는 중첩 [스팬](/docs/concepts/signals/traces/#spans)을 만들 수 있다.

```ruby
require "opentelemetry/sdk"

def parent_work
  MyAppTracer.in_span("parent") do |span|
    # 'parent' 스팬이 추적할 작업을 수행한다!

    child_work

    # 이후에 추가 작업을 수행한다
  end
end

def child_work
  MyAppTracer.in_span("child") do |span|
    # 'child' 스팬이 추적할 작업을 수행한다!
  end
end
```

앞의 예시에서는 `parent`와 `child`라는 스팬 두 개를 만들며, `child`는 `parent` 아래에 중첩된다. 트레이스 시각화 도구에서 이 스팬들이 있는 트레이스를 보면 `child`가 `parent` 아래에 중첩되어 표시된다.

### 스팬에 속성 추가

[속성](/docs/concepts/signals/traces/#attributes)을 사용하면 [스팬](/docs/concepts/signals/traces/#spans)에 키/값 쌍을 붙여, 추적 중인 현재 작업의 정보를 더 담을 수 있다.

`set_attribute`로 스팬에 속성 하나를 추가할 수 있다.

```ruby
require "opentelemetry/sdk"

current_span = OpenTelemetry::Trace.current_span

current_span.set_attribute("animals", ["elephant", "tiger"])
```

`add_attributes`로 속성 맵을 추가할 수 있다.

```ruby
require "opentelemetry/sdk"

current_span = OpenTelemetry::Trace.current_span

current_span.add_attributes({
  "my.cool.attribute" => "a value",
  "my.first.name" => "Oscar"
})
```

[스팬을 생성할 때](#creating-new-spans) 속성을 추가할 수도 있다.

```ruby
require "opentelemetry/sdk"

MyAppTracer.in_span('foo', attributes: { "hello" => "world", "some.number" => 1024 }) do |span|
  #  스팬으로 작업을 수행한다
end
```

> &#9888; 스팬은 변경할 때 잠금이 필요한 스레드 안전 자료 구조다. 따라서
> `set_attribute`를 여러 번 호출하지 말고, 스팬을 생성할 때나 기존 스팬의
> `add_attributes`에서 Hash로 속성을 한꺼번에 지정하는 것이 좋다.
>
> &#9888; 샘플링 결정은 스팬을 생성하는 시점에 이루어진다. 샘플러가 스팬의
> 샘플링 여부를 정할 때 스팬 속성을 고려한다면, 그 속성은 _반드시_ 스팬
> 생성 시점에 전달해야 한다. 생성 이후에 추가한 속성은 샘플러가 볼 수 없다.
> 샘플링 결정이 이미
> 내려졌기 때문이다.

### 시맨틱 속성 추가

[시맨틱 속성](/docs/specs/semconv/general/trace/)은 흔한 종류의 데이터에 잘 알려진 이름 규칙을 미리 정의한 [속성](/docs/concepts/signals/traces/#attributes)이다. 시맨틱 속성을 사용하면 이런 정보를 시스템 전반에서 표준화할 수 있다.

Ruby에서 시맨틱 속성을 사용하려면 알맞은 gem을 추가한다.

```sh
gem install opentelemetry-semantic_conventions
```

그러면 코드에서 사용할 수 있다.

```ruby
require 'opentelemetry/sdk'
require 'opentelemetry/semantic_conventions'

current_span = OpenTelemetry::Trace.current_span

current_span.add_attributes({
  OpenTelemetry::SemanticConventions::Trace::HTTP_METHOD => "GET",
  OpenTelemetry::SemanticConventions::Trace::HTTP_URL => "https://opentelemetry.io/",
})
```

<a id="add-span-events"></a>

### 스팬 이벤트 추가

[스팬 이벤트](/docs/concepts/signals/traces/#span-events)는 스팬의 수명 동안 "어떤 일이 일어났음"을 나타내는, 사람이 읽을 수 있는 메시지다. 예를 들어 뮤텍스로 보호되는 리소스에 배타적으로 접근해야 하는 함수를 생각해 보자. 두 지점에서 이벤트를 만들 수 있다. 하나는 리소스 접근을 시도할 때고, 다른 하나는 뮤텍스를 획득할 때다.

```ruby
require "opentelemetry/sdk"

span = OpenTelemetry::Trace.current_span

span.add_event("Acquiring lock")
if mutex.try_lock
  span.add_event("Got lock, doing work...")
  # 여기에 코드를 작성한다
  span.add_event("Releasing lock")
else
  span.add_event("Lock already in use")
end
```

이벤트의 유용한 특징은 타임스탬프가 스팬 시작 시점으로부터의 오프셋으로 표시되어, 이벤트 사이에 얼마나 시간이 지났는지 쉽게 볼 수 있다는 점이다.

이벤트는 자체 속성도 가질 수 있다. 예를 들면 다음과 같다.

```ruby
require "opentelemetry/sdk"

span.add_event("Cancelled wait due to external signal", attributes: {
  "pid" => 4328,
  "signal" => "SIGHUP"
})
```

### 스팬 링크 추가

[스팬](/docs/concepts/signals/traces/#spans)은 다른 스팬과 인과 관계로 연결하는 [스팬 링크](/docs/concepts/signals/traces/#span-links)를 0개 이상 가지고 생성할 수 있다. 링크를 만들려면 [스팬 컨텍스트](/docs/concepts/signals/traces/#span-context)가 필요하다.

```ruby
require "opentelemetry/sdk"

span_to_link_from = OpenTelemetry::Trace.current_span

link = OpenTelemetry::Trace::Link.new(span_to_link_from.context)

MyAppTracer.in_span("new-span", links: [link])
  # 'new_span'이 추적할 작업을 수행한다

  # 'new_span'의 링크는 링크 대상 스팬과 인과 관계로 연결하지만,
  # 반드시 자식 스팬인 것은 아니다.
end
```

스팬 링크는 하위 작업을 비동기로 호출하는 장시간 실행 작업처럼, 어떤 식으로든 관련된 서로 다른 트레이스를 연결할 때 자주 사용한다.

추가 속성을 지정해 링크를 만들 수도 있다.

```ruby
link = OpenTelemetry::Trace::Link.new(span_to_link_from.context, attributes: { "some.attribute" => 12 })
```

<a id="set-span-status"></a>

### 스팬 상태 설정하기

[스팬](/docs/concepts/signals/traces/#spans)에는
[상태(Status)](/docs/concepts/signals/traces/#span-status)를 설정할 수 있으며, 보통
스팬이 성공적으로 완료되지 않았음을 나타내는 `Error`를 지정하는 데 사용한다.
기본적으로 모든 스팬은 `Unset`이며, 이는 스팬이 오류 없이 완료되었음을 뜻한다.
`Ok` 상태는 기본값 `Unset`("오류 없음")에 맡기지 않고 스팬을 성공으로 명시해야 할
때를 위한 것이다.

상태는 스팬이 끝나기 전 언제든지 설정할 수 있다.

```ruby
require "opentelemetry/sdk"

current_span = OpenTelemetry::Trace.current_span

begin
  1/0 # something that obviously fails
rescue
  current_span.status = OpenTelemetry::Trace::Status.error("error message here!")
end
```

### 스팬에 예외 기록

예외가 발생하면 기록해 두는 것이 좋다. [스팬 상태 설정](#set-span-status)과 함께 하는 것을 권장한다.

```ruby
require "opentelemetry/sdk"

current_span = OpenTelemetry::Trace.current_span

begin
  1/0 # something that obviously fails
rescue Exception => e
  current_span.status = OpenTelemetry::Trace::Status.error("error message here!")
  current_span.record_exception(e)
end
```

예외를 기록하면 현재 스팬에 [스팬 이벤트](/docs/concepts/signals/traces/#span-events)가 생성되며, 이 스팬 이벤트에는 스택 트레이스가 속성으로 담긴다.

추가 속성과 함께 예외를 기록할 수도 있다.

```ruby
current_span.record_exception(ex, attributes: { "some.attribute" => 12 })
```

<a id="context-propagation"></a>

### 컨텍스트 전파

> 분산 트레이싱은 트레이스라고 하는 단일 요청이 애플리케이션을 구성하는
> 서비스들에서 처리되는 과정을 추적한다. 분산 트레이스는 프로세스, 네트워크,
> 보안 경계를 넘나든다. [용어집](/docs/concepts/glossary/)

이를 위해서는 트레이스 식별자를 원격 프로세스로 보내는 메커니즘인 *컨텍스트 전파*가 필요하다.

> &#8505; 서비스가 자동 계측된 라이브러리를 활용한다면 OpenTelemetry Ruby
> SDK가 컨텍스트 전파를 처리한다. 자세한 내용은
> [README](https://github.com/open-telemetry/opentelemetry-ruby-contrib/tree/main/instrumentation)를 참고한다.

네트워크로 트레이스 컨텍스트를 전파하려면 전파자를 OpenTelemetry SDK에 등록해야 한다. W3 TraceContext와 Baggage 전파자는 기본으로 구성된다. 운영자는 `OTEL_PROPAGATORS` 환경 변수를 쉼표로 구분한 [전파자](https://github.com/open-telemetry/opentelemetry-ruby/tree/main/propagator) 목록으로 설정해 이 값을 덮어쓸 수 있다. 예를 들어 B3 전파를 추가하려면 지원하려는 전파 형식 전체 목록을 `OTEL_PROPAGATORS`에 설정한다.

```sh
export OTEL_PROPAGATORS=tracecontext,baggage,b3
```

`tracecontext`와 `baggage` 이외의 전파자는 다음처럼 Gemfile에 gem 의존성으로 추가해야 한다.

```ruby
gem 'opentelemetry-propagator-b3'
```

## 메트릭

메트릭 API와 SDK는 현재 개발 중이다.

## 로그

로그 API와 SDK는 현재 개발 중이다.

Ruby 표준 `Logger`로 내보내는 애플리케이션 로그를 수집하려면 로거 계측 패키지를 설치한다.

```sh
gem install opentelemetry-instrumentation-logger
```

설치한 뒤에는 로그를 지원하는 익스포터/엔드포인트가 구성되어 있는지 확인한다. 예를 들면 다음 절에서 안내하는 익스포터 구성을 사용한다.

## 다음 단계

[텔레메트리 데이터를 내보낼](/docs/languages/ruby/exporters/) 적절한 익스포터를 구성해 하나 이상의 텔레메트리 백엔드로 보내는 것도 좋다.
