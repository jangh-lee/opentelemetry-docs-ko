---
title: OpenTelemetry Demo Docs
sidebar:
  label: Demo
---

Welcome to the [OpenTelemetry Demo](/ecosystem/demo/) documentation, which
covers how to install and run the demo, and some scenarios you can use to view
OpenTelemetry in action.

## Running the Demo

Want to deploy the demo and see it in action? Start here.

- [Docker](/docs/demo/docker-deployment/)
- [Kubernetes](/docs/demo/kubernetes-deployment/)

## Language Feature Reference

Want to understand how a particular language's instrumentation works? Start
here.

| Language   | Automatic Instrumentation                                                                            | Instrumentation Libraries                                                      | Manual Instrumentation                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| .NET       | [Accounting Service](/docs/demo/services/accounting/)                                                           | [Cart Service](/docs/demo/services/cart/)                                                 | [Cart Service](/docs/demo/services/cart/)                                                               |
| C++        |                                                                                                      |                                                                                | [Currency Service](/docs/demo/services/currency/)                                                       |
| Elixir     |                                                                                                      | [Flagd-UI Service](/docs/demo/services/flagd-ui/)                                         |                                                                                              |
| Go         | [Checkout Service](/docs/demo/services/checkout/)                                                               | [Product Catalog Service](/docs/demo/services/product-catalog/)                           | [Checkout Service](/docs/demo/services/checkout/), [Product Catalog Service](/docs/demo/services/product-catalog/) |
| Java       | [Ad Service](/docs/demo/services/ad/), [Recommendation Service](/docs/demo/services/recommendation/)                       |                                                                                | [Ad Service](/docs/demo/services/ad/), [Recommendation Service](/docs/demo/services/recommendation/)               |
| JavaScript | [Payment Service](/docs/demo/services/payment/)                                                                 |                                                                                | [Payment Service](/docs/demo/services/payment/)                                                         |
| TypeScript |                                                                                                      | [Frontend](/docs/demo/services/frontend/), [React Native App](/docs/demo/services/react-native-app/) | [Frontend](/docs/demo/services/frontend/)                                                               |
| Kotlin     |                                                                                                      | [Fraud Detection Service](/docs/demo/services/fraud-detection/)                           |                                                                                              |
| PHP        |                                                                                                      | [Quote Service](/docs/demo/services/quote/)                                               | [Quote Service](/docs/demo/services/quote/)                                                             |
| Python     | [Agent Service](/docs/demo/services/agent/), [Chatbot Service](/docs/demo/services/chatbot/), [MCP Service](/docs/demo/services/mcp/) |                                                                                |                                                                                              |
| Ruby       |                                                                                                      | [Email Service](/docs/demo/services/email/)                                               | [Email Service](/docs/demo/services/email/)                                                             |
| Rust       |                                                                                                      | [Shipping Service](/docs/demo/services/shipping/)                                         | [Shipping Service](/docs/demo/services/shipping/)                                                       |

## Service Documentation

Specific information about how OpenTelemetry is deployed in each service can be
found here:

- [Accounting Service](/docs/demo/services/accounting/)
- [Ad Service](/docs/demo/services/ad/)
- [Agent Service](/docs/demo/services/agent/)
- [Cart Service](/docs/demo/services/cart/)
- [Chatbot Service](/docs/demo/services/chatbot/)
- [Checkout Service](/docs/demo/services/checkout/)
- [Email Service](/docs/demo/services/email/)
- [Frontend](/docs/demo/services/frontend/)
- [Load Generator](/docs/demo/services/load-generator/)
- [MCP Service](/docs/demo/services/mcp/)
- [Payment Service](/docs/demo/services/payment/)
- [Product Catalog Service](/docs/demo/services/product-catalog/)
- [Quote Service](/docs/demo/services/quote/)
- [Recommendation Service](/docs/demo/services/recommendation/)
- [Shipping Service](/docs/demo/services/shipping/)
- [Image Provider Service](/docs/demo/services/image-provider/)
- [React Native App](/docs/demo/services/react-native-app/)

## Feature Flag Scenarios

How can you solve problems with OpenTelemetry? These
[feature flag enabled scenarios](/docs/demo/feature-flags/) walk you through some
pre-configured problems and show you how to interpret OpenTelemetry data to
solve them.

## Reference

Project reference documentation, like requirements and feature matrices.

- [Architecture](/docs/demo/architecture/)
- [Development](/docs/demo/development/)
- [Feature Flags Reference](/docs/demo/feature-flags/)
- [Metric Feature Matrix](/docs/demo/telemetry-features/metric-coverage/)
- [Requirements](/docs/demo/requirements/)
- [Screenshots](/docs/demo/screenshots/)
- [Services](/docs/demo/services/)
- [Span Attributes Reference](/docs/demo/telemetry-features/manual-span-attributes/)
- [Tests](/docs/demo/tests/)
- [Trace Feature Matrix](/docs/demo/telemetry-features/trace-coverage/)
