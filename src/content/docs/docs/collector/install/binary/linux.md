---
title: Install the Collector on Linux
sidebar:
  label: Linux
---

Every Collector release includes APK, DEB and RPM packaging for Linux
amd64/arm64/i386 systems. You can find the default configuration in
`/etc/otelcol/config.yaml` after installation.

> Note: `systemd` is required for automatic service configuration.

## DEB installation

To get started on Debian systems, run the following commands:

<div class="otel-tabs">
<input type="radio" name="tabs-4" id="tab-4-1" checked /><label for="tab-4-1">AMD64</label>
<section>

```sh
sudo apt-get update
sudo apt-get -y install wget
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_amd64.deb
sudo dpkg -i otelcol_0.167.0_linux_amd64.deb
```

</section>
<input type="radio" name="tabs-4" id="tab-4-2" /><label for="tab-4-2">ARM64</label>
<section>

```sh
sudo apt-get update
sudo apt-get -y install wget
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_arm64.deb
sudo dpkg -i otelcol_0.167.0_linux_arm64.deb
```

</section>
<input type="radio" name="tabs-4" id="tab-4-3" /><label for="tab-4-3">i386</label>
<section>

```sh
sudo apt-get update
sudo apt-get -y install wget
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_386.deb
sudo dpkg -i otelcol_0.167.0_linux_386.deb
```

</section>
</div>

## RPM installation

To get started on Red Hat systems, run the following commands:

<div class="otel-tabs">
<input type="radio" name="tabs-5" id="tab-5-1" checked /><label for="tab-5-1">AMD64</label>
<section>

```sh
sudo yum update
sudo yum -y install wget systemctl
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_amd64.rpm
sudo rpm -ivh otelcol_0.167.0_linux_amd64.rpm
```

</section>
<input type="radio" name="tabs-5" id="tab-5-2" /><label for="tab-5-2">ARM64</label>
<section>

```sh
sudo yum update
sudo yum -y install wget systemctl
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_arm64.rpm
sudo rpm -ivh otelcol_0.167.0_linux_arm64.rpm
```

</section>
<input type="radio" name="tabs-5" id="tab-5-3" /><label for="tab-5-3">i386</label>
<section>

```sh
sudo yum update
sudo yum -y install wget systemctl
wget https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_386.rpm
sudo rpm -ivh otelcol_0.167.0_linux_386.rpm
```

</section>
</div>

## Manual installation

Linux [releases](https://github.com/open-telemetry/opentelemetry-collector-releases/releases) are available for various architectures. You can download the
binary file and install it on your machine manually:

<div class="otel-tabs">
<input type="radio" name="tabs-6" id="tab-6-1" checked /><label for="tab-6-1">AMD64</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_amd64.tar.gz
tar -xvf otelcol_0.167.0_linux_amd64.tar.gz
```

</section>
<input type="radio" name="tabs-6" id="tab-6-2" /><label for="tab-6-2">ARM64</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_arm64.tar.gz
tar -xvf otelcol_0.167.0_linux_arm64.tar.gz
```

</section>
<input type="radio" name="tabs-6" id="tab-6-3" /><label for="tab-6-3">i386</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_386.tar.gz
tar -xvf otelcol_0.167.0_linux_386.tar.gz
```

</section>
<input type="radio" name="tabs-6" id="tab-6-4" /><label for="tab-6-4">ppc64le</label>
<section>

```sh
curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_linux_ppc64le.tar.gz
tar -xvf otelcol_0.167.0_linux_ppc64le.tar.gz
```

</section>
</div>

## Automatic service configuration

When the OpenTelemetry Collector runs as a `systemd` service, it starts with the
`/etc/otelcol/config.yaml` configuration file by default.

If you want to change this setting, you can edit the `OTELCOL_OPTIONS` variable
in the `systemd` environment file, `/etc/otelcol/otelcol.conf`. You can also
define additional environment variables for the `otelcol` service in the same
file. For a complete list of supported options, run the following command:

```sh
/usr/bin/otelcol --help
```

If you modify the Collector configuration file (`config.yaml`) or the
environment file (`otelcol.conf`), you must restart the service to apply the
changes:

```sh
sudo systemctl restart otelcol
```

To check the log output from the `otelcol` service, run:

```sh
sudo journalctl -u otelcol
```
