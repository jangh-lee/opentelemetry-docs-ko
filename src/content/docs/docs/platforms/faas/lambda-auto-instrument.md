---
title: Lambda 자동 계측
description: OpenTelemetry로 Lambda를 자동 계측한다
---

OpenTelemetry 커뮤니티는 다음 언어용 독립 실행형 계측 Lambda 레이어를 제공한다.

- Java
- JavaScript
- Python
- Ruby

AWS 포털에서 이 레이어를 Lambda에 추가하면 애플리케이션을 자동으로 계측할 수 있다. 이 레이어에는 컬렉터가 포함되어 있지 않으므로, 데이터를 보낼 외부 컬렉터 인스턴스를 구성하지 않는다면 컬렉터를 반드시 추가해야 한다.

## OTel 컬렉터 Lambda 레이어의 ARN 추가

[컬렉터 Lambda 레이어 안내](/docs/platforms/faas/lambda-collector/)를 참고해 애플리케이션에 레이어를 추가하고 컬렉터를 구성한다. 이 작업을 먼저 하는 것을 권장한다.

## 언어 요구 사항

<div class="otel-tabs">
<input type="radio" name="tabs-125" id="tab-125-1" checked /><label for="tab-125-1">Java</label>
<section>

Lambda 레이어는 Java 8, 11, 17(Corretto) Lambda 런타임을 지원한다. 지원하는 Java 버전에 관한 자세한 내용은 [OpenTelemetry Java 문서](/docs/languages/java/)를 참고한다.

**참고:** Java 자동 계측 에이전트는 Lambda 레이어에 들어 있다. 자동 계측은 AWS Lambda의 시작 시간에 눈에 띄는 영향을 준다. 따라서 초기화하는 동안 최초 요청에서 타임아웃이 발생하지 않게 프로덕션 요청을 처리하려면 일반적으로 프로비저닝된 동시성(provisioned concurrency)과 워밍업 요청을 함께 사용해야 한다.

기본적으로 레이어의 OTel Java 에이전트는 애플리케이션의 모든 코드를 자동 계측하려 한다. 이는 Lambda 콜드 스타트 시간에 부정적인 영향을 줄 수 있다.

애플리케이션에서 사용하는 라이브러리/프레임워크의 자동 계측만 활성화하는 것을 권장한다.

특정 계측만 활성화하려면 다음 환경 변수를 사용할 수 있다.

- `OTEL_INSTRUMENTATION_COMMON_DEFAULT_ENABLED`: false로 설정하면 레이어의
  자동 계측이 비활성화되어, 각 계측을 개별로 활성화해야
  한다.
