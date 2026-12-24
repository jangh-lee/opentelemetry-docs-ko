---
title: macOS에 컬렉터 설치하기
sidebar:
  label: macOS
---

macOS [릴리스](https://github.com/open-telemetry/opentelemetry-collector-releases/releases)는 Intel과 ARM 시스템용으로 제공된다. 릴리스는 gzip으로 압축한 tarball(`.tar.gz`)로 패키징되어 있다. 압축을 풀려면 다음 명령을 실행한다.

<div class="otel-tabs">
<input type="radio" name="tabs-7" id="tab-7-1" checked /><label for="tab-7-1">Intel</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_darwin_amd64.tar.gz
tar -xvf otelcol_0.167.0_darwin_amd64.tar.gz
```

</section>
<input type="radio" name="tabs-7" id="tab-7-2" /><label for="tab-7-2">ARM</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_darwin_arm64.tar.gz
tar -xvf otelcol_0.167.0_darwin_arm64.tar.gz
```

</section>
</div>

모든 컬렉터 릴리스에는 압축을 풀어 실행할 수 있는 실행 파일이 포함된다.
