---
title: 일반 SDK 구성
sidebar:
  label: 일반
---

:::note
환경 변수 구성 지원은 언어마다 다르다. 언어별로 지원하는 변수 목록은 [환경 변수 준수 현황표](https://github.com/open-telemetry/opentelemetry-specification/blob/main/spec-compliance-matrix.md#environment-variables)를 참고한다.
:::

<a id="otel_service_name"></a>

## `OTEL_SERVICE_NAME`

[`service.name`](/docs/specs/semconv/resource/#service) 리소스 속성의 값을 설정한다.

**기본값:** `unknown_service`

`OTEL_RESOURCE_ATTRIBUTES`에도 `service.name`을 지정한 경우에는 `OTEL_SERVICE_NAME`이 우선한다.

**예시:**

```sh
export OTEL_SERVICE_NAME="your-service-name"
```

## `OTEL_RESOURCE_ATTRIBUTES`

리소스 속성으로 사용할 키-값 쌍.

**기본값:** 비어 있음

**예시:**

```sh
export OTEL_RESOURCE_ATTRIBUTES="key1=value1,key2=value2"
```

**참고 자료:**

- [Resource SDK](/docs/specs/otel/resource/sdk/#specifying-resource-information-via-an-environment-variable)
- 흔한 리소스 타입의 시맨틱 컨벤션은
  [리소스 시맨틱 컨벤션](/docs/specs/semconv/resource/#semantic-attributes-with-sdk-provided-default-value) 참고

<a id="otel_traces_sampler"></a>

## `OTEL_TRACES_SAMPLER`

SDK가 트레이스를 샘플링할 때 사용할 Sampler를 지정한다.

**기본값:** `parentbased_always_on`

**예시:**

```sh
export OTEL_TRACES_SAMPLER="traceidratio"
```

`OTEL_TRACES_SAMPLER`에 허용되는 값은 다음과 같다.

- `always_on`: `AlwaysOnSampler`
- `always_off`: `AlwaysOffSampler`
- `traceidratio`: `TraceIdRatioBased`
- `parentbased_always_on`: `ParentBased(root=AlwaysOnSampler)`
- `parentbased_always_off`: `ParentBased(root=AlwaysOffSampler)`
- `parentbased_traceidratio`: `ParentBased(root=TraceIdRatioBased)`
- `parentbased_jaeger_remote`: `ParentBased(root=JaegerRemoteSampler)`
- `jaeger_remote`: `JaegerRemoteSampler`
- `xray`: [AWS X-Ray Centralized Sampling](https://docs.aws.amazon.com/xray/latest/devguide/xray-console-sampling.html) (_서드파티_)

## `OTEL_TRACES_SAMPLER_ARG`

`OTEL_TRACES_SAMPLER`로 정의한 샘플러에 전달할 인수가 있으면 지정한다. 지정한 값은 `OTEL_TRACES_SAMPLER`가 설정된 경우에만 사용한다. 예상하는 입력이 있는지와 그 형식은 Sampler 타입마다 정의한다. 유효하지 않거나 인식할 수 없는 입력은 오류로 기록한다.

**기본값:** 비어 있음

**예시:**

```shell
export OTEL_TRACES_SAMPLER="traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.5"
```

`OTEL_TRACES_SAMPLER` 값에 따라 `OTEL_TRACES_SAMPLER_ARG`는 다음과 같이 설정할 수 있다.

- `traceidratio`와 `parentbased_traceidratio` 샘플러: 샘플링 확률로,
  [0..1] 범위의 수(예: "0.25")다. 설정하지 않으면 기본값은
  1.0이다.
- `jaeger_remote`와 `parentbased_jaeger_remote`: 값은 쉼표로 구분한
  목록이다.
  - 예시:
    `endpoint=http://localhost:14250,pollingIntervalMs=5000,initialSamplingRate=0.25`
  - `endpoint`: 서비스의 샘플링 전략을 제공하는 gRPC 서버의 `scheme://host:port`
    형식 엔드포인트
    ([sampling.proto](https://github.com/jaegertracing/jaeger-idl/blob/main/proto/api_v2/sampling.proto)).
  - `pollingIntervalMs`: 샘플러가 샘플링 전략 갱신을 확인하려고 백엔드를 폴링하는
    주기(밀리초).
  - `initialSamplingRate`: [0..1] 범위의 값으로, 백엔드에 접속해 샘플링 전략을
    가져올 수 없을 때 샘플링 확률로 사용한다. 샘플링 전략을 성공적으로 가져오면
    이 값은 더 이상 영향을 주지 않으며, 새 갱신을 가져올 때까지 원격 전략을
    사용한다.

## `OTEL_PROPAGATORS`

사용할 전파자를 쉼표로 구분한 목록으로 지정한다.

**기본값:** `tracecontext,baggage`

**예시:**

`export OTEL_PROPAGATORS="b3"`

`OTEL_PROPAGATORS`에 허용되는 값은 다음과 같다.

- `tracecontext`: [W3C Trace Context](https://www.w3.org/TR/trace-context/)
- `baggage`: [W3C Baggage](https://www.w3.org/TR/baggage/)
- `b3`: [B3 Single](/docs/specs/otel/context/api-propagators/#configuration)
- `b3multi`: [B3 Multi](/docs/specs/otel/context/api-propagators/#configuration)
- `jaeger`: [Jaeger](https://www.jaegertracing.io/sdk-migration/)
- `xray`:
  [AWS X-Ray](https://docs.aws.amazon.com/xray/latest/devguide/xray-concepts.html#xray-concepts-tracingheader)
  (_서드파티_)
- `ottrace`: [OT Trace](https://github.com/opentracing?q=basic&type=&language=)
  (_서드파티_)
- `none`: 자동으로 구성되는 전파자가 없다.

<a id="otel_traces_exporter"></a>

## `OTEL_TRACES_EXPORTER`

트레이스에 사용할 익스포터를 지정한다. 구현에 따라 쉼표로 구분한 목록일 수 있다.

**기본값:** `otlp`

**예시:**

`export OTEL_TRACES_EXPORTER="jaeger"`

허용되는 값은 다음과 같다.

- `otlp`: [OTLP](/docs/specs/otlp/)
- `jaeger`: Jaeger 데이터 모델로 내보낸다.
- `zipkin`: [Zipkin](https://zipkin.io/zipkin-api/)
- `console`: [표준 출력](/docs/specs/otel/trace/sdk_exporters/stdout/)
- `none`: 트레이스에 자동으로 구성되는 익스포터가 없다.

## `OTEL_METRICS_EXPORTER`

메트릭에 사용할 익스포터를 지정한다. 구현에 따라 쉼표로 구분한 목록일 수 있다.

**기본값:** `otlp`

**예시:**

`export OTEL_METRICS_EXPORTER="prometheus"`

`OTEL_METRICS_EXPORTER`에 허용되는 값은 다음과 같다.

- `otlp`: [OTLP](/docs/specs/otlp/)
- `prometheus`:
  [Prometheus](https://github.com/prometheus/docs/blob/main/docs/instrumenting/exposition_formats.md)
- `console`: [표준 출력](/docs/specs/otel/metrics/sdk_exporters/stdout/)
- `none`: 메트릭에 자동으로 구성되는 익스포터가 없다.

## `OTEL_LOGS_EXPORTER`

로그에 사용할 익스포터를 지정한다. 구현에 따라 쉼표로 구분한 목록일 수 있다.

**기본값:** `otlp`

**예시:**

`export OTEL_LOGS_EXPORTER="otlp"`

`OTEL_LOGS_EXPORTER`에 허용되는 값은 다음과 같다.

- `otlp`: [OTLP](/docs/specs/otlp/)
- `console`: [표준 출력](/docs/specs/otel/logs/sdk_exporters/stdout/)
- `none`: 로그에 자동으로 구성되는 익스포터가 없다.
