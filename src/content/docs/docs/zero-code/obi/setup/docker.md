---
title: OBI를 도커 컨테이너로 실행
description: 다른 컨테이너를 계측하는 독립 실행형 도커 컨테이너로 OBI를 설정하고 실행하는 방법을 알아본다.
sidebar:
  label: 도커
---

OBI는 다른 컨테이너에서 실행 중인 프로세스를 계측할 수 있는 독립 실행형 도커 컨테이너로 실행할 수 있다.

OBI 컨테이너 이미지는 두 레지스트리에 게시된다.

- [Docker Hub](https://hub.docker.com/r/otel/ebpf-instrument):
  `otel/ebpf-instrument:v<version>`
- [GHCR](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/pkgs/container/opentelemetry-ebpf-instrumentation%2Febpf-instrument):
  `ghcr.io/open-telemetry/opentelemetry-ebpf-instrumentation/ebpf-instrument:v<version>`

개발 태그도 Docker Hub에 다음과 같이 게시된다.

```text
otel/ebpf-instrument:main
```

배포는 `v1.0.0` 같은 릴리스 태그로 고정한다. `main`과 `latest` 태그는 시간이 지나면서 바뀌며 호환성을 보장하지 않는다.

OBI 컨테이너는 다음과 같이 구성해야 한다.

- 아래 예시에서는 **privileged** 컨테이너로 실행하거나,
  [활성화한 기능에 필요한 capability](/docs/zero-code/obi/security/)를 부여한다. v0.14.0부터
  대부분의 프로브에는 `SYS_ADMIN`이 필요 없다. Go 라이브러리 수준 컨텍스트
  전파와 그 밖의 사용자 메모리 쓰기 기능에는 여전히 필요하다.
- 다른 컨테이너의 프로세스에 접근할 수 있도록 `host` PID 네임스페이스를
  사용한다.

## 이미지 서명과 검증

OBI 컨테이너 이미지는 GitHub Actions의 OIDC(OpenID Connect) 프로토콜로 인증한 임시 키를 사용해 [Cosign](https://docs.sigstore.dev/cosign/signing/overview/)으로 서명한다. 이를 통해 OpenTelemetry 프로젝트가 게시한 컨테이너의 진위와 무결성을 보장한다.

다음 명령으로 컨테이너 이미지의 서명을 검증할 수 있다.

```sh
export VERSION=v1.0.0

# Docker Hub의 릴리스 이미지를 검증한다
cosign verify --certificate-identity-regexp 'https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/' --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' otel/ebpf-instrument:${VERSION}

# GHCR의 같은 릴리스를 검증한다
cosign verify --certificate-identity-regexp 'https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/' --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' ghcr.io/open-telemetry/opentelemetry-ebpf-instrumentation/ebpf-instrument:${VERSION}
```

검증에 성공하면 Cosign 클레임이 확인되었음을 알리고 서명된 이미지 다이제스트를 표시한다. 검증에 실패하면 다음을 확인한다.

- 조회한 레지스트리에 해당 태그가 있는지 확인한다
- `main`이 아니라 게시된 릴리스 태그를 검증하고 있는지 확인한다
- 위에 나온 GitHub OIDC 발급자와 ID 정규 표현식을 사용하고 있는지 확인한다

## 도커 CLI 예시

이 예시에는 HTTP/S 또는 gRPC 서비스를 실행하는 컨테이너가 필요하다. 없으면 [Go로 작성한 간단한 블로그 엔진 서비스](https://macias.info)를 사용할 수 있다.

```sh
export VERSION=v1.0.0
docker run -p 18443:8443 --name goblog mariomac/goblog:dev
```

위 명령은 간단한 HTTPS 애플리케이션을 실행한다. 프로세스는 컨테이너 내부 포트 `8443`을 열고, 이 포트는 호스트 수준에서 포트 `18443`으로 노출된다.

OBI가 stdout에 출력하고 (컨테이너) 포트를 수신해 실행 파일을 검사하도록 환경 변수를 설정한다.

```sh
export OTEL_EBPF_TRACE_PRINTER=text
export OTEL_EBPF_OPEN_PORT=8443
```

OBI는 다음 설정으로 실행해야 한다.

- 이 예시에서는 `--privileged` 모드 또는 활성화한 기능에 필요한 capability
- `--pid=host` 옵션으로 지정하는 호스트 PID 네임스페이스

```sh
docker run --rm \
  -e OTEL_EBPF_OPEN_PORT=8443 \
  -e OTEL_EBPF_TRACE_PRINTER=text \
  --pid=host \
  --privileged \
  otel/ebpf-instrument:${VERSION}
```

OBI가 실행되면 브라우저에서 `https://localhost:18443`을 열고, 앱을 사용해 테스트 데이터를 생성한 뒤, OBI가 stdout에 다음과 비슷한 트레이스 요청을 출력하는지 확인한다.

```sh
time=2023-05-22T14:03:42.402Z level=INFO msg="creating instrumentation pipeline"
time=2023-05-22T14:03:42.526Z level=INFO msg="Starting main node"
2023-05-22 14:03:53.5222353 (19.066625ms[942.583µs]) 200 GET / [172.17.0.1]->[localhost:18443] size:0B
2023-05-22 14:03:53.5222353 (355.792µs[321.75µs]) 200 GET /static/style.css [172.17.0.1]->[localhost:18443] size:0B
2023-05-22 14:03:53.5222353 (170.958µs[142.916µs]) 200 GET /static/img.png [172.17.0.1]->[localhost:18443] size:0B
2023-05-22 14:13:47.52221347 (7.243667ms[295.292µs]) 200 GET /entry/201710281345_instructions.md [172.17.0.1]->[localhost:18443] size:0B
2023-05-22 14:13:47.52221347 (115µs[75.625µs]) 200 GET /static/style.css [172.17.0.1]->[localhost:18443] size:0B
```

OBI가 대상 HTTP 서비스를 트레이싱하고 있으니, 메트릭과 트레이스를 OpenTelemetry 엔드포인트로 보내거나 Prometheus가 메트릭을 스크레이프하도록 구성한다.

트레이스와 메트릭을 내보내는 방법은 [구성 옵션](/docs/zero-code/obi/configure/options/) 문서를 참고한다.

## Docker Compose 예시

다음 Docker compose 파일은 도커 CLI 예시와 같은 기능을 구현한다.

```yaml
version: '3.8'

services:
  # 계측할 서비스. 계측하려는 다른
  # 컨테이너로 바꿔도 된다.
  goblog:
    image: mariomac/goblog:dev
    ports:
      # 포트 18843을 노출해 컨테이너 포트 8443으로 전달한다
      - '18443:8443'

  autoinstrumenter:
    image: otel/ebpf-instrument:v1.0.0
    pid: 'host'
    privileged: true
    environment:
      OTEL_EBPF_TRACE_PRINTER: text
      OTEL_EBPF_OPEN_PORT: 8443
```

다음 명령으로 Docker compose 파일을 실행하고 앱을 사용해 트레이스를 생성한다.

```sh
docker compose -f compose-example.yml up
```

## 컨텍스트 전파

위 예시는 컨텍스트 전파를 활성화하지 않는다. `OTEL_EBPF_BPF_CONTEXT_PROPAGATION`을 설정하면 다음 호스트 경로도 OBI 컨테이너에 마운트한다.

- `/sys/kernel/tracing`: 커널 6.6.128+, 6.12.75+, 6.18.14+, 6.19+에서 OBI가
  FIONREAD 보정 검사를 실행하려면 이 마운트가 필요하다. 마운트하지 않으면 OBI는
  컨텍스트 전파를 비활성화한다. 자세한 내용은
  [컨텍스트 전파에 필요한 호스트 마운트](/docs/zero-code/obi/security/#required-host-mount-for-context-propagation)를
  참고한다.
- `/sys/fs/cgroup`: OBI는 이 경로를 사용해 새로 생성되는 소켓을 감시한다.
  마운트하지 않으면 일부 요청의 컨텍스트가 전파되지 않을 수 있다. 자세한 내용은
  [분산 트레이스](/docs/zero-code/obi/distributed-traces/)를 참고한다.

```yaml
services:
  autoinstrumenter:
    image: otel/ebpf-instrument:v1.0.0
    pid: 'host'
    privileged: true
    volumes:
      - /sys/kernel/tracing:/sys/kernel/tracing
      - /sys/fs/cgroup:/sys/fs/cgroup
    environment:
      OTEL_EBPF_OPEN_PORT: 8443
      OTEL_EBPF_BPF_CONTEXT_PROPAGATION: headers
```
