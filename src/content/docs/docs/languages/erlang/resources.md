---
title: 리소스
---

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 엔티티를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 OTP Release에는 OTP Release 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트(Deployment) 이름이 있을 수 있다. 이 네 속성은 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

## 리소스 감지기 사용하기

리소스 감지기는 여러 출처에서 리소스 속성을 가져온다. 기본 감지기는 OS 환경 변수 `OTEL_RESOURCE_ATTRIBUTES`와 `opentelemetry` OTP 애플리케이션 환경 변수 `resource`를 사용한다.

사용할 감지기는 모듈 이름 목록이며 Application 구성에서 설정할 수 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-49" id="tab-49-1" checked /><label for="tab-49-1">Erlang</label>
<section>

```erlang
%% sys.config
{opentelemetry, {resource_detectors, [otel_resource_env_var, otel_resource_app_env]}}
```

</section>
<input type="radio" name="tabs-49" id="tab-49-2" /><label for="tab-49-2">Elixir</label>
<section>

```elixir
## runtime.exs
config :opentelemetry, resource_detectors: [:otel_resource_env_var, :otel_resource_app_env]
```

</section>
</div>

또는 환경 변수 `OTEL_RESOURCE_DETECTORS`로 설정한다.

```sh
OTEL_RESOURCE_DETECTORS=otel_resource_env_var,otel_resource_app_env
```

모든 리소스 감지기는 밀리초 단위의 타임아웃으로 보호되며, 타임아웃이 지나면 빈 값을 반환한다. 덕분에 리소스 감지기가 네트워크에 접속하는 등의 작업을 해도 프로그램 전체가 무한정 멈출 가능성이 없다. 기본값은 5000밀리초이며, 환경 변수 `OTEL_RESOURCE_DETECTOR_TIMEOUT` 또는 Application 변수 `otel_resource_detector_timeout`으로 설정할 수 있다.

## OS 및 OTP 애플리케이션 환경 변수로 리소스 추가하기

기본 리소스 감지기 두 개가 활성화되어 있으면 OS 환경 변수 `OTEL_RESOURCE_ATTRIBUTES`로 리소스 속성을 설정할 수 있다.

```sh
OTEL_RESOURCE_ATTRIBUTES="deployment.environment=development"
```

또는 `sys.config`나 `runtime.exs`의 `opentelemetry` Application 구성에서 `resource` OTP 애플리케이션 환경을 사용한다.

<div class="otel-tabs">
<input type="radio" name="tabs-50" id="tab-50-1" checked /><label for="tab-50-1">Erlang</label>
<section>

```erlang
%% sys.config
{opentelemetry, {resource, #{deployment => #{environment => <<"development">>}}}}
```

</section>
<input type="radio" name="tabs-50" id="tab-50-2" /><label for="tab-50-2">Elixir</label>
<section>

```elixir
## runtime.exs
config :opentelemetry, resource: %{deployment: %{environment: "development" }}
```

</section>
</div>

`resource` OTP 애플리케이션 환경 변수의 리소스 속성은 평탄화되어 `.`으로 결합되므로, `#{deployment => #{environment => <<"development">> }`는 `#{'deployment.environment' => <<"development">>}`와 같다.

## 사용자 정의 리소스 감지기

사용자 정의 리소스 감지기는 [`otel_resource_detector` behaviour](https://hexdocs.pm/opentelemetry/1.3.0/otel_resource_detector.html#callbacks)를 구현해 만들 수 있다. 이 behaviour에는 [`otel_resource`](https://hexdocs.pm/opentelemetry/1.3.0/otel_resource.html)를 반환하는 콜백 `get_resource/1` 하나가 있다.

`resource`에는 정의된 [시맨틱 컨벤션](/docs/specs/semconv/resource/)이 있으며, 새 리소스 속성을 추가할 때 해당하는 경우 이를 따라야 한다.
