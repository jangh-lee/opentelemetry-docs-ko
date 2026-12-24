---
title: 익스포터
---

텔레메트리를 [OpenTelemetry 컬렉터](/docs/collector/)로 보내 올바르게 내보내지는지 확인한다. 프로덕션 환경에서는 컬렉터를 사용하는 것이 모범 사례다. 텔레메트리를 시각화하려면 [Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/), [Prometheus](https://prometheus.io/) 같은 백엔드나 [벤더 전용](/ecosystem/vendors/) 백엔드로 내보낸다.

## 사용할 수 있는 익스포터

레지스트리에는 [Erlang/Elixir용 익스포터 목록](/ecosystem/registry/?component=exporter&language=erlang)이 있다.

익스포터 가운데 [OpenTelemetry Protocol(OTLP)](/docs/specs/otlp/) 익스포터는 OpenTelemetry 데이터 모델을 염두에 두고 설계되어 정보 손실 없이 OTel 데이터를 내보낸다. 또한 텔레메트리 데이터를 다루는 많은 도구가 OTLP를 지원하므로([Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), 대부분의 [벤더](/ecosystem/vendors/) 등) 필요할 때 높은 유연성을 얻을 수 있다. OTLP에 대해 더 알아보려면 [OTLP 명세](/docs/specs/otlp/)를 참고한다.

이 페이지는 주요 OpenTelemetry Erlang/Elixir 익스포터와 설정 방법을 다룬다.

## OpenTelemetry 컬렉터로 내보내기

[컬렉터(Collector)](/docs/collector/)는 텔레메트리 데이터를 수신, 처리, 내보내는 벤더 중립적인 방법을 제공한다. [opentelemetry_exporter](https://hex.pm/packages/opentelemetry_exporter) 패키지는 HTTP(기본값)와 gRPC 두 방식으로 컬렉터에 내보내는 기능을 지원하며, 컬렉터는 스팬을 Zipkin이나 Jaeger 같은 자체 호스팅 서비스뿐 아니라 상용 서비스로도 내보낼 수 있다. 사용할 수 있는 익스포터의 전체 목록은 [레지스트리](/ecosystem/registry/?component=exporter)를 참고한다.

## 컬렉터 설정하기

테스트 목적이라면 프로젝트 루트에 다음 컬렉터 구성을 두고 시작할 수 있다.

```yaml
# otel-collector-config.yaml

# OTLP를 수신해 Jager로 내보내는 OpenTelemetry 컬렉터 구성
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: '0.0.0.0:4317'
      http:
        endpoint: '0.0.0.0:4318'
exporters:
  debug:
  otlp/jaeger:
    endpoint: jaeger-all-in-one:4317
    tls:
      insecure: true
    sending_queue:
      batch:
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug, otlp/jaeger]
```

더 자세한 예시는 `opentelemetry-erlang`이 테스트에 사용하는 [구성](https://github.com/open-telemetry/opentelemetry-erlang/blob/main/config/otel-collector-config.yaml)을 참고한다.

이 튜토리얼에서는 컬렉터를 앱과 함께 도커 이미지로 시작한다. [시작하기](/docs/languages/erlang/getting-started/) 가이드의 Dice Roll 예시를 이어서 사용한다

앱 루트에 다음 docker-compose 파일을 추가한다.

```yaml
# docker-compose.yml
version: '3'
services:
  otel:
    image: otel/opentelemetry-collector-contrib:0.98.0
    command: ['--config=/conf/otel-collector-config.yaml']
    ports:
      - 4317:4317
      - 4318:4318
    volumes:
      - ./otel-collector-config.yaml:/conf/otel-collector-config.yaml
    links:
      - jaeger-all-in-one

  jaeger-all-in-one:
    image: jaegertracing/jaeger:latest
    ports:
      - '16686:16686'
```

이 구성은 [docker-compose.yml](https://github.com/open-telemetry/opentelemetry-erlang/blob/main/docker-compose.yml)에서 HTTP와 gRPC 리시버를 가진 컬렉터를 시작하는 데 사용된다. 컬렉터는 [docker-compose](https://docs.docker.com/compose/)로 함께 실행하는 Zipkin으로 내보낸다.

실행 중인 컬렉터로 내보내려면 `opentelemetry_exporter` 패키지를 다른 `opentelemetry` 의존성보다 앞에 프로젝트 의존성으로 추가해야 한다.

<div class="otel-tabs">
<input type="radio" name="tabs-34" id="tab-34-1" checked /><label for="tab-34-1">Erlang</label>
<section>

```erlang
{deps, [{opentelemetry_exporter, "~> 1.8"},
        {opentelemetry_api, "~> 1.4"},
        {opentelemetry, "~> 1.5"}]}.
```

</section>
<input type="radio" name="tabs-34" id="tab-34-2" /><label for="tab-34-2">Elixir</label>
<section>

```elixir
def deps do
  [
    {:opentelemetry_exporter, "~> 1.8"},
    {:opentelemetry_api, "~> 1.4"},
    {:opentelemetry, "~> 1.5"}
  ]
end
```

</section>
</div>

그런 다음 SDK Application보다 앞에 Release 구성에 추가해, SDK가 익스포터를 초기화해 사용하려 하기 전에 익스포터의 의존성이 시작되게 해야 한다.

`rebar.config`와 [mix의 Release 태스크](https://hexdocs.pm/mix/Mix.Tasks.Release.html)용 Release 구성 예시:

<div class="otel-tabs">
<input type="radio" name="tabs-35" id="tab-35-1" checked /><label for="tab-35-1">Erlang</label>
<section>

```erlang
%% rebar.config
{relx, [{release, {my_instrumented_release, "0.1.0"},
         [opentelemetry_exporter,
	      {opentelemetry, temporary},
          my_instrumented_app]},

       ...]}.
```

</section>
<input type="radio" name="tabs-35" id="tab-35-2" /><label for="tab-35-2">Elixir</label>
<section>

```elixir
# mix.exs
def project do
  [
    releases: [
      my_instrumented_release: [
        applications: [opentelemetry_exporter: :permanent, opentelemetry: :temporary]
      ],

      ...
    ]
  ]
end
```

</section>
</div>

마지막으로 `opentelemetry`와 `opentelemetry_exporter` Application의 런타임 구성을 컬렉터로 내보내도록 설정한다. 아래 구성은 아무것도 설정하지 않았을 때 사용되는 기본값을 보여준다. 기본값은 HTTP 프로토콜과 `localhost`의 `4318` 포트 엔드포인트다. 참고:

- `otlp_protocol`에 `grpc`를 사용한다면 엔드포인트를
  `http://localhost:4317`로 바꿔야 한다.
- 위의 docker compose 파일을 사용한다면 `localhost`를 `otel`로 바꿔야
  한다.

<div class="otel-tabs">
<input type="radio" name="tabs-36" id="tab-36-1" checked /><label for="tab-36-1">Erlang</label>
<section>

```erlang
%% config/sys.config.src
[
 {opentelemetry,
  [{span_processor, batch},
   {traces_exporter, otlp}]},

 {opentelemetry_exporter,
  [{otlp_protocol, http_protobuf},
   {otlp_endpoint, "http://localhost:4318"}]}]}
].
```

</section>
<input type="radio" name="tabs-36" id="tab-36-2" /><label for="tab-36-2">Elixir</label>
<section>

```elixir
# config/config.exs
config :opentelemetry,
  resource: %{service: %{name: "roll_dice_app"}},
  span_processor: :batch,
  traces_exporter: :otlp

config :opentelemetry_exporter,
  otlp_protocol: :http_protobuf,
  otlp_endpoint: "http://localhost:4318"
  # docker compose 파일을 사용하면 otlp_endpoint: "http://otel:4318"
```

</section>
</div>

터미널 하나에서 `docker compose up`을, 다른 터미널에서 `mix phx.server`를 실행하면 트레이스를 볼 수 있다. 앱에 요청을 몇 번 보낸 뒤 `http://localhost:16686`으로 가서 Service 드롭다운에서 `roll_dice_app`을 선택하고 "Find Traces"를 클릭한다.

## 주의할 점

일부 환경에서는 컨테이너를 root 사용자로 실행할 수 없다. 이런 환경에서 작업한다면 이 튜토리얼의 `docker-compose.yml` 파일에서 `otel` 서비스에 최상위 키/값으로 `user: "1001"`을 추가하면 된다.
