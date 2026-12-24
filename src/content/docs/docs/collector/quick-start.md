---
title: 빠른 시작
description: 몇 분 만에 설정하고 텔레메트리를 수집한다!
---

OpenTelemetry 컬렉터는 [트레이스](/docs/concepts/signals/traces/), [메트릭](/docs/concepts/signals/metrics/), [로그](/docs/concepts/signals/logs/) 같은 텔레메트리를 받아 처리한 뒤, 컴포넌트 파이프라인을 거쳐 하나 이상의 옵저버빌리티 백엔드로 전달한다.

:::note
이 빠른 시작 데모는 기본적인 로컬 환경을 구성한다. 목표는 컬렉터의 동작 방식을 보여 주는 것이며, 프로덕션에 바로 쓸 수 있는 환경을 구성하는 것이 아니다.
:::

이 가이드에서는 다음을 수행한다.

- OpenTelemetry 컬렉터의 로컬 인스턴스를 시작한다
- 트레이스 데이터를 생성해 컬렉터로 보낸다
- 컬렉터가 데이터를 받아 처리하는지 확인한다

이 과정을 마치면 로컬 머신에서 실행되는 간단한 파이프라인이 생기고, 컬렉터가 옵저버빌리티 스택에서 어떤 위치를 차지하는지 더 분명히 알게 된다. 시작하기 전에 배경을 더 알고 싶다면 [컬렉터](/docs/collector/) 개요를 참고한다.

## 사전 요구 사항

시작하기 전에 다음 도구가 설치되어 있는지 확인한다.

- [Docker](https://www.docker.com/) 또는 호환되는 컨테이너 런타임: 컬렉터를
  실행하는 데 사용한다
- [Go](https://go.dev/) 최신 두 마이너 버전 중 하나: 텔레메트리 생성기를
  설치하는 데 사용한다
- [`GOBIN` 환경 변수](https://pkg.go.dev/cmd/go#hdr-Environment_variables) 설정: 설치한 Go 바이너리를 PATH에서 사용할 수
  있게 한다[^1]

`GOBIN`이 설정되어 있지 않으면 다음을 실행한다.

```sh
export GOBIN=${GOBIN:-$(go env GOPATH)/bin}
```

이 가이드는 `bash` 명령을 사용한다. 다른 셸을 사용한다면 명령 문법을 조정해야 할 수 있다.

[^1]:
    자세한 내용은
    [Your first program](https://go.dev/doc/code#Command)을 참고한다.

## 환경 설정

1. OpenTelemetry 컬렉터 코어
   [배포판](/docs/collector/distributions/)의 도커 이미지를 가져온다.

   ```sh
   docker pull otel/opentelemetry-collector:0.167.0
   ```

2. 텔레메트리를 생성하는 클라이언트를 흉내 내는 데 사용할 [telemetrygen](https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/cmd/telemetrygen)을
   설치한다.

   ```sh
   go install github.com/open-telemetry/opentelemetry-collector-contrib/cmd/telemetrygen@latest
   ```

## 텔레메트리 생성 및 수집

3. 컬렉터를 시작한다.

   ```sh
   docker run \
     -p 127.0.0.1:4317:4317 \
     -p 127.0.0.1:4318:4318 \
     -p 127.0.0.1:55679:55679 \
     otel/opentelemetry-collector:0.167.0 \
     2>&1 | tee collector-output.txt
   ```

   위 명령은 컬렉터를 로컬에서 실행하고 다음 세 포트를 연다.
   - `4317`: OTLP over gRPC. 대부분의 SDK가 기본으로 사용한다
   - `4318`: OTLP over HTTP. gRPC를 지원하지 않는 클라이언트용
   - `55679`: ZPages. 브라우저에서 열 수 있는 내장 디버그 UI

4. 별도의 터미널에서 트레이스를 생성한다.

   ```sh
   $GOBIN/telemetrygen traces --otlp-insecure --traces 3
   ```

   트레이스가 전송되었음을 확인하는 출력이 표시된다.

   ```text
   2024-01-16T14:33:15.692-0500  INFO  traces/worker.go:99  traces generated  {"worker": 0, "traces": 3}
   2024-01-16T14:33:15.692-0500  INFO  traces/traces.go:58  stop the batch span processor
   ```

5. 컬렉터를 실행한 터미널로 돌아가면 다음과 비슷한 트레이스 수집 활동이
   보인다.

   ```console
   $ grep -E '^Span|(ID|Name|Kind|time|Status \w+)\s+:' ./collector-output.txt
   Span #0
       Trace ID       : f30faffbde5fcf71432f89da1bf7bc14
       Parent ID      : 6f1ff7f9cf4ec1c7
       ID             : 8d1e820c1ac57337
       Name           : okey-dokey
       Kind           : Server
       Start time     : 2024-01-16 14:13:54.585877 +0000 UTC
       End time       : 2024-01-16 14:13:54.586 +0000 UTC
       Status code    : Unset
       Status message :
   Span #1
       Trace ID       : f30faffbde5fcf71432f89da1bf7bc14
       Parent ID      :
       ID             : 6f1ff7f9cf4ec1c7
       Name           : lets-go
       Kind           : Client
       Start time     : 2024-01-16 14:13:54.585877 +0000 UTC
       End time       : 2024-01-16 14:13:54.586 +0000 UTC
       Status code    : Unset
       Status message :
   ...
   ```

6. <kbd>Control-C</kbd>를 눌러 컬렉터를 중지한다.

## 다음 단계

여기까지 컬렉터를 로컬에서 실행하고 텔레메트리를 처음부터 끝까지 처리하는 과정을 확인했다. 이제 실제 환경에서 어떻게 사용하는지 배울 수 있다.

- [구성](/docs/collector/configuration/): 컬렉터의 구성 파일이 동작하는 방식과
  Jaeger나 프로메테우스 같은 실제 백엔드에 연결하는 방법을 알아본다.
- [배포 패턴](/docs/collector/deploy/): 컬렉터를 에이전트로 실행하는 것과
  게이트웨이로 실행하는 것의 차이를 이해한다.
- [컬렉터 설치](/docs/collector/install/): 바이너리와 쿠버네티스를 비롯해 도커
  외의 설치 방법을 살펴본다.
- [컴포넌트 레지스트리](/ecosystem/registry/?language=collector): 파이프라인
  확장에 사용할 수 있는 리시버, 프로세서, 익스포터를 둘러본다.
