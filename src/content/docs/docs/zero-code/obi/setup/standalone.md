---
title: OBI를 독립 실행형 프로세스로 실행
description: OBI를 독립 실행형 Linux 프로세스로 설정하고 실행하는 방법을 알아본다.
sidebar:
  label: 독립 실행형
---

OBI는 실행 중인 다른 프로세스를 검사할 수 있는 상승된 권한을 가진 독립 실행형 Linux OS 프로세스로 실행할 수 있다.

## 다운로드와 검증

OBI는 Linux(amd64, arm64)용 사전 빌드 바이너리를 제공한다. [릴리스 페이지](https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/tag/v1.0.0)에서 아키텍처에 맞는 아카이브를 내려받는다. 각 릴리스에는 다음이 포함된다.

- `obi-v<version>-linux-amd64.tar.gz` - Linux AMD64/x86_64 아카이브
- `obi-v<version>-linux-arm64.tar.gz` - Linux ARM64 아카이브
- `obi-v<version>-linux-amd64.cyclonedx.json` - AMD64 아카이브의 CycloneDX SBOM
- `obi-v<version>-linux-arm64.cyclonedx.json` - ARM64 아카이브의 CycloneDX SBOM
- `obi-v<version>-source-generated.cyclonedx.json` - 소스 생성 아카이브의
  CycloneDX SBOM
- `obi-java-agent-v<version>.cyclonedx.json` - 내장 Java 에이전트와 그 Java
  의존성의 CycloneDX SBOM
- `SHA256SUMS` - 릴리스 아카이브와 SBOM 자산 검증용 체크섬

각 아카이브, SBOM, `SHA256SUMS` 파일에는 `<asset>.bundle.json`이라는 Cosign 서명 번들이 있다.

같은 릴리스의 컨테이너 이미지도 게시된다. 이미지 풀과 서명 검증 방법은 [OBI를 도커 컨테이너로 실행](/docs/zero-code/obi/setup/docker/)을 참고한다.

원하는 버전과 아키텍처를 설정한다.

```sh
# 원하는 버전을 설정한다(최신 버전은 다음에서 확인)
# https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases)
VERSION=1.0.0

# 아키텍처를 확인한다
# Intel/AMD 64비트: amd64
# ARM 64비트: arm64
ARCH=amd64

# 아키텍처에 맞는 아카이브를 내려받는다
wget https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/download/v${VERSION}/obi-v${VERSION}-linux-${ARCH}.tar.gz

# Download checksums
wget https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/download/v${VERSION}/SHA256SUMS

# 아카이브를 검증한다
sha256sum -c SHA256SUMS --ignore-missing
```

검증에 성공하면 내려받은 파일마다 `OK` 결과가 출력된다.

```text
obi-v${VERSION}-linux-${ARCH}.tar.gz: OK
```

검증에 실패하면 `sha256sum`이 `FAILED`를 보고한다. 그런 경우에는 다음을 수행한다.

- `VERSION`이 내려받은 아카이브 및 `SHA256SUMS`와 일치하는지 확인한다
- 일부만 내려받은 파일을 삭제하고 다시 받는다
- 해당 릴리스에서 실제로 내려받은 파일만 검증한다

