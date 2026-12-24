---
title: 계측 라이브러리 사용하기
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

- [dalli](https://github.com/petergoldstein/dalli/blob/main/README.md)
- [elasticsearch](https://www.elastic.co/guide/en/elasticsearch/client/ruby-api/current/opentelemetry.html)

:::note[도움을 기다립니다]
OpenTelemetry를 네이티브로 통합한 Ruby 라이브러리를 알고 있다면 [알려주기 바란다](https://github.com/open-telemetry/opentelemetry.io/issues/new/choose).
:::

## 계측 라이브러리 사용

라이브러리가 OpenTelemetry를 기본 제공하지 않는다면
[계측 라이브러리](/docs/specs/otel/glossary/#instrumentation-library)를 사용해
라이브러리나 프레임워크의 텔레메트리 데이터를 생성할 수 있다.

예를 들어 Rails를 사용하면서 [`opentelemetry-instrumentation-rails`](https://rubygems.org/gems/opentelemetry-instrumentation-rails/)를 활성화하면, 실행 중인 Rails 앱이 컨트롤러로 들어오는 요청의 텔레메트리 데이터를 자동으로 생성한다.

### 모든 계측 라이브러리 구성

OpenTelemetry Ruby는 모든 Ruby 기반 계측 라이브러리를 하나로 묶은 메타패키지 [`opentelemetry-instrumentation-all`](https://rubygems.org/gems/opentelemetry-instrumentation-all)을 제공한다. 최소한의 노력으로 모든 라이브러리에 텔레메트리를 추가할 수 있는 편리한 방법이다.

```sh
gem 'opentelemetry-sdk'
gem 'opentelemetry-exporter-otlp'
gem 'opentelemetry-instrumentation-all'
```

그리고 애플리케이션 라이프사이클 초반에 구성한다. 아래는 Rails initializer를 사용하는 예시다.

```ruby
# config/initializers/opentelemetry.rb
require 'opentelemetry/sdk'
require 'opentelemetry/exporter/otlp'
require 'opentelemetry/instrumentation/all'
OpenTelemetry::SDK.configure do |c|
  c.service_name = '<YOUR_SERVICE_NAME>'
  c.use_all() # enables all instrumentation!
end
```

이렇게 하면 모든 계측 라이브러리를 설치하고, 앱에서 사용하는 라이브러리에 해당하는 것을 활성화한다.

### 특정 계측 라이브러리의 구성 덮어쓰기

모든 계측을 활성화하되 특정 계측의 구성만 덮어쓰려면 구성 맵 파라미터와 함께 `use_all`을 호출한다. 이 맵에서 키는 라이브러리를, 값은 그 라이브러리의 구성 파라미터를 나타낸다.

예를 들어 `Redis` 계측을 _제외한_ 모든 계측을 앱에 설치하는 방법은 다음과 같다.

```ruby
require 'opentelemetry/sdk'
require 'opentelemetry/instrumentation/all'

OpenTelemetry::SDK.configure do |c|
  config = {'OpenTelemetry::Instrumentation::Redis' => { enabled: false }}
  c.use_all(config)
end
```

더 많은 계측을 덮어쓰려면 `config` 맵에 항목을 추가한다.

#### 환경 변수로 특정 계측 라이브러리의 구성 덮어쓰기

환경 변수로 특정 계측 라이브러리를 비활성화할 수도 있다. 환경 변수로 비활성화한 계측은 로컬 구성보다 우선한다. 환경 변수 이름 규칙은 라이브러리 이름을 대문자로 바꾸고 `::`를 밑줄로 바꾼 다음, `OPENTELEMETRY`를 `OTEL_LANG`으로 줄이고 `_ENABLED`를 덧붙이는 것이다.

예를 들어 `OpenTelemetry::Instrumentation::Sinatra`의 환경 변수 이름은 `OTEL_RUBY_INSTRUMENTATION_SINATRA_ENABLED`다.

```bash
export OTEL_RUBY_INSTRUMENTATION_SINATRA_ENABLED=false
```

<a id="configuring-specific-instrumentation-libraries"></a>

### 특정 계측 라이브러리 구성

특정 계측 라이브러리만 골라 설치해 사용하는 방식을 원한다면 그렇게 할 수도 있다. 예를 들어 `Sinatra`와 `Faraday`만 사용하고 `Faraday`에는 추가 구성 파라미터를 지정하는 방법은 다음과 같다.

먼저 사용하려는 특정 계측 라이브러리를 설치한다.

```sh
gem install opentelemetry-instrumentation-sinatra
gem install opentelemetry-instrumentation-faraday
```

그런 다음 구성한다.

```ruby
require 'opentelemetry/sdk'

# 호환되는 모든 계측을 기본 구성으로 설치한다
OpenTelemetry::SDK.configure do |c|
  c.use 'OpenTelemetry::Instrumentation::Sinatra'
  c.use 'OpenTelemetry::Instrumentation::Faraday', { opt: 'value' }
end
```

#### 환경 변수로 특정 계측 라이브러리 구성

환경 변수로 특정 계측 라이브러리의 옵션을 정의할 수도 있다. 관례상 환경 변수 이름은 계측 이름을 대문자로 바꾸고 `::`를 밑줄로 바꾼 다음, `OPENTELEMETRY`를 `OTEL_{LANG}`으로 줄이고 `_CONFIG_OPTS`를 덧붙인 것이다.

예를 들어 `OpenTelemetry::Instrumentation::Faraday`의 환경 변수 이름은 `OTEL_RUBY_INSTRUMENTATION_FARADAY_CONFIG_OPTS`다. 값을 `peer_service=new_service;span_kind=client`로 설정하면 [앞 절](#configuring-specific-instrumentation-libraries)에서 Faraday에 설정한 옵션을 덮어쓴다.

```bash
export OTEL_RUBY_INSTRUMENTATION_FARADAY_CONFIG_OPTS="peer_service=new_service;span_kind=client"
```

다음 표는 옵션의 데이터 타입별로 허용되는 값 형식을 보여준다.

| 데이터 타입 | 값 | 예시 |
| --------- | -------------------------- | ---------------- |
| Array | `,`로 구분한 문자열 | `option=a,b,c,d` |
| Boolean | true/false | `option=true` |
| Integer   | string                     | `option=string`  |
| String    | string                     | `option=string`  |
| Enum      | string                     | `option=string`  |
| Callable | 허용 안 됨 | N\A |

### 다음 단계

계측 라이브러리는 Ruby 앱에 관한 유용한 텔레메트리 데이터를 많이 생성하는 가장 쉬운 방법이다. 하지만 애플리케이션 로직에 특화된 데이터는 생성하지 않는다! 그러려면 직접 작성한 [계측 코드](/docs/languages/ruby/instrumentation/)로 계측 라이브러리의 계측을 보강해야 한다.
