---
title: OpenTelemetry Helm 차트
sidebar:
  label: Helm 차트
---

## 소개

[Helm](https://helm.sh/)은 Kubernetes 애플리케이션을 관리하는 CLI 솔루션이다.

Helm을 사용하기로 했다면 [OpenTelemetry Helm 차트](https://github.com/open-telemetry/opentelemetry-helm-charts)로 [OpenTelemetry 컬렉터](/docs/collector/), [OpenTelemetry Operator](/docs/platforms/kubernetes/operator/), [OpenTelemetry Demo](/docs/demo/)의 설치를 관리할 수 있다.

다음 명령으로 OpenTelemetry Helm 리포지터리를 추가한다.

```sh
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
```
