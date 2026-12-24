---
title: 리소스
---

[리소스](/docs/concepts/resources/)는 텔레메트리를 생성하는 엔티티를 리소스 속성으로 나타낸다. 예를 들어 쿠버네티스의 컨테이너에서 실행되며 텔레메트리를 생성하는 프로세스에는 프로세스 이름, 파드 이름, 네임스페이스, 그리고 디플로이먼트(Deployment) 이름이 있을 수 있다. 이 네 속성은 모두 리소스에 포함할 수 있다.

옵저버빌리티 백엔드에서 리소스 정보를 사용하면 흥미로운 동작을 더 잘 조사할 수 있다. 예를 들어 트레이스나 메트릭 데이터가 시스템의 지연을 나타내면 특정 컨테이너, 파드, 쿠버네티스 디플로이먼트로 범위를 좁힐 수 있다.

리소스는 트레이서, 미터, 로거 프로바이더를 초기화할 때 지정해야 하며, 속성과 거의 같은 방식으로 만든다.

```go
res := resource.NewWithAttributes(
    semconv.SchemaURL,
    semconv.ServiceNameKey.String("myService"),
    semconv.ServiceVersionKey.String("1.0.0"),
    semconv.ServiceInstanceIDKey.String("abcdef12345"),
)

provider := sdktrace.NewTracerProvider(
    ...
    sdktrace.WithResource(res),
)
```

`semconv` 패키지를 사용해 리소스 속성의 [컨벤션 이름](/docs/concepts/semantic-conventions/)을 제공한 점에 유의한다. 이렇게 하면 이 시맨틱 컨벤션으로 생성한 텔레메트리의 소비자가 관련 속성을 쉽게 찾고 그 의미를 이해할 수 있다.

리소스는 `resource.Detector` 구현으로 자동 감지할 수도 있다. 이 `Detector`는 현재 실행 중인 프로세스, 프로세스가 실행되는 운영체제, 그 운영체제 인스턴스를 호스팅하는 클라우드 공급자, 그 밖의 여러 리소스 속성에 관한 정보를 발견할 수 있다.

```go
res, err := resource.New(
	context.Background(),
	resource.WithFromEnv(),      // Discover and provide attributes from OTEL_RESOURCE_ATTRIBUTES and OTEL_SERVICE_NAME environment variables.
	resource.WithTelemetrySDK(), // Discover and provide information about the OpenTelemetry SDK used.
	resource.WithProcess(),      // Discover and provide process information.
	resource.WithOS(),           // Discover and provide OS information.
	resource.WithContainer(),    // Discover and provide container information.
	resource.WithHost(),         // Discover and provide host information.
	resource.WithAttributes(attribute.String("foo", "bar")), // Add custom resource attributes.
 // resource.WithDetectors(thirdparty.Detector{}), // 직접 만든 외부 Detector 구현을 사용한다.
)
if errors.Is(err, resource.ErrPartialResource) || errors.Is(err, resource.ErrSchemaURLConflict) {
	log.Println(err) // Log non-fatal issues.
} else if err != nil {
	log.Fatalln(err) // The error may be fatal.
}
```
