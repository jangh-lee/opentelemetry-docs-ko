---
title: Install the Collector on macOS
sidebar:
  label: macOS
---

macOS [releases](https://github.com/open-telemetry/opentelemetry-collector-releases/releases) are available for Intel and ARM systems. The releases are
packaged as gzipped tarballs (`.tar.gz`). To unpack them, run the following
commands:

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

Every Collector release includes an executable that you can unpack and run.
