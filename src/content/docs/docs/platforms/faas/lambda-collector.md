---
title: Lambda 컬렉터 구성
description: Lambda에 컬렉터 Lambda 레이어를 추가하고 구성한다
sidebar:
  label: Lambda 컬렉터 구성
---

OpenTelemetry 커뮤니티는 사용자에게 최대한의 유연성을 주기 위해 컬렉터를 계측 레이어와 분리된 Lambda 레이어로 제공한다. 이는 계측과 컬렉터를 함께 묶은 현재의 AWS Distribution of OpenTelemetry(ADOT) 구현과 다르다.

## OTel 컬렉터 Lambda 레이어의 ARN 추가

애플리케이션을 계측했다면 컬렉터 Lambda 레이어를 추가해 데이터를 수집하고 선택한 백엔드로 보내야 한다.

[최신 컬렉터 레이어 릴리스](https://github.com/open-telemetry/opentelemetry-lambda/releases)를 찾아, `<region>` 태그를 Lambda가 있는 리전으로 바꾼 뒤 그 ARN을 사용한다.

참고: Lambda 레이어는 리전 단위 리소스이므로 게시된 리전에서만 사용할 수 있다. Lambda 함수와 같은 리전의 레이어를 사용해야 한다. 커뮤니티는 사용할 수 있는 모든 리전에 레이어를 게시한다.

## OTel 컬렉터 구성

OTel 컬렉터 Lambda 레이어의 구성은 OpenTelemetry 표준을 따른다.

기본적으로 OTel 컬렉터 Lambda 레이어는 config.yaml을 사용한다.

### 원하는 백엔드의 환경 변수 설정

Lambda 환경 변수 설정에서 인증 토큰을 담을 새 변수를 만든다.

### 기본 익스포터 수정

`config.yaml` 파일에 원하는 익스포터가 아직 없으면 추가한다. 이전 단계에서 액세스 토큰용으로 설정한 환경 변수를 사용해 익스포터를 구성한다.

**익스포터용 환경 변수를 설정하지 않으면 기본 구성은 debug 익스포터로 데이터를 내보내는 것만 지원한다.** 기본 구성은 다음과 같다.

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: '0.0.0.0:4317'
      http:
        endpoint: '0.0.0.0:4318'

exporters:
  # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
  debug:
    verbosity: detailed

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [debug]
    metrics:
      receivers: [otlp]
      exporters: [debug]
  telemetry:
    metrics:
      address: localhost:8888
```

## Lambda 게시

변경 사항을 적용하려면 Lambda의 새 버전을 게시한다.

## OTel 컬렉터 고급 구성

사용자 정의 구성에서 지원하는 컴포넌트 목록은 여기에서 확인한다. 디버깅을 활성화하려면 구성 파일에서 로그 레벨을 debug로 설정할 수 있다. 아래 예시를 참고한다.

### 원하는 Confmap 프로바이더 선택

OTel Lambda 레이어는 `file`, `env`, `yaml`, `http`, `https`, `s3` 유형의 confmap 프로바이더를 지원한다. 여러 Confmap 프로바이더로 OTel 컬렉터 구성을 맞춤 설정하는 방법은 [Amazon Distribution of OpenTelemetry Confmap 프로바이더 문서](https://aws-otel.github.io/docs/components/confmap-providers#confmap-providers-supported-by-the-adot-collector)를 참고한다.

### 사용자 정의 구성 파일 만들기

다음은 루트 디렉터리에 있는 `collector.yaml` 구성 파일의 예시다.

```yaml
#collector.yaml in the root directory
#Set an environment variable 'OPENTELEMETRY_COLLECTOR_CONFIG_URI' to '/var/task/collector.yaml'

receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 'localhost:4317'
      http:
        endpoint: 'localhost:4318'

exporters:
  # 참고: v0.86.0 이전에는 `debug` 대신 `logging`을 사용한다.
  debug:
  awsxray:

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [awsxray]
    metrics:
      receivers: [otlp]
      exporters: [debug]
  telemetry:
    metrics:
      address: localhost:8888
```

### 환경 변수로 사용자 정의 구성 파일 연결

confmap 프로바이더로 컬렉터 구성을 준비했으면 Lambda 함수에 `OPENTELEMETRY_COLLECTOR_CONFIG_URI` 환경 변수를 만들고, 해당 confmap 프로바이더 기준의 구성 경로를 값으로 설정한다. 예를 들어 file confmap 프로바이더를 사용한다면 값을 `/var/task/<path>/<to>/<filename>`으로 설정한다. 그러면 익스텐션이 컬렉터 구성을 찾을 위치를 알 수 있다.

#### CLI로 사용자 정의 컬렉터 구성

Lambda 콘솔이나 AWS CLI로 설정할 수 있다.

```bash
aws lambda update-function-configuration --function-name Function --environment Variables={OPENTELEMETRY_COLLECTOR_CONFIG_URI=/var/task/collector.yaml}
```

#### CloudFormation에서 구성 환경 변수 설정

**CloudFormation** 템플릿으로도 환경 변수를 구성할 수 있다.

```yaml
Function:
  Type: AWS::Serverless::Function
  Properties:
    ...
    Environment:
      Variables:
        OPENTELEMETRY_COLLECTOR_CONFIG_URI: /var/task/collector.yaml
```

#### S3 객체에서 구성 로드

S3에서 구성을 로드하려면 함수에 연결된 IAM 역할에 해당 버킷의 읽기 권한이 있어야 한다.

```yaml
Function:
  Type: AWS::Serverless::Function
  Properties:
    ...
    Environment:
      Variables:
        OPENTELEMETRY_COLLECTOR_CONFIG_URI: s3://<bucket_name>.s3.<region>.amazonaws.com/collector_config.yaml
```
