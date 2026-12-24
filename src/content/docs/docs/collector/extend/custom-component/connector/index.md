---
title: 커넥터 빌드하기
sidebar:
  label: 커넥터
---

## OpenTelemetry의 커넥터

이 페이지의 내용은 어떤 형태로든 트레이싱 텔레메트리 데이터를 생성하는 계측된 애플리케이션이 이미 있고, [OpenTelemetry 컬렉터](/docs/collector/)를 이미 이해하고 있을 때 가장 유용하다.

## 커넥터란?

커넥터는 서로 다른 컬렉터 파이프라인을 연결해 그 사이에서 텔레메트리 데이터를 보내는 수단이다. 커넥터는 한 파이프라인에는 익스포터로, 다른 파이프라인에는 리시버로 동작한다. OpenTelemetry 컬렉터의 각 파이프라인은 한 가지 유형의 텔레메트리 데이터를 처리한다. 한 형태의 텔레메트리 데이터를 다른 형태로 처리해야 할 수 있는데, 이때 해당 데이터를 알맞은 컬렉터 파이프라인으로 라우팅해야 한다.

## 커넥터를 사용하는 이유

커넥터는 데이터 스트림을 병합, 라우팅, 복제하는 데 유용하다. 파이프라인끼리 연결하는 순차 파이프라이닝과 함께, 커넥터 컴포넌트는 조건부 데이터 흐름과 생성 데이터 스트림을 처리할 수 있다. 조건부 데이터 흐름은 데이터를 우선순위가 가장 높은 파이프라인으로 보내고, 필요하면 대체 파이프라인으로 라우팅하는 오류 감지 기능을 갖춘 것을 말한다. 생성 데이터 스트림은 컴포넌트가 받은 데이터를 바탕으로 자체 데이터를 생성해 내보내는 것을 말한다. 이 튜토리얼은 파이프라인을 연결하는 커넥터의 기능에 중점을 둔다.

OpenTelemetry에는 한 유형의 텔레메트리 데이터를 다른 유형으로 변환하는 프로세서가 있다. 예를 들면 spanmetrics 프로세서와 servicegraph 프로세서다. spanmetrics 프로세서는 스팬 데이터에서 요청, 오류, 소요 시간의 집계 메트릭을 생성한다. servicegraph 프로세서는 트레이스 데이터를 분석해 서비스 간 관계를 설명하는 메트릭을 생성한다. 두 프로세서 모두 트레이스 데이터를 수집해 메트릭 데이터로 변환한다. OpenTelemetry 컬렉터의 파이프라인은 한 유형의 데이터만 다루므로, 트레이스 파이프라인의 프로세서에서 트레이스 데이터를 변환해 메트릭 파이프라인으로 보내야 한다. 과거에는 일부 프로세서가 처리 후 데이터를 직접 내보내는 나쁜 관행의 우회 방법을 써서 데이터를 전송했다. 커넥터 컴포넌트는 이런 우회 방법이 필요 없게 만들었고, 우회 방법을 쓰던 프로세서는 사용 중단(deprecated)되었다. 마찬가지로 위에서 언급한 프로세서도 최근 릴리스에서 사용 중단되고 커넥터로 대체되었다.

