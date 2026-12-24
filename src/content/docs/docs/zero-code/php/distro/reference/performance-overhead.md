---
title: 성능 오버헤드
description: OpenTelemetry PHP Distro 사용 시 성능 벤치마크 결과와 오버헤드를 최소화하는 지침.
---

이 페이지는 OpenTelemetry PHP Distro 사용이 성능에 미치는 영향을 정리하고 오버헤드를 최소화하는 지침을 제공한다.

다른 계측 에이전트와 마찬가지로 배포판은 애플리케이션 프로세스에서 실행되며 런타임 비용을 더한다. 정확한 영향은 아키텍처, 구성, 배포 환경, 워크로드에 따라 다르다.

아래 벤치마크는 로컬 도커 설정(`PHP-FPM 8.2 + NGINX`)에서 여러 PHP 옵저버빌리티 방식을 비교한다. 컬렉터가 있는 시나리오에서는 컬렉터도 로컬에서 실행되어 호스트 CPU 리소스를 공유한다.

## 벤치마크 설정

- 애플리케이션: PHP-FPM 8.2의 Laravel/Aimeos
- 환경: NGINX를 사용하는 로컬 도커
- 텔레메트리 대상: OTLP 호환 엔드포인트

## 결과

| 방식 | 요청당 평균 시간 \[ms\] | 오버헤드 \[ms\] |
| -------------------------------------------------------------- | ---------------------------: | --------------: |
| No agent                                                       |                        17.36 |            0.00 |
| 벤더 전용 APM 에이전트 | 20.63 | 3.27 |
| OpenTelemetry PHP Distro                                       |                        23.08 |            5.71 |
| OpenTelemetry PHP Distro + 로컬 컬렉터 | 24.37 | 7.01 |
| 기본(vanilla) OpenTelemetry PHP + protobuf(C 익스텐션) + 컬렉터 | 25.76 | 8.40 |
| 기본 OpenTelemetry PHP 순수 PHP protobuf 내보내기 + 컬렉터 | 49.02 | 31.66 |
| 기본 OpenTelemetry PHP 순수 PHP protobuf 내보내기 | 2158.58 | 2141.22 |

## 주요 결과

- OpenTelemetry PHP Distro는 순수 PHP protobuf 내보내기를 사용하는 기본
  OpenTelemetry PHP보다 오버헤드를 크게 줄인다.
- 로컬 컬렉터가 PHP 워커와 CPU를 두고 경합하면 오버헤드가 늘 수 있다.
- 이 벤치마크에서 기본 OpenTelemetry PHP의 순수 PHP protobuf 내보내기는 매우 큰
  오버헤드를 유발한다.

## 권장 사항

- 자체 워크로드와 인프라에서 오버헤드를 측정한다.
- 비동기 전송을 사용하는 OTLP HTTP/protobuf를 우선한다.
- 무거운 컬렉터 워크로드를 지연에 민감한 애플리케이션 워커와 같은 곳에 두지
  않는다.
- SLO를 충족하도록 샘플링 설정과 익스포터 설정을 조정한다.
