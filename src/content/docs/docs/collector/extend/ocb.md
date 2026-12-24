---
title: OpenTelemetry Collector Builder로 사용자 정의 컬렉터 빌드하기
description: 자체 OpenTelemetry 컬렉터 배포판 구성하기
sidebar:
  label: 사용자 정의 컬렉터 빌드
---

OpenTelemetry 컬렉터에는 특정 컴포넌트가 미리 구성된 공식 [배포판](/docs/collector/distributions/)이 있다. 더 높은 유연성이 필요하면 [OpenTelemetry Collector Builder](https://github.com/open-telemetry/opentelemetry-collector/tree/main/cmd/builder)(`ocb`)를 사용해 사용자 정의 컴포넌트, 업스트림 컴포넌트, 그 밖의 공개 컴포넌트를 포함한 자체 배포판의 사용자 정의 바이너리를 생성할 수 있다.

다음 안내서는 `ocb`로 자체 컬렉터를 빌드하기 시작하는 방법을 보여준다. 이 예시에서는 사용자 정의 컴포넌트의 개발과 테스트를 지원하는 컬렉터 배포판을 만든다. 선호하는 Golang 통합 개발 환경(IDE)에서 컬렉터 컴포넌트를 바로 실행하고 디버깅할 수 있다. IDE의 모든 디버깅 기능(스택 트레이스는 훌륭한 스승이다!)을 활용해 컬렉터가 컴포넌트 코드와 상호작용하는 방식을 파악한다.

## 사전 요구 사항

`ocb` 도구로 컬렉터 배포판을 빌드하려면 Go가 필요하다. 시작하기 전에 머신에 [호환되는 버전](https://github.com/open-telemetry/opentelemetry-collector/blob/main/README.md#compatibility)의 Go를 [설치](https://go.dev/doc/install)한다.

<a id="install-the-opentelemetry-collector-builder"></a>

## OpenTelemetry Collector Builder 설치하기

`ocb` 바이너리는 [`cmd/builder` 태그](https://github.com/open-telemetry/opentelemetry-collector-releases/tags)가 붙은 OpenTelemetry 컬렉터 릴리스에서 내려받을 수 있는 애셋으로 제공된다. 사용하는 운영 체제와 칩셋에 맞는 애셋을 찾아 내려받는다.

<div class="otel-tabs">
<input type="radio" name="tabs-3" id="tab-3-1" checked /><label for="tab-3-1">Linux (AMD 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o ocb \
https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fbuilder%2Fv0.159.0/ocb_0.159.0_linux_amd64
chmod +x ocb
```

</section>
<input type="radio" name="tabs-3" id="tab-3-2" /><label for="tab-3-2">Linux (ARM 64)</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o ocb \
https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fbuilder%2Fv0.159.0/ocb_0.159.0_linux_arm64
chmod +x ocb
```

</section>
<input type="radio" name="tabs-3" id="tab-3-3" /><label for="tab-3-3">Linux (ppc64le) </label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fL -o ocb \
https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fbuilder%2Fv0.159.0/ocb_0.159.0_linux_ppc64le
chmod +x ocb
```

</section>
<input type="radio" name="tabs-3" id="tab-3-4" /><label for="tab-3-4">macOS</label>
<section>

```sh
brew tap open-telemetry/tap
brew trust open-telemetry/tap
brew install ocb
```

</section>
<input type="radio" name="tabs-3" id="tab-3-5" /><label for="tab-3-5">Windows (AMD 64)</label>
<section>

```sh
Invoke-WebRequest -Uri "https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/cmd%2Fbuilder%2Fv0.159.0/ocb_0.159.0_windows_amd64.exe" -OutFile "ocb.exe"
Unblock-File -Path "ocb.exe"
```

</section>
</div>

`ocb`가 올바르게 설치되었는지 확인하려면 터미널에 `./ocb help`를 입력한다. 콘솔에 `help` 명령의 출력이 표시되어야 한다.

<a id="configure-the-opentelemetry-collector-builder"></a>

## OpenTelemetry Collector Builder 구성하기

`ocb`는 YAML 매니페스트 파일로 구성한다. 매니페스트에는 두 개의 주요 섹션이 있다. 첫 번째 섹션인 `dist`에는 코드 생성과 컴파일 과정을 구성하는 옵션이 있다. 두 번째 섹션에는 `extensions`, `exporters`, `receivers`, `processors` 같은 최상위 모듈 유형이 있다. 각 모듈 유형은 컴포넌트 목록을 받는다.

매니페스트의 `dist` 섹션에는 `ocb` 명령줄 `flags`에 해당하는 태그가 있다. 다음 표는 `dist` 섹션의 구성 옵션을 나열한다.

| 태그 | 설명 | 선택 사항 | 기본값 |
| ------------------ | ---------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------- |
| module: | 새 배포판의 모듈 이름. Go mod 규칙을 따른다 | 예(지정 권장) | `go.opentelemetry.io/collector/cmd/builder` |
| name: | 배포판의 바이너리 이름 | 예 | `otelcol-custom` |
| description: | 애플리케이션의 긴 이름 | 예 | `Custom OpenTelemetry Collector distribution` |
| output_path: | 출력(소스와 바이너리)을 기록할 경로 | 예 | `/var/folders/86/s7l1czb16g124tng0d7wyrtw0000gn/T/otelcol-distribution3618633831` |
| version: | 사용자 정의 OpenTelemetry 컬렉터의 버전 | 예 | `1.0.0` |
| go: | 생성한 소스를 컴파일할 때 사용할 Go 바이너리 | 예 | PATH의 go |
| debug_compilation: | 결과 바이너리에 디버그 심볼 유지 | 예 | False |

모든 `dist` 태그는 선택 사항이다. 사용자 정의 컬렉터 배포판을 다른 사용자에게 제공할지, 아니면 `ocb`로 컴포넌트 개발 및 테스트 환경의 뼈대를 만들지에 따라 사용자 정의 값을 지정할 수 있다.

`ocb`를 구성하려면 다음 단계를 따른다.

1. 다음 내용으로 `builder-config.yaml`이라는 매니페스트 파일을 만든다.

   ```yaml
   dist:
     name: otelcol-dev
     description: Basic OTel Collector distribution for Developers
     output_path: ./otelcol-dev
   ```

1. 이 사용자 정의 컬렉터 배포판에 포함할 컴포넌트의 모듈을 추가한다.
   여러 모듈과 컴포넌트를 추가하는 방법은
   [`ocb` 구성 문서](https://github.com/open-telemetry/opentelemetry-collector/tree/main/cmd/builder#configuration)를
   참고한다.

   이 예시 배포판에는 다음 컴포넌트를 추가한다.
   - 익스포터: OTLP와 Debug
   - 리시버: OTLP
   - 프로세서: Batch

   `builder-config.yaml` 매니페스트 파일은 다음과 같아야 한다.

   ```yaml
   dist:
     name: otelcol-dev
     description: Basic OTel Collector distribution for Developers
     output_path: ./otelcol-dev

   exporters:
     - gomod:
         go.opentelemetry.io/collector/exporter/debugexporter v0.159.0
     - gomod:
         go.opentelemetry.io/collector/exporter/otlpexporter v0.159.0

   processors:
     - gomod:
         go.opentelemetry.io/collector/processor/batchprocessor v0.159.0

   receivers:
     - gomod:
         go.opentelemetry.io/collector/receiver/otlpreceiver v0.159.0

   providers:
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/envprovider v1.48.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/fileprovider v1.48.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/httpprovider v1.48.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/httpsprovider v1.48.0
     - gomod:
         go.opentelemetry.io/collector/confmap/provider/yamlprovider v1.48.0
   ```

:::tip
사용자 정의 컬렉터에 추가할 수 있는 컴포넌트 목록은 [OpenTelemetry 레지스트리](/ecosystem/registry/?language=collector)를 참고한다. 각 레지스트리 항목에는 `builder-config.yaml`에 추가해야 하는 전체 이름과 버전이 있다.
:::

<a id="generate-the-code-and-build-your-collector-distribution"></a>

## 코드를 생성하고 컬렉터 배포판 빌드하기

:::note
이 섹션에서는 `ocb` 바이너리로 사용자 정의 컬렉터 배포판을 빌드하는 방법을 안내한다. 사용자 정의 컬렉터 배포판을 빌드해 쿠버네티스 같은 컨테이너 오케스트레이터에 배포하려면 이 섹션을 건너뛰고 [컬렉터 배포판 컨테이너화하기](#containerize-your-collector-distribution)를 참고한다.
:::

`ocb`를 설치하고 구성했으면 배포판을 빌드할 준비가 되었다.

터미널에 다음 명령을 입력해 `ocb`를 시작한다.

```sh
./ocb --config builder-config.yaml
```

명령의 출력은 다음과 같다.

```text
2025-06-13T14:25:03.037-0500	INFO	internal/command.go:85	OpenTelemetry Collector distribution builder	{"version": "0.159.0", "date": "2025-06-03T15:05:37Z"}
2025-06-13T14:25:03.039-0500	INFO	internal/command.go:108	Using config file	{"path": "builder-config.yaml"}
2025-06-13T14:25:03.040-0500	INFO	builder/config.go:99	Using go	{"go-executable": "/usr/local/go/bin/go"}
2025-06-13T14:25:03.041-0500	INFO	builder/main.go:76	Sources created	{"path": "./otelcol-dev"}
2025-06-13T14:25:03.445-0500	INFO	builder/main.go:108	Getting go modules
2025-06-13T14:25:04.675-0500	INFO	builder/main.go:87	Compiling
2025-06-13T14:25:17.259-0500	INFO	builder/main.go:94	Compiled	{"binary": "./otelcol-dev/otelcol-dev"}
```

매니페스트의 `dist` 섹션에 정의한 대로, 이제 컬렉터 배포판의 모든 소스 코드와 바이너리가 담긴 `otelcol-dev` 폴더가 생겼다.

폴더 구조는 다음과 같다.

```text
.
├── builder-config.yaml
├── ocb
└── otelcol-dev
    ├── components.go
    ├── components_test.go
    ├── go.mod
    ├── go.sum
    ├── main.go
    ├── main_others.go
    ├── main_windows.go
    └── otelcol-dev
```

생성된 코드로 컴포넌트 개발 프로젝트의 뼈대를 만든 뒤, 그 컴포넌트를 담은 자체 컬렉터 배포판을 빌드하고 배포할 수 있다.

<a id="containerize-your-collector-distribution"></a>

## 컬렉터 배포판 컨테이너화하기

:::note
이 섹션에서는 `Dockerfile` 안에서 컬렉터 배포판을 빌드하는 방법을 설명한다. 컬렉터 배포판을 쿠버네티스 같은 컨테이너 오케스트레이터에 배포해야 한다면 이 안내를 따른다. 컨테이너화하지 않고 컬렉터 배포판을 빌드하려면 [코드를 생성하고 컬렉터 배포판 빌드하기](#generate-the-code-and-build-your-collector-distribution)를 참고한다.
:::

다음 단계에 따라 사용자 정의 컬렉터를 컨테이너화한다.

1. 프로젝트에 새 파일 두 개를 추가한다.
   - `Dockerfile` - 컬렉터 배포판의 컨테이너 이미지 정의
   - `collector-config.yaml` - 배포판을 테스트하기 위한 최소 컬렉터 구성
     YAML

   이 파일을 추가하고 나면 파일 구조는 다음과 같다.

   ```text
   .
   ├── builder-config.yaml
   ├── collector-config.yaml
   └── Dockerfile
   ```

1. `Dockerfile`에 다음 내용을 추가한다. 이 정의는 컬렉터 배포판을 그 자리에서
   빌드하고, 결과 컬렉터 배포판 바이너리가 대상 컨테이너 아키텍처(예:
   `linux/arm64`, `linux/amd64`)와 일치하게 한다.

   ```dockerfile
   FROM alpine:3.19 AS certs
   RUN apk --update add ca-certificates

   FROM golang:1.25.0 AS build-stage
   WORKDIR /build

   COPY ./builder-config.yaml builder-config.yaml

   RUN --mount=type=cache,target=/root/.cache/go-build GO111MODULE=on go install go.opentelemetry.io/collector/cmd/builder@v0.159.0
   RUN --mount=type=cache,target=/root/.cache/go-build builder --config builder-config.yaml

   FROM gcr.io/distroless/base:latest

   ARG USER_UID=10001
   USER ${USER_UID}

   COPY ./collector-config.yaml /otelcol/collector-config.yaml
   COPY --from=certs /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
   COPY --chmod=755 --from=build-stage /build/otelcol-dev /otelcol

   ENTRYPOINT ["/otelcol/otelcol-dev"]
   CMD ["--config", "/otelcol/collector-config.yaml"]

   EXPOSE 4317 4318 12001
   ```

   :::note
   Dockerfile은 `COPY`와 `ENTRYPOINT` 지시어에서 `builder-config.yaml`의 배포판 이름 `otelcol-dev`를 참조한다. `builder-config.yaml`의 `dist` 섹션에서 `name`이나 `output_path`를 바꾸면, Dockerfile의 다음 줄도 그에 맞게 수정해야 한다.

   - `COPY --chmod=755 --from=build-stage /build/<dist_name> /otelcol`
   - `ENTRYPOINT ["/otelcol/<dist_name>"]`
   :::

1. `collector-config.yaml` 파일에 다음 정의를 추가한다.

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
       verbosity: detailed

   service:
     pipelines:
       traces:
         receivers: [otlp]
         exporters: [debug]
       metrics:
         receivers: [otlp]
         exporters: [debug]
       logs:
         receivers: [otlp]
         exporters: [debug]
   ```

1. 다음 명령으로 `linux/amd64`와 `linux/arm64`를 빌드 대상 아키텍처로 하는
   `ocb`의 멀티 아키텍처 도커 이미지를 빌드한다. 멀티 아키텍처 빌드에 관한
   자세한 내용은 이
   [블로그 게시물](https://blog.jaimyn.dev/how-to-build-multi-architecture-docker-images-on-an-m1-mac/)을
   참고한다.

   ```sh
   # 도커 멀티 아키텍처 빌드 활성화
   docker run --rm --privileged tonistiigi/binfmt --install all
   docker buildx create --name mybuilder --use

   # 도커 이미지를 Linux AMD와 ARM용으로 빌드하고
   # 결과를 "docker images"에 로드
   docker buildx build --load \
     -t <collector_distribution_image_name>:<version> \
     --platform=linux/amd64,linux/arm64 .

   # 새로 빌드한 이미지 테스트
   docker run -it --rm -p 4317:4317 -p 4318:4318 \
       --name otelcol <collector_distribution_image_name>:<version>
   ```

## 더 읽을거리

- [리시버 빌드하기](/docs/collector/extend/custom-component/receiver/)
- [커넥터 빌드하기](/docs/collector/extend/custom-component/connector/)