커넥터의 전체 기능에 관한 추가 정보는 다음 링크에서 확인할 수 있다.
[OpenTelemetry의 커넥터란?](https://bindplane.com/blog/what-are-connectors-in-opentelemetry),
[OpenTelemetry 커넥터 구성](/docs/collector/configuration/#connectors)

### 기존 아키텍처:

![프로세서가 다른 파이프라인의 익스포터로 데이터를 직접 내보내던 이전 방식](../../../../../../../assets/docs/collector/extend/custom-component/connector/otel-collector-before-connector.svg)

### 커넥터를 사용하는 새 아키텍처:

![커넥터 컴포넌트를 사용할 때 파이프라인이 동작해야 하는 방식](../../../../../../../assets/docs/collector/extend/custom-component/connector/otel-collector-after-connector.svg)

## 예시 커넥터 빌드하기

이 튜토리얼에서는 OpenTelemetry의 커넥터 컴포넌트가 동작하는 방식을 보여주는 기본 예시로, 트레이스를 받아 메트릭으로 변환하는 예시 커넥터를 작성한다. 이 기본 커넥터는 특정 속성 이름이 있는 트레이스의 스팬 수를 세기만 한다. 발생 횟수는 커넥터에 저장한다.

## 구성

### 컬렉터 구성 설정:

`config.yaml` 파일에 OpenTelemetry 컬렉터에 사용할 구성을 설정한다. 이 파일은 데이터를 라우팅하고 처리하고 내보내는 방식을 정의한다. 파일에 정의한 구성은 데이터 파이프라인이 어떻게 동작해야 하는지를 상세히 정한다. 컴포넌트와, 정의한 파이프라인에서 데이터가 처음부터 끝까지 이동하는 방식을 정의할 수 있다. 컬렉터 구성 방법에 관한 자세한 내용은 [컬렉터 구성](/docs/collector/configuration/)을 참고한다.

빌드할 예시 커넥터에는 다음 코드를 사용한다. 이 코드는 기본적인 유효한 OpenTelemetry 컬렉터 구성 파일의 예시다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

exporters:
  debug:

connectors:
  example:

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [example]
    metrics:
      receivers: [example]
      exporters: [debug]
```

위 코드의 connectors 부분에는 파이프라인에서 사용할 수 있는 커넥터의 이름을 선언해야 한다. 여기서 `example`은 이 튜토리얼에서 만들 커넥터의 이름이다.

## 구현

1.  예시 커넥터용 폴더를 만든다. 이 튜토리얼에서는 `exampleconnector`라는
    폴더를 만든다.
2.  폴더로 이동해 다음을 실행한다

    ```sh
    go mod init github.com/gord02/exampleconnector
    ```

3.  `go mod tidy`를 실행한다

    그러면 `go.mod`와 `go.sum` 파일이 생성된다.

4.  폴더에 다음 파일을 만든다
    - `config.go` - 커넥터의 설정을 정의하는 파일
    - `factory.go` - 커넥터 인스턴스를 만드는 파일

### config.go에 커넥터 설정 만들기

커넥터를 인스턴스화해 파이프라인에 참여시키려면, 컬렉터가 커넥터를 식별하고 구성 파일에서 설정을 올바르게 불러와야 한다.

커넥터가 설정에 접근할 수 있게 하려면 `Config` 구조체를 만든다. 구조체에는 커넥터의 각 설정에 해당하는 익스포트(exported) 필드가 있어야 한다. 추가한 파라미터 필드는 config.yaml 파일에서 접근할 수 있다. 구성 파일에서 쓰는 이름은 구조체 태그로 정한다. 구조체를 만들고 파라미터를 추가한다. 주어진 기본값이 커넥터 인스턴스에 유효한지 확인하는 검증 함수를 선택적으로 추가할 수 있다.

`config.go` 파일은 다음과 같아야 한다.

> exampleconnector/config.go

```go
package exampleconnector

import "fmt"

// Config는 컬렉터의 config.yaml에 있는 커넥터 구성 설정을 나타낸다
type Config struct {
    AttributeName string `mapstructure:"attribute_name"`
}

func (c *Config) Validate() error {
    if c.AttributeName == "" {
        return fmt.Errorf("attribute_name must not be empty")
    }
    return nil
}
```

mapstructure에 관한 자세한 내용은 [Go mapstructure](https://pkg.go.dev/github.com/mitchellh/mapstructure)를 참고한다.

## 팩토리 구현하기

객체를 인스턴스화하려면 각 컴포넌트에 연결된 `NewFactory` 함수를 사용해야 한다. 여기서는 `connector.NewFactory` 함수를 사용한다. `connector.NewFactory` 함수는 `connector.Factory`를 인스턴스화해 반환하며, 다음 파라미터가 필요하다.

- `component.Type`: 같은 유형의 컬렉터 컴포넌트 전체에서 커넥터를 고유하게
  식별하는 문자열. 이 문자열은 커넥터를 참조하는 이름으로도 쓰인다.
- `component.CreateDefaultConfigFunc`: 커넥터의 기본 `component.Config`
  인스턴스를 반환하는 함수의 참조.
- `...FactoryOption`: `connector.FactoryOptions` 슬라이스로, 커넥터가 어떤
  유형의 시그널을 처리할 수 있는지 결정한다.

1.  factory.go 파일을 만들고 커넥터를 식별하는 고유 문자열을 전역 상수로
    정의한다.

    ```go
    const defaultVal string = "request.n"

    // Type은 이 커넥터의 컴포넌트 유형 이름이다
    var Type = component.MustNewType("example")
    ```

2.  기본 구성 함수를 만든다. 여기에서 커넥터 객체를 어떤 기본값으로 초기화할지
    정한다.

    ```go
    func createDefaultConfig() component.Config {
        return &Config{
            AttributeName: defaultVal,
        }
    }
    ```

3.  사용할 커넥터의 유형을 정의한다. 이 유형은 팩토리 옵션으로 전달된다.
    커넥터는 서로 다르거나 비슷한 유형의 파이프라인을 연결할 수 있다. 커넥터의
    내보내는 쪽 유형과 받는 쪽 유형을 정의해야 한다. 트레이스를 내보내고
    메트릭을 받는 커넥터는 커넥터 컴포넌트의 여러 구성 중 하나일 뿐이며, 정의
    순서가 중요하다. 트레이스를 내보내고 메트릭을 받는 커넥터는 메트릭을
    내보내고 트레이스를 받는 커넥터와 같지 않다.

    ```go
    // createTracesToMetricsConnector는 커넥터의 컨슈머 유형을 정의한다
    // 트레이스를 소비해 메트릭을 내보내므로, 컨슈머가 파이프라인의 다음 컴포넌트인 만큼 nextConsumer를 메트릭으로 정의한다
    func createTracesToMetricsConnector(ctx context.Context, params connector.Settings, cfg component.Config, nextConsumer consumer.Metrics) (connector.Traces, error) {
        return newConnector(params.Logger, cfg, nextConsumer)
    }
    ```

    `createTracesToMetricsConnector`는 컨슈머 컴포넌트, 즉 커넥터가 데이터를 전송한 뒤 데이터를 수집할 다음 컴포넌트를 정의해 커넥터 컴포넌트를 추가로 초기화하는 함수다. 커넥터는 여기처럼 순서가 있는 유형 조합 하나로 제한되지 않는다. 예를 들어 count 커넥터는 트레이스-메트릭, 로그-메트릭, 메트릭-메트릭용으로 이런 함수를 여러 개 정의한다.

    `createTracesToMetricsConnector`의 파라미터:
    - `context.Context`: 컬렉터의 `context.Context` 참조. 트레이스 리시버가 실행
      컨텍스트를 올바르게 관리할 수 있게 한다.
    - `connector.CreateSettings`: 리시버가 생성될 때 적용되는 컬렉터 설정 일부의
      참조.
    - `component.Config`: 컬렉터가 팩토리에 전달하는 리시버 구성 설정의 참조.
      팩토리가 컬렉터 구성에서 설정을 올바르게 읽을 수 있게 한다.
    - `consumer.Metrics`: 파이프라인의 다음 컨슈머 유형 참조. 받은 트레이스가
      가는 곳이다. 프로세서, 익스포터 또는 다른 커넥터일 수 있다.

4.  커넥터(컴포넌트)의 사용자 정의 팩토리를 인스턴스화하는 `NewFactory` 함수를
    작성한다.

    ```go
    // NewFactory는 예시 커넥터의 팩토리를 생성한다.
    func NewFactory() connector.Factory {
        // 커넥터 팩토리를 만드는 OpenTelemetry 커넥터 팩토리
        return connector.NewFactory(
            Type,
            createDefaultConfig,
            connector.WithTracesToMetrics(createTracesToMetricsConnector, component.StabilityLevelAlpha))
    }
    ```

    커넥터는 순서가 있는 데이터 유형 조합을 여러 개 지원할 수 있다.

완성하면 `factory.go`는 다음과 같다.

```go
package exampleconnector

import (
	"context"

	"go.opentelemetry.io/collector/component"
	"go.opentelemetry.io/collector/connector"
	"go.opentelemetry.io/collector/consumer"
)

const defaultVal string = "request.n"

// Type은 이 커넥터의 컴포넌트 유형 이름이다
var Type = component.MustNewType("example")

// NewFactory는 예시 커넥터의 팩토리를 생성한다.
func NewFactory() connector.Factory {
 // 커넥터 팩토리를 만드는 OpenTelemetry 커넥터 팩토리
	return connector.NewFactory(
		Type,
		createDefaultConfig,
		connector.WithTracesToMetrics(createTracesToMetricsConnector, component.StabilityLevelAlpha))
}

func createDefaultConfig() component.Config {
	return &Config{
		AttributeName: defaultVal,
	}
}

// createTracesToMetricsConnector는 커넥터의 컨슈머 유형을 정의한다
// 트레이스를 소비해 메트릭을 내보내므로, 컨슈머가 파이프라인의 다음 컴포넌트인 만큼 nextConsumer를 메트릭으로 정의한다
func createTracesToMetricsConnector(ctx context.Context, params connector.Settings, cfg component.Config, nextConsumer consumer.Metrics) (connector.Traces, error) {
	return newConnector(params.Logger, cfg, nextConsumer)
}
```

## 트레이스 커넥터 구현하기

`connector.go` 파일에서 컴포넌트 유형에 해당하는 인터페이스의 메서드를 구현한다. 이 튜토리얼에서는 트레이스 커넥터를 구현하므로 `baseConsumer`, `Traces`, `component.Component` 인터페이스를 구현해야 한다.

1.  커넥터에 필요한 파라미터를 담은 커넥터 구조체를 정의한다

    ```go
    // 커넥터의 스키마
    type connectorImp struct {
        config          Config
        metricsConsumer consumer.Metrics
        logger          *zap.Logger
        // Start와 Shutdown 함수에 별도의 구현이 필요 없으면 이 파라미터를 포함한다
        component.StartFunc
        component.ShutdownFunc
    }
    ```

2.  커넥터를 만드는 `newConnector` 함수를 정의한다

    ```go
    // newConnector는 새 커넥터를 만드는 함수다
    func newConnector(logger *zap.Logger, config component.Config, nextConsumer consumer.Metrics) (*connectorImp, error) {
        logger.Info("Building exampleconnector connector")
        cfg := config.(*Config)

        return &connectorImp{
            config:          *cfg,
            logger:          logger,
            metricsConsumer: nextConsumer,
        }, nil
    }
    ```

    `newConnector` 함수는 커넥터 인스턴스를 만드는 팩토리 함수다.

3.  인터페이스를 올바르게 구현하도록 `Capabilities` 메서드를 구현한다

    ```go
    // Capabilities는 컨슈머 인터페이스를 구현한다.
    func (c *connectorImp) Capabilities() consumer.Capabilities {
        return consumer.Capabilities{MutatesData: false}
    }
    ```

    커넥터가 컨슈머 유형이 되도록 `Capabilities` 메서드를 구현한다. 이 메서드는 컴포넌트의 기능, 즉 컴포넌트가 데이터를 변경할 수 있는지를 정의한다. `MutatesData`를 true로 설정하면 커넥터가 전달받은 데이터 구조를 변경한다는 뜻이다.

4.  텔레메트리 데이터를 소비하는 `Consumer` 메서드를 구현한다

    ```go
    // ConsumeTraces 메서드는 커넥터로 전송된 트레이스 인스턴스마다 호출된다
    func (c *connectorImp) ConsumeTraces(ctx context.Context, td ptrace.Traces) error {
        // 소비한 트레이스 하나의 스팬을 단계별로 순회한다
        for i := 0; i < td.ResourceSpans().Len(); i++ {
            resourceSpan := td.ResourceSpans().At(i)

            for j := 0; j < resourceSpan.ScopeSpans().Len(); j++ {
                scopeSpan := resourceSpan.ScopeSpans().At(j)

                for k := 0; k < scopeSpan.Spans().Len(); k++ {
                    span := scopeSpan.Spans().At(k)
                    attrs := span.Attributes()
                    if _, ok := attrs.Get(c.config.AttributeName); ok {
                        // 트레이스의 스팬에 특정 속성이 있을 때만 메트릭을 생성한다
                        metrics := pmetric.NewMetrics()
                        return c.metricsConsumer.ConsumeMetrics(ctx, metrics)
                    }
                }
            }
        }
        return nil
    }
    ```

5.  선택 사항: 별도의 구현이 필요한 경우에만 인터페이스를 올바르게 구현하도록
    `Start`와 `Shutdown` 메서드를 구현한다. 그렇지 않으면 정의한 커넥터
    구조체에 `component.StartFunc`와 `component.ShutdownFunc`를 포함하는
    것으로 충분하다.

완성된 커넥터 파일은 다음과 같아야 한다.

> exampleconnector/connector.go

```go
package exampleconnector

import (
	"context"

	"go.uber.org/zap"

	"go.opentelemetry.io/collector/component"
	"go.opentelemetry.io/collector/consumer"
	"go.opentelemetry.io/collector/pdata/pmetric"
	"go.opentelemetry.io/collector/pdata/ptrace"
)

// 커넥터의 스키마
type connectorImp struct {
	config          Config
	metricsConsumer consumer.Metrics
	logger          *zap.Logger
 // Start와 Shutdown 함수에 별도의 구현이 필요 없으면 이 파라미터를 포함한다
	component.StartFunc
	component.ShutdownFunc
}

// newConnector는 새 커넥터를 만드는 함수다
func newConnector(logger *zap.Logger, config component.Config, nextConsumer consumer.Metrics) (*connectorImp, error) {
	logger.Info("Building exampleconnector connector")
	cfg := config.(*Config)

	return &connectorImp{
		config:          *cfg,
		logger:          logger,
		metricsConsumer: nextConsumer,
	}, nil
}

// Capabilities는 컨슈머 인터페이스를 구현한다.
func (c *connectorImp) Capabilities() consumer.Capabilities {
	return consumer.Capabilities{MutatesData: false}
}

// ConsumeTraces 메서드는 커넥터로 전송된 트레이스 인스턴스마다 호출된다
func (c *connectorImp) ConsumeTraces(ctx context.Context, td ptrace.Traces) error {
 // 소비한 트레이스 하나의 스팬을 단계별로 순회한다
	for i := 0; i < td.ResourceSpans().Len(); i++ {
		resourceSpan := td.ResourceSpans().At(i)

		for j := 0; j < resourceSpan.ScopeSpans().Len(); j++ {
			scopeSpan := resourceSpan.ScopeSpans().At(j)

			for k := 0; k < scopeSpan.Spans().Len(); k++ {
				span := scopeSpan.Spans().At(k)
				attrs := span.Attributes()
				if _, ok := attrs.Get(c.config.AttributeName); ok {
     // 트레이스의 스팬에 특정 속성이 있을 때만 메트릭을 생성한다
					metrics := pmetric.NewMetrics()
					return c.metricsConsumer.ConsumeMetrics(ctx, metrics)
				}
			}
		}
	}
	return nil
}
```

## 컴포넌트 사용하기

### OpenTelemetry Collector Builder 사용 요약:

[OpenTelemetry Collector Builder](/docs/collector/extend/ocb/)로 코드를 빌드하고 실행할 수 있다. 컬렉터 빌더는 자체 OpenTelemetry 컬렉터 바이너리를 빌드할 수 있게 해주는 도구다. 필요에 맞게 컴포넌트(리시버, 프로세서, 커넥터, 익스포터)를 추가하거나 제거할 수 있다.

1.  OpenTelemetry Collector Builder의
    [설치 안내](/docs/collector/extend/ocb/)를 따른다.

2.  구성 파일을 작성한다:

    설치했으면 다음 단계로 `builder-config.yaml` 구성 파일을 만든다. 이 파일은 사용자 정의 바이너리에 포함할 컬렉터 컴포넌트를 정의한다.

    다음은 새 커넥터 컴포넌트를 포함해 사용할 수 있는 구성 파일의 예시다.

    ```yaml
    dist:
      name: otelcol-dev-bin
      description: Basic OpenTelemetry collector distribution for Developers
      output_path: ./otelcol-dev

    exporters:
      - gomod: go.opentelemetry.io/collector/exporter/debugexporter v0.129.0

    receivers:
      - gomod: go.opentelemetry.io/collector/receiver/otlpreceiver v0.129.0

    # 이 튜토리얼에서는 사용하지 않지만 유스케이스에 필요하면 추가할 수 있다
    # processors:

    connectors:
      - gomod: github.com/gord02/exampleconnector v0.129.0

    replaces:
      # 생성될 go.mod에 포함될 "replaces" 지시문 목록

      # 새로 추가한 컴포넌트가 아직 GitHub에 게시되지 않아 찾을 수 없으므로 이 replace 문이 필요하다. GitHub 경로 참조를 로컬 경로로 바꾼다
      - github.com/gord02/exampleconnector =>
        [PATH-TO-COMPONENT-CODE]/exampleconnector
    ```

    replace 문을 반드시 포함해야 한다. 새로 만든 컴포넌트가 아직 GitHub에 게시되지 않았기 때문에 replace 섹션이 필요하다. 컴포넌트의 GitHub 경로 참조는 코드의 로컬 경로로 바꿔야 한다.

    Go의 replace에 관한 자세한 내용은 [Go mod 파일 Replace](https://go.dev/ref/mod#go-mod-file-replace)를 참고한다.

3.  컬렉터 바이너리를 빌드한다:

    포함할 커넥터 컴포넌트를 상세히 적은 빌더 구성 파일을 전달해 빌더를 실행하면 사용자 정의 컬렉터 바이너리가 빌드된다.

    ```sh
    ./ocb --config [PATH-TO-CONFIG]/builder-config.yaml
    ```

    그러면 구성 파일에 지정한 출력 경로 디렉터리에 컬렉터 바이너리가 생성된다.

    빌드에 성공하면 다음과 비슷한 출력이 표시된다.

    ```sh
    ./ocb --config builder-config.yaml
    2025-07-15T22:10:10.351+0900    INFO    internal/command.go:99  OpenTelemetry Collector Builder {"version": "0.129.0"}
    2025-07-15T22:10:10.352+0900    INFO    internal/command.go:104 Using config file       {"path": "builder-config.yaml"}
    2025-07-15T22:10:10.353+0900    INFO    builder/config.go:160   Using go        {"go-executable": "/opt/homebrew/Cellar/go@1.23/1.23.6/bin/go"}
    2025-07-15T22:10:10.354+0900    INFO    builder/main.go:99      Sources created {"path": "./otelcol-dev"}
    2025-07-15T22:10:10.516+0900    INFO    builder/main.go:201     Getting go modules
    2025-07-15T22:10:10.554+0900    INFO    builder/main.go:110     Compiling
    2025-07-15T22:10:13.369+0900    INFO    builder/main.go:140     Compiled        {"binary": "./otelcol-dev/otelcol-dev-bin"}
    ```

4.  컬렉터 바이너리를 실행한다:

    이제 3단계 출력의 바이너리 경로를 사용해 사용자 정의 컬렉터 바이너리를 실행할 수 있다(예: `{"binary": "./otelcol-dev/otelcol-dev-bin"}`).

    ```sh
    ./otelcol-dev/otelcol-dev-bin --config [PATH-TO-CONFIG]/config.yaml
    ```

    출력 경로 이름과 배포판 이름은 `build-config.yaml`에 지정되어 있다.

## 커넥터 테스트하기

이제 예시 커넥터를 빌드했으니 단위 테스트로 기능을 검증한다. Go 단위 테스트는 커버리지가 더 좋고 유지 관리하기 쉽다.

### 단위 테스트 작성하기

커넥터 디렉터리에 `connector_test.go` 테스트 파일을 만든다.

> exampleconnector/connector_test.go

```go
package exampleconnector

import (
	"context"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/vibeus/opentelemetry-collector/confmap/xconfmap"
	"go.opentelemetry.io/collector/consumer/consumertest"
	"go.opentelemetry.io/collector/pdata/ptrace"
	"go.uber.org/zap"
)

func TestConsumeTraces(t *testing.T) {
 // 메트릭을 캡처하는 테스트 컨슈머를 만든다
	metricsConsumer := &consumertest.MetricsSink{}

 // 테스트 구성으로 커넥터를 만든다
	cfg := &Config{
		AttributeName: "request.n",
	}

	connector, err := newConnector(zap.NewNop(), cfg, metricsConsumer)
	require.NoError(t, err)

	ctx := context.Background()

	t.Run("span with target attribute generates metric", func(t *testing.T) {
  // 컨슈머를 초기화한다
		metricsConsumer.Reset()

  // 대상 속성이 있는 트레이스 데이터를 만든다
		traces := ptrace.NewTraces()
		resourceSpan := traces.ResourceSpans().AppendEmpty()
		scopeSpan := resourceSpan.ScopeSpans().AppendEmpty()
		span := scopeSpan.Spans().AppendEmpty()

  // 대상 속성을 추가한다
		span.Attributes().PutStr("request.n", "test-value")
		span.Attributes().PutStr("http.method", "GET")

  // 트레이스를 소비한다
		err := connector.ConsumeTraces(ctx, traces)
		require.NoError(t, err)

  // 메트릭이 생성됐는지 확인한다
		assert.Equal(t, 1, len(metricsConsumer.AllMetrics()))
	})

	t.Run("span without target attribute does not generate metric", func(t *testing.T) {
  // 컨슈머를 초기화한다
		metricsConsumer.Reset()

  // 대상 속성이 없는 트레이스 데이터를 만든다
		traces := ptrace.NewTraces()
		resourceSpan := traces.ResourceSpans().AppendEmpty()
		scopeSpan := resourceSpan.ScopeSpans().AppendEmpty()
		span := scopeSpan.Spans().AppendEmpty()

  // 대상이 아닌 다른 속성을 추가한다
		span.Attributes().PutStr("http.method", "POST")
		span.Attributes().PutStr("user.id", "12345")

  // 트레이스를 소비한다
		err := connector.ConsumeTraces(ctx, traces)
		require.NoError(t, err)

  // 메트릭이 생성되지 않았는지 확인한다
		assert.Equal(t, 0, len(metricsConsumer.AllMetrics()))
	})

	t.Run("multiple spans with mixed attributes", func(t *testing.T) {
  // 컨슈머를 초기화한다
		metricsConsumer.Reset()

  // 스팬이 여러 개인 트레이스 데이터를 만든다
		traces := ptrace.NewTraces()
		resourceSpan := traces.ResourceSpans().AppendEmpty()
		scopeSpan := resourceSpan.ScopeSpans().AppendEmpty()

  // 대상 속성이 있는 첫 번째 스팬
		span1 := scopeSpan.Spans().AppendEmpty()
		span1.Attributes().PutStr("request.n", "value1")

  // 대상 속성이 없는 두 번째 스팬
		span2 := scopeSpan.Spans().AppendEmpty()
		span2.Attributes().PutStr("other.attr", "value2")

  // 트레이스를 소비한다
		err := connector.ConsumeTraces(ctx, traces)
		require.NoError(t, err)

  // 메트릭이 정확히 하나 생성되어야 한다(첫 번째 스팬에서만)
		assert.Equal(t, 1, len(metricsConsumer.AllMetrics()))
	})
}

func TestConnectorCapabilities(t *testing.T) {
	connector := &connectorImp{}
	capabilities := connector.Capabilities()
	assert.False(t, capabilities.MutatesData)
}

func TestCreateDefaultConfig(t *testing.T) {
	cfg := createDefaultConfig()
	assert.NotNil(t, cfg)

	exampleConfig := cfg.(*Config)
	assert.Equal(t, "request.n", exampleConfig.AttributeName)
}

func TestConfigValidation(t *testing.T) {
	t.Run("valid config", func(t *testing.T) {
		cfg := &Config{
			AttributeName: "test.attribute",
		}
		err := xconfmap.Validate(cfg)
		assert.NoError(t, err)
	})

	t.Run("invalid config - empty attribute name", func(t *testing.T) {
		cfg := &Config{
			AttributeName: "",
		}
		err := xconfmap.Validate(cfg)
		assert.Error(t, err)
		assert.Contains(t, err.Error(), "attribute_name must not be empty")
	})
}
```

### 테스트 실행하기

1. **`go.mod`에 테스트 의존성을 추가한다:**

   ```sh
   go mod tidy
   ```

2. **테스트를 실행한다:**

   ```sh
   go test -cover -v ./...
   ```

### 예상 테스트 출력

테스트가 성공하면 다음과 비슷한 출력이 표시된다.

```sh
go test -cover -v ./...
=== RUN   TestConsumeTraces
=== RUN   TestConsumeTraces/span_with_target_attribute_generates_metric
=== RUN   TestConsumeTraces/span_without_target_attribute_does_not_generate_metric
=== RUN   TestConsumeTraces/multiple_spans_with_mixed_attributes
--- PASS: TestConsumeTraces (0.00s)
    --- PASS: TestConsumeTraces/span_with_target_attribute_generates_metric (0.00s)
    --- PASS: TestConsumeTraces/span_without_target_attribute_does_not_generate_metric (0.00s)
    --- PASS: TestConsumeTraces/multiple_spans_with_mixed_attributes (0.00s)
=== RUN   TestConnectorCapabilities
--- PASS: TestConnectorCapabilities (0.00s)
=== RUN   TestCreateDefaultConfig
--- PASS: TestCreateDefaultConfig (0.00s)
=== RUN   TestConfigValidation
=== RUN   TestConfigValidation/valid_config
=== RUN   TestConfigValidation/invalid_config_-_empty_attribute_name
--- PASS: TestConfigValidation (0.00s)
    --- PASS: TestConfigValidation/valid_config (0.00s)
    --- PASS: TestConfigValidation/invalid_config_-_empty_attribute_name (0.00s)
PASS
coverage: 90.5% of statements
ok      github.com/gord02/exampleconnector      0.501s  coverage: 90.5% of statements
```

이 단위 테스트는 커넥터의 기능을 폭넓게 검증하며, OpenTelemetry 컬렉터 생태계에서 컴포넌트 동작을 검증하는 권장 방식이다.

OpenTelemetry Collector Builder에 관한 추가 자료:

- [사용자 정의 컬렉터 빌드하기](/docs/collector/extend/ocb/)
- [OpenTelemetry Collector Builder README](https://github.com/open-telemetry/opentelemetry-collector/tree/main/cmd/builder)
- [Dan Jaglowski의 OpenTelemetry 컬렉터의 연결된 옵저버빌리티 파이프라인](https://www.youtube.com/watch?v=uPpZ23iu6kI)
- [커넥터 README](https://github.com/open-telemetry/opentelemetry-collector/blob/main/connector/README.md)
