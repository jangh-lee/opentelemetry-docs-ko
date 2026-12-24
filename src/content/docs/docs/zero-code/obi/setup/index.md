---
title: Set up OBI
description: Learn how to set up and run OBI.
sidebar:
  label: Setup
---

There are different options to set up and run OBI:

- [Set up OBI on Kubernetes with Helm](/docs/zero-code/obi/setup/kubernetes-helm/)
- [Set up OBI on Kubernetes](/docs/zero-code/obi/setup/kubernetes/)
- [Set up OBI on Docker](/docs/zero-code/obi/setup/docker/)
- [Set up OBI as a standalone process](/docs/zero-code/obi/setup/standalone/)

For information on configuration options and data export modes, see the
[Configure OBI](/docs/zero-code/obi/configure/) documentation.

:::note
If you will be using OBI to generate traces, please make sure you've read our
documentation section on configuring the
[Routes Decorator](/docs/zero-code/obi/configure/routes-decorator/). Since OBI is
auto-instrumenting your application without any modifications to your code,
the service names and URLs that are automatically assigned might not be what
you expect.
:::
