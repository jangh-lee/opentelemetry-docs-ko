---
title: 컬렉터 설치하기
sidebar:
  label: 설치
---

OpenTelemetry 컬렉터는 다양한 운영 체제와 아키텍처에 배포할 수 있다. 다음 안내는 환경에 맞는 최신 안정 버전의 컬렉터를 내려받아 설치하는 방법을 보여준다.

시작하기 전에 [배포 패턴](/docs/collector/deploy/), [컴포넌트](/docs/collector/components/), [구성](/docs/collector/configuration/)을 포함한 컬렉터의 기본 개념을 이해해야 한다.

## 소스에서 빌드하기

다음 명령을 사용하면 로컬 운영 체제에 맞춰 최신 버전의 컬렉터를 빌드할 수 있다.

```sh
git clone https://github.com/open-telemetry/opentelemetry-collector.git
cd opentelemetry-collector
make install-tools
make otelcorecol
```
