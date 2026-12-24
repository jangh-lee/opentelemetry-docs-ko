---
title: 개발
---

[OpenTelemetry Demo GitHub 리포지터리](https://github.com/open-telemetry/opentelemetry-demo)

이 데모를 개발하려면 여러 프로그래밍 언어의 도구가 필요하다. 가능한 경우 필요한 최소 버전을 표기하지만, 모든 도구를 최신 버전으로 갱신하기를 권장한다. OpenTelemetry demo 팀은 가능하면 이 리포지터리의 서비스를 의존성과 도구의 최신 버전으로 유지하려고 노력한다.

## protobuf 파일 생성

모든 서비스의 protobuf 파일은 `make generate-protobuf` 명령으로 생성한다. 이를 사용하면 (도커 없이) 코드를 로컬에서 컴파일하고 IntelliJ나 VS Code 같은 IDE의 힌트를 받을 수 있다. 파일을 생성하기 전에 frontend 소스 폴더에서 `npm install`을 실행해야 할 수 있다.

## 개발 도구 요건

### .NET

- .NET 11 SDK 이상

### C++

- build-essential
- cmake
- libcurl4-openssl-dev
- libprotobuf-dev
- nlohmann-json3-dev
- pkg-config
- protobuf-compiler

### Go

- Go 1.19+
- protoc-gen-go
- protoc-gen-go-grpc

### Java

- JDK 17+
- Gradle 7+

### JavaScript

- Node.js 16+

### PHP

- PHP 8.1+
- Composer 2.4+

### Python

- Python 3.10
- grpcio-tools 1.48+

### Ruby

- Ruby 3.1+

### Rust

- Rust 1.61+
- protoc 3.21+
- protobuf-dev
