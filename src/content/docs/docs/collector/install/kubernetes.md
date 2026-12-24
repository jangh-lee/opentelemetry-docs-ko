---
title: 쿠버네티스로 컬렉터 설치하기
sidebar:
  label: 쿠버네티스
---

다음 명령을 사용해 OpenTelemetry 컬렉터를 데몬셋(DaemonSet)과 단일 게이트웨이 인스턴스로 설치한다.

```sh
kubectl apply -f https://raw.githubusercontent.com/open-telemetry/opentelemetry-collector/v0.167.0/examples/k8s/otel-config.yaml
```

이 예시는 출발점이다. 프로덕션에 적합한 사용자 정의와 설치는 [OpenTelemetry Helm Charts](/docs/platforms/kubernetes/helm/)를 참고한다.

[OpenTelemetry Operator](/docs/platforms/kubernetes/operator/)를 사용해 OpenTelemetry 컬렉터 인스턴스를 프로비저닝하고 유지 관리할 수도 있다. Operator에는 자동 업그레이드 처리, OpenTelemetry 구성에 기반한 `Service` 구성, 디플로이먼트에 사이드카 자동 주입 등의 기능이 있다.

쿠버네티스에서 컬렉터를 사용하는 방법은 [쿠버네티스 시작하기](/docs/platforms/kubernetes/getting-started/)를 참고한다.
