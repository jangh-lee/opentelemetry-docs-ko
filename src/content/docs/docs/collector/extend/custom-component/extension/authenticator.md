---
title: 인증자 익스텐션 빌드하기
sidebar:
  label: 인증자
---

OpenTelemetry 컬렉터에서는 리시버와 익스포터를 인증자에 연결해, 리시버 쪽에서 들어오는 연결을 인증하고 익스포터 쪽에서 나가는 요청에 인증 데이터를 추가할 수 있다.

인증자는 [익스텐션](/docs/collector/configuration/#extensions)으로 구현한다. 이 문서는 자체 인증자를 구현하는 방법을 안내한다. 기존 인증자를 사용하는 방법을 알아보려면 해당 인증자의 문서를 참고한다. 기존 인증자 목록은 이 웹사이트의 [레지스트리](/ecosystem/registry/)에서 확인할 수 있다.

사용자 정의 인증자를 빌드하는 전반적인 방법은 이 안내서를 사용하고, 각 타입과 함수의 의미는 [API 레퍼런스 가이드](https://pkg.go.dev/go.opentelemetry.io/collector/config/configauth)를 참고한다.

도움이 필요하면 [CNCF Slack 워크스페이스](https://slack.cncf.io)의 [#opentelemetry-collector-dev](https://cloud-native.slack.com/archives/C07CCCMRXBK) 채널에 참여한다.

## 아키텍처

OpenTelemetry의 [인증자](https://pkg.go.dev/go.opentelemetry.io/collector/config/configauth)는 다른 익스텐션과 똑같지만, 인증 수행 방식(예: HTTP나 gRPC 요청 인증)을 정의하는 특정 인터페이스를 하나 이상 추가로 구현해야 한다. 리시버에는 [서버 인증자](https://pkg.go.dev/go.opentelemetry.io/collector/config/configauth#readme-server-authenticators)를 사용해 HTTP와 gRPC 요청을 가로챈다. 익스포터에는 클라이언트 인증자를 사용해 HTTP와 gRPC 요청에 인증 데이터를 추가한다. 인증자는 두 인터페이스를 동시에 구현할 수도 있어, 익스텐션 인스턴스 하나가 들어오는 요청과 나가는 요청을 모두 처리할 수 있다.

컬렉터 배포판에서 인증자 익스텐션을 사용할 수 있게 되면 다른 익스텐션과 마찬가지로 구성 파일에서 참조할 수 있다. 다만 인증자는 이를 사용하는 컴포넌트가 참조할 때에만 효력이 있다. 다음 구성은 `oidc` 인증자 익스텐션을 사용하는 `otlp/auth`라는 리시버를 보여준다.

```yaml
extensions:
  oidc:

receivers:
  otlp/auth:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        auth:
          authenticator: oidc

processors:
exporters:

service:
  extensions:
    - oidc
  pipelines:
    traces:
      receivers:
        - otlp/auth
      processors: []
      exporters: []
```

인증자 인스턴스가 여러 개 필요하면 서로 다른 이름을 준다.

```yaml
extensions:
  oidc/some-provider:
  oidc/another-provider:

receivers:
  otlp/auth:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
        auth:
          authenticator: oidc/some-provider

processors:
exporters:

service:
  extensions:
    - oidc/some-provider
    - oidc/another-provider
  pipelines:
    traces:
      receivers:
        - otlp/auth
      processors: []
      exporters: []
```

### 서버 인증자

[서버 인증자](https://pkg.go.dev/go.opentelemetry.io/collector/config/configauth#readme-server-authenticators)는 `Authenticate` 메서드가 있는 익스텐션이다. 이 함수는 요청이 들어올 때마다 호출되며 요청의 헤더를 확인해 요청을 인증한다. 인증자가 요청이 유효하다고 판단하면 `nil` 오류를 반환한다. 요청이 유효하지 않으면 이유를 설명하는 오류를 반환한다.

인증자는 익스텐션이므로 필요한 리소스(키, 클라이언트, 캐시 등)를 [`Start`](https://pkg.go.dev/go.opentelemetry.io/collector/component#Component)에서 설정하고 `Shutdown`에서 모두 정리해야 한다.

`Authenticate` 함수는 들어오는 모든 요청마다 실행되며, 이 함수가 끝나기 전에는 파이프라인이 다음으로 진행할 수 없다. 따라서 인증자는 느리거나 불필요한 블로킹 작업을 피해야 한다. `context`에 데드라인이 설정되어 있으면 파이프라인이 지연되거나 멈춘 채로 남지 않도록 코드가 데드라인을 따라야 한다.

인증자에는 좋은 옵저버빌리티, 특히 메트릭과 트레이스도 추가해야 한다. 그러면 사용자가 오류가 늘어날 때 알림을 설정할 수 있고 인증 문제를 해결하기도 쉬워진다.

### 클라이언트 인증자

[클라이언트 인증자](https://pkg.go.dev/go.opentelemetry.io/collector/config/configauth#readme-client-authenticators)는 정의된 인터페이스 중 하나 이상을 구현하는 추가 함수를 갖춘 익스텐션이다. 각 인증자는 인증 데이터를 주입할 수 있는 객체를 받는다. 예를 들어 HTTP 클라이언트 인증자는 [`http.RoundTripper`](https://pkg.go.dev/net/http#RoundTripper)를 제공하고, gRPC 클라이언트 인증자는 [`credentials.PerRPCCredentials`](https://pkg.go.dev/google.golang.org/grpc/credentials#PerRPCCredentials)를 생성할 수 있다.

## 사용자 정의 인증자를 배포판에 추가하기

사용자 정의 인증자는 컬렉터와 같은 바이너리에 포함되어야 한다. 자체 인증자를 빌드할 때는 두 가지 방법이 있다.

- [OpenTelemetry Collector
  Builder](https://github.com/open-telemetry/opentelemetry-collector/tree/main/cmd/builder)로
  사용자 정의 컬렉터 배포판을 빌드할 수 있다
- Go 모듈을 게시하는 것처럼, 사용자가 익스텐션을 자신의 배포판에 추가할 수 있는
  방법을 제공할 수 있다.