아카이브의 서명 번들을 내려받아 [Cosign](https://docs.sigstore.dev/cosign/verifying/verify/)으로 서명을 검증한다.

```sh
wget https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/download/v${VERSION}/obi-v${VERSION}-linux-${ARCH}.tar.gz.bundle.json

cosign verify-blob obi-v${VERSION}-linux-${ARCH}.tar.gz \
  --bundle obi-v${VERSION}-linux-${ARCH}.tar.gz.bundle.json \
  --certificate-identity "https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/.github/workflows/release.yml@refs/tags/v${VERSION}" \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com'
```

서명 검증에 성공하면 아카이브를 압축 해제한다.

```sh
tar -xzf obi-v${VERSION}-linux-${ARCH}.tar.gz
```

아카이브에는 다음이 들어 있다.

- `obi` - 메인 OBI 바이너리
- `LICENSE` - 프로젝트 라이선스
- `NOTICE` - 법적 고지
- `NOTICES/` - 서드파티 라이선스와 저작자 표시

:::note[중요]
OBI v0.6.0부터 Java 에이전트는 `obi` 바이너리에 내장된다. 별도의 `obi-java-agent.jar` 파일은 필요 없다. 런타임에 OBI는 내장 Java 에이전트를 `$XDG_CACHE_HOME/obi/java`(또는 `~/.cache/obi/java`)에 압축 해제해 캐시한다.

캐시 디렉터리는 `obi`를 실행하는 사용자 계정에 따라 결정된다. `sudo`를 사용하면 재정의하지 않는 한 캐시는 보통 root 사용자의 캐시 디렉터리(예: `/root/.cache/obi/java`)에 생성된다. 시스템이나 서비스 배포에서는 `XDG_CACHE_HOME`을 적절한 위치로 설정하거나(예: `XDG_CACHE_HOME=/var/cache/obi sudo -E obi ...`), 환경에 맞게 캐시 경로를 명시적으로 구성한다.
:::

## SBOM

CycloneDX SBOM 파일은 공급망 검토와 자동화를 위한 선택적 메타데이터이다. OBI를 설치하거나 실행하는 데는 필요 없다.

게시된 SBOM은 바이너리 아카이브와 내장 컴포넌트의 내용을 [CycloneDX JSON 형식](https://cyclonedx.org/)으로 기술한다. 표준 SBOM 도구로 바이너리를 실행하지 않고 의존성, 라이선스, 컴포넌트를 검사할 수 있다.

v1.0.0 아카이브 SBOM에는 내장 Java 에이전트의 Byte Buddy 의존성이 빠져 있으며 에이전트 버전이 `UNKNOWN`으로 보고된다. Java 의존성을 검사하려면 함께 제공되는 `obi-java-agent-v1.0.0.cyclonedx.json` SBOM과 그 서명 번들을 사용한다.

검사하려는 SBOM을 내려받는다.

```sh
# 내려받은 바이너리 아카이브의 SBOM
wget https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/download/v${VERSION}/obi-v${VERSION}-linux-${ARCH}.cyclonedx.json

# 내장 Java 에이전트와 그 Java 의존성의 SBOM
wget https://github.com/open-telemetry/opentelemetry-ebpf-instrumentation/releases/download/v${VERSION}/obi-java-agent-v${VERSION}.cyclonedx.json

# 선택 사항: 내려받은 SBOM 파일도 SHA256SUMS로 검증한다
sha256sum -c SHA256SUMS --ignore-missing
```

검사 명령 예시:

```sh
# 아카이브 SBOM의 컴포넌트 이름과 버전을 나열한다
jq '.components[] | {name, version}' obi-v${VERSION}-linux-${ARCH}.cyclonedx.json

# Grype로 SBOM을 스캔한다
grype sbom:obi-v${VERSION}-linux-${ARCH}.cyclonedx.json

# Java 에이전트 의존성 그래프를 검사한다
jq '.components[] | {name, version}' obi-java-agent-v${VERSION}.cyclonedx.json
```

## 시스템에 설치

아카이브를 압축 해제한 뒤 바이너리를 PATH에 있는 위치에 설치하면 어느 디렉터리에서든 사용할 수 있다.

다음 예시는 대부분의 Linux 배포판에서 표준 위치인 `/usr/local/bin`에 설치한다. PATH에 있는 다른 디렉터리에 설치해도 된다.

```bash
# 바이너리를 PATH에 있는 디렉터리로 옮긴다
sudo cp obi /usr/local/bin/

# Verify installation
obi --version
```

## OBI 설정

1. [구성 옵션](/docs/zero-code/obi/configure/options/) 문서에 따라 구성 파일을 만든다.
   [OBI 구성 YAML 예시](/docs/zero-code/obi/configure/example/)에서 시작할 수 있다.

2. OBI를 특권 프로세스로 실행한다.

   ```bash
   sudo obi --config=<path to config file>
   ```

   OBI를 PATH에 설치하지 않았다면 압축을 해제한 디렉터리에서 실행할 수 있다.

   ```bash
   sudo ./obi --config=<path to config file>
   ```

## 권한

OBI가 올바르게 동작하려면 상승된 권한이 필요하다. 필요한 capability에 관한 자세한 내용은 [보안 문서](/docs/zero-code/obi/security/)를 참고한다.