- `OTEL_INSTRUMENTATION_<NAME>_ENABLED`: 특정 라이브러리나 프레임워크의 자동
  계측을 활성화하려면 true로 설정한다. `<NAME>`을 활성화하려는 계측으로
  바꾼다. 사용할 수 있는 계측 목록은
  [특정 에이전트 계측 억제](/docs/zero-code/java/agent/disable/#suppressing-specific-agent-instrumentation)를 참고한다.

예를 들어 Lambda와 AWS SDK의 자동 계측만 활성화하려면 다음 환경 변수를 설정한다.

```sh
OTEL_INSTRUMENTATION_COMMON_DEFAULT_ENABLED=false
OTEL_INSTRUMENTATION_AWS_LAMBDA_ENABLED=true
OTEL_INSTRUMENTATION_AWS_SDK_ENABLED=true
```

</section>
<input type="radio" name="tabs-125" id="tab-125-2" /><label for="tab-125-2">JavaScript</label>
<section>

Lambda 레이어는 Node.js v18 이상의 Lambda 런타임을 지원한다. 지원하는 JavaScript 및 Node.js 버전에 관한 자세한 내용은 [OpenTelemetry JavaScript 문서](https://github.com/open-telemetry/opentelemetry-js)를 참고한다.

</section>
<input type="radio" name="tabs-125" id="tab-125-3" /><label for="tab-125-3">Python</label>
<section>

Lambda 레이어는 Python 3.9 이상의 Lambda 런타임을 지원한다. 지원하는 Python 버전에 관한 자세한 내용은 [OpenTelemetry Python 문서](https://github.com/open-telemetry/opentelemetry-python/blob/main/README.md#python-version-support)와 [PyPi](https://pypi.org/project/opentelemetry-api/)의 패키지를 참고한다.

</section>
<input type="radio" name="tabs-125" id="tab-125-4" /><label for="tab-125-4">Ruby</label>
<section>

Lambda 레이어는 Ruby 3.2와 3.3 Lambda 런타임을 지원한다. 지원하는 OpenTelemetry Ruby SDK 및 API 버전에 관한 자세한 내용은 [OpenTelemetry Ruby 문서](https://github.com/open-telemetry/opentelemetry-ruby/blob/main/README.md#compatibility)와 [RubyGem](https://rubygems.org/search?query=opentelemetry)의 패키지를 참고한다.

</section>
</div>

## `AWS_LAMBDA_EXEC_WRAPPER` 구성

Node.js, Java, Ruby, Python에서는 `AWS_LAMBDA_EXEC_WRAPPER=/opt/otel-handler`를 설정해 애플리케이션의 진입점을 바꾼다. 이 래퍼 스크립트는 자동 계측을 적용한 상태로 Lambda 애플리케이션을 호출한다.

## 계측 Lambda 레이어의 ARN 추가

Lambda 함수에서 OTel 자동 계측을 활성화하려면 계측 레이어와 컬렉터 레이어를 추가해 구성한 다음 트레이싱을 활성화해야 한다.

1. AWS 콘솔에서 계측하려는 Lambda 함수를 연다.
2. Designer의 Layers 섹션에서 Add a layer를 선택한다.
3. specify an ARN에 레이어 ARN을 붙여 넣은 다음 Add를 선택한다.

사용하는 언어의 [최신 계측 레이어 릴리스](https://github.com/open-telemetry/opentelemetry-lambda/releases)를 찾아, `<region>` 태그를 Lambda가 있는 리전으로 바꾼 뒤 그 ARN을 사용한다.

참고: Lambda 레이어는 리전 단위 리소스이므로 게시된 리전에서만 사용할 수 있다. Lambda 함수와 같은 리전의 레이어를 사용해야 한다. 커뮤니티는 사용할 수 있는 모든 리전에 레이어를 게시한다.

## SDK 익스포터 구성

gRPC / HTTP 리시버가 있는 내장 컬렉터가 있다면 Lambda 레이어가 사용하는 기본 익스포터는 아무것도 바꾸지 않아도 동작한다. 환경 변수를 수정할 필요가 없다. 다만 언어에 따라 프로토콜 지원 수준과 기본값이 다르며, 이는 아래에 정리되어 있다.

<div class="otel-tabs">
<input type="radio" name="tabs-126" id="tab-126-1" checked /><label for="tab-126-1">Java</label>
<section>

`OTEL_EXPORTER_OTLP_PROTOCOL=grpc`, 지원: `grpc`, `http/protobuf`, `http/json` `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317`

</section>
<input type="radio" name="tabs-126" id="tab-126-2" /><label for="tab-126-2">JavaScript</label>
<section>

`OTEL_EXPORTER_OTLP_PROTOCOL` 환경 변수는 지원하지 않는다. 하드 코딩된 익스포터는 `http/protobuf` 프로토콜을 사용한다. `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`

</section>
<input type="radio" name="tabs-126" id="tab-126-3" /><label for="tab-126-3">Python</label>
<section>

`OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, 지원: `http/protobuf`, `http/json` `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`

</section>
<input type="radio" name="tabs-126" id="tab-126-4" /><label for="tab-126-4">Ruby</label>
<section>

`OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`, 지원: `http/protobuf`
`OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318`

</section>
</div>

## Lambda 게시

Lambda의 새 버전을 게시해 새 변경 사항과 계측을 배포한다.
