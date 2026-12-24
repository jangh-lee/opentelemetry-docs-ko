---
title: Linux에 컬렉터 설치하기
sidebar:
  label: Linux
---

모든 컬렉터 릴리스에는 Linux amd64/arm64/i386 시스템용 APK, DEB, RPM 패키지가 포함된다. 설치 후 기본 구성은 `/etc/otelcol/config.yaml`에 있다.

> 참고: 자동 서비스 구성에는 `systemd`가 필요하다.

## DEB 설치

Debian 시스템에서 시작하려면 다음 명령을 실행한다.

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

## RPM 설치

Red Hat 시스템에서 시작하려면 다음 명령을 실행한다.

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

## 수동 설치

Linux [릴리스](https://github.com/open-telemetry/opentelemetry-collector-releases/releases)는 다양한 아키텍처용으로 제공된다. 바이너리 파일을 내려받아 머신에 직접 설치할 수 있다.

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

## 자동 서비스 구성

OpenTelemetry 컬렉터가 `systemd` 서비스로 실행되면 기본적으로 `/etc/otelcol/config.yaml` 구성 파일로 시작한다.

이 설정을 바꾸려면 `systemd` 환경 파일 `/etc/otelcol/otelcol.conf`의 `OTELCOL_OPTIONS` 변수를 수정한다. 같은 파일에서 `otelcol` 서비스의 추가 환경 변수도 정의할 수 있다. 지원하는 전체 옵션 목록은 다음 명령을 실행해 확인한다.

```sh
/usr/bin/otelcol --help
```

컬렉터 구성 파일(`config.yaml`)이나 환경 파일(`otelcol.conf`)을 수정하면, 변경 사항을 적용하기 위해 서비스를 다시 시작해야 한다.

```sh
sudo systemctl restart otelcol
```

`otelcol` 서비스의 로그 출력을 확인하려면 다음을 실행한다.

```sh
sudo journalctl -u otelcol
```
