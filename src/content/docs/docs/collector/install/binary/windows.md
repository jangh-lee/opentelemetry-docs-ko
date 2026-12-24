---
title: Windows에 컬렉터 설치하기
sidebar:
  label: Windows
---

Windows [릴리스](https://github.com/open-telemetry/opentelemetry-collector-releases/releases)는 MSI 설치 프로그램과 gzip으로 압축한 tarball(`.tar.gz`)로 제공된다.

## MSI 설치

MSI는 배포판 이름을 딴 Windows 서비스로 컬렉터를 설치하며, 표시 이름은 "OpenTelemetry Collector"다. 배포판 이름으로 응용 프로그램 이벤트 로그 원본도 등록한다.

```powershell
msiexec /i "https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_windows_x64.msi"
```

## 수동 설치

gzip으로 압축한 tarball을 풀려면 다음 명령을 실행한다.

```powershell
Invoke-WebRequest -Uri "https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.167.0/otelcol_0.167.0_windows_amd64.tar.gz" -OutFile "otelcol_0.167.0_windows_amd64.tar.gz"
tar -xvzf otelcol_0.167.0_windows_amd64.tar.gz
```

모든 컬렉터 릴리스에는 설치해 실행할 수 있는 실행 파일이 포함된다.
