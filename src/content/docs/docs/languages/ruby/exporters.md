---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [Ruby용 익스포터 목록](/ecosystem/registry/?component=exporter&language=ruby)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지에서는 주요 OpenTelemetry Ruby 익스포터와 설정 방법을 다룬다.

## OTLP 엔드포인트

트레이스 데이터를 OTLP 엔드포인트([컬렉터](/docs/collector/)나 Jaeger 등)로 보내려면 `opentelemetry-exporter-otlp` 같은 익스포터 패키지를 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-123" id="tab-123-1" checked /><label for="tab-123-1">bundler</label>
<section>

```sh
bundle add opentelemetry-exporter-otlp
```

</section>
<input type="radio" name="tabs-123" id="tab-123-2" /><label for="tab-123-2">gem</label>
<section>

```sh
gem install opentelemetry-exporter-otlp
```

</section>
</div>

다음으로 익스포터가 OTLP 엔드포인트를 가리키도록 구성한다. 예를 들어 [시작하기](/docs/languages/ruby/getting-started/)의 `config/initializers/opentelemetry.rb`를 수정해 코드에 `require 'opentelemetry-exporter-otlp'`를 추가할 수 있다.

```ruby
# config/initializers/opentelemetry.rb
require 'opentelemetry/sdk'
require 'opentelemetry/instrumentation/all'
require 'opentelemetry-exporter-otlp'
OpenTelemetry::SDK.configure do |c|
  c.service_name = 'dice-ruby'
  c.use_all() # enables all instrumentation!
end
```

이제 애플리케이션을 실행하면 OTLP로 트레이스를 내보낸다.

```sh
rails server -p 8080
```

기본적으로 트레이스는 localhost:4318에서 수신 대기하는 OTLP 엔드포인트로 보낸다. `OTEL_EXPORTER_OTLP_ENDPOINT`를 설정해 엔드포인트를 바꿀 수 있다.

```sh
env OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:4318" rails server -p 8080
```

OTLP 익스포터를 빠르게 시험해 보고 수신 측에서 트레이스를 시각화해 보려면 도커 컨테이너에서 Jaeger를 실행한다.

```shell
docker run -d --name jaeger \
  -p 5778:5778 \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

브라우저에서 `localhost:16686`에 접속하면 Jaeger 트레이스 UI로 트레이스를 시각화할 수 있다.

## Zipkin

Zipkin을 가장 빠르게 설정하려면 도커 컨테이너에서 실행한다.

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

익스포터 패키지를 애플리케이션 의존성으로 설치한다.

<div class="otel-tabs">
<input type="radio" name="tabs-124" id="tab-124-1" checked /><label for="tab-124-1">bundle</label>
<section>

```sh
bundle add opentelemetry-exporter-zipkin
```

</section>
<input type="radio" name="tabs-124" id="tab-124-2" /><label for="tab-124-2">gem</label>
<section>

```sh
gem install opentelemetry-exporter-zipkin
```

</section>
</div>

익스포터를 사용해 Zipkin 백엔드로 데이터를 보내도록 OpenTelemetry 구성을 수정한다.

```ruby
# config/initializers/opentelemetry.rb
require 'opentelemetry/sdk'
require 'opentelemetry/instrumentation/all'

require 'opentelemetry-exporter-zipkin'
OpenTelemetry::SDK.configure do |c|
  c.service_name = 'dice-ruby'
  c.use_all() # enables all instrumentation!
end
```

이제 애플리케이션을 실행할 때 `OTEL_TRACES_EXPORTER` 환경 변수를 Zipkin으로 설정한다.

```sh
env OTEL_TRACES_EXPORTER=zipkin rails server
```

기본적으로 트레이스는 localhost:9411 포트에서 수신 대기하는 Zipkin 엔드포인트로 보낸다. `OTEL_EXPORTER_ZIPKIN_ENDPOINT`를 설정해 엔드포인트를 바꿀 수 있다.

```sh
env OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:9411" rails server
```
