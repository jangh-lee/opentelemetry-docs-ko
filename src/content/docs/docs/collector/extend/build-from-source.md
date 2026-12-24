---
title: 소스에서 빌드하기
description: 소스에서 OpenTelemetry 컬렉터를 빌드하는 방법
---

다음 명령을 사용하면 로컬 운영 체제에 맞춰 최신 버전의 컬렉터를 빌드할 수 있다.

```sh
git clone https://github.com/open-telemetry/opentelemetry-collector.git
cd opentelemetry-collector
make install-tools
make otelcorecol
```
