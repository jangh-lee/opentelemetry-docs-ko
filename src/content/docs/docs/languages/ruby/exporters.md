---
title: Exporters
---

Send telemetry to the [OpenTelemetry Collector](/docs/collector/) to make sure
it's exported correctly. Using the Collector in production environments is a
best practice. To visualize your telemetry, export it to a backend such as
[Jaeger](https://jaegertracing.io/), [Zipkin](https://zipkin.io/),
[Prometheus](https://prometheus.io/), or a
[vendor-specific](/ecosystem/vendors/) backend.

## Available exporters

The registry contains a [list of exporters for Ruby](/ecosystem/registry/?component=exporter&language=ruby).

Among exporters, [OpenTelemetry Protocol (OTLP)](/docs/specs/otlp/) exporters are designed
with the OpenTelemetry data model in mind, emitting OTel data without any loss
of information. Furthermore, many tools that operate on telemetry data support
OTLP (such as [Prometheus](https://prometheus.io/docs/prometheus/2.55/feature_flags/#otlp-receiver), [Jaeger](/blog/2022/jaeger-native-otlp/), and most [vendors](/ecosystem/vendors/)), providing you
with a high degree of flexibility when you need it. To learn more about OTLP,
see [OTLP Specification](/docs/specs/otlp/).

This page covers the main OpenTelemetry Ruby exporters and how to set
them up.

## OTLP endpoint

To send trace data to an OTLP endpoint (like the [collector](/docs/collector/) or
Jaeger) you'll want to use an exporter package, such as
`opentelemetry-exporter-otlp`:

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

Next, configure the exporter to point at an OTLP endpoint. For example, you can
update `config/initializers/opentelemetry.rb` from the
[Getting Started](/docs/languages/ruby/getting-started/) by adding
`require 'opentelemetry-exporter-otlp'` to the code:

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

If you now run your application, it will use OTLP to export traces:

```sh
rails server -p 8080
```

By default, traces are sent to an OTLP endpoint listening on localhost:4318. You
can change the endpoint by setting the `OTEL_EXPORTER_OTLP_ENDPOINT`
accordingly:

```sh
env OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:4318" rails server -p 8080
```

To try out the OTLP exporter quickly and see your traces visualized at the
receiving end, you can run Jaeger in a Docker container:

```shell
docker run -d --name jaeger \
  -p 5778:5778 \
  -p 16686:16686 \
  -p 4317:4317 \
  -p 4318:4318 \
  -p 9411:9411 \
  jaegertracing/jaeger:latest
```

You can visualize the traces via the Jaeger trace UI by visiting
`localhost:16686` in your browser.

## Zipkin

To set up Zipkin as quickly as possible, run it in a Docker container:

```shell
docker run --rm -d -p 9411:9411 --name zipkin openzipkin/zipkin
```

Install the exporter package as a dependency for your application:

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

Update your OpenTelemetry configuration to use the exporter and to send data to
your Zipkin backend:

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

If you now run your application, set the environment variable
`OTEL_TRACES_EXPORTER` to Zipkin:

```sh
env OTEL_TRACES_EXPORTER=zipkin rails server
```

By default, traces are sent to a Zipkin endpoint listening on port
localhost:9411. You can change the endpoint by setting the
`OTEL_EXPORTER_ZIPKIN_ENDPOINT` accordingly:

```sh
env OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:9411" rails server
```
