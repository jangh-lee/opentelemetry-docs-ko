---
title: 제로 코드
description: 코드를 작성하지 않고 애플리케이션에 옵저버빌리티를 추가하는 방법을 알아본다
---

[운영 담당자](/docs/getting-started/ops/)는 소스를 편집하지 않고 하나 이상의 애플리케이션에 옵저버빌리티를 추가하고 싶을 수 있다. OpenTelemetry를 사용하면 [코드 기반 계측](/docs/concepts/instrumentation/code-based/)을 위한 OpenTelemetry API & SDK를 쓰지 않고도 서비스의 옵저버빌리티를 빠르게 일부 확보할 수 있다.

![제로 코드](../../../../../../assets/docs/concepts/instrumentation/zero-code/zero-code.svg)

제로 코드 계측은 보통 에이전트나 에이전트와 비슷한 설치 방식으로 애플리케이션에 OpenTelemetry API와 SDK 기능을 추가한다. 구체적인 메커니즘은 언어마다 다를 수 있으며, 바이트코드 조작, 몽키 패칭, eBPF 등으로 OpenTelemetry API와 SDK 호출을 애플리케이션에 주입한다.

일반적으로 제로 코드 계측은 사용 중인 라이브러리에 계측을 추가한다. 즉, 요청과 응답, 데이터베이스 호출, 메시지 큐 호출 등이 계측 대상이다. 하지만 애플리케이션 코드는 보통 계측되지 않는다. 코드를 계측하려면 [코드 기반 계측](/docs/concepts/instrumentation/code-based/)을 사용해야 한다.

또한 제로 코드 계측에서는 로드할 [계측 라이브러리](/docs/concepts/instrumentation/libraries/)와 [익스포터](/docs/concepts/components/#exporters)를 구성할 수 있다.

제로 코드 계측은 환경 변수와, 시스템 속성이나 초기화 메서드에 전달하는 인자 같은 언어별 메커니즘으로 구성할 수 있다. 시작하려면 선택한 옵저버빌리티 백엔드에서 서비스를 식별할 수 있도록 서비스 이름만 구성하면 된다.

다음을 비롯한 다른 구성 옵션도 있다.

- 데이터 소스별 구성
- 익스포터 구성
- 전파자 구성
- 리소스 구성

자동 계측은 다음 언어에서 사용할 수 있다.

- [.NET](/docs/zero-code/dotnet/)
- [Go](/docs/zero-code/go/)
- [Java](/docs/zero-code/java/)
- [JavaScript](/docs/zero-code/js/)
- [PHP](/docs/zero-code/php/)
- [Python](/docs/zero-code/python/)
