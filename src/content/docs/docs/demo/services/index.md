---
title: Services
---

To visualize request flows, see the [Service Diagram](/docs/demo/architecture/).

| Service                               | Language   | Description                                                                                                                          |
| ------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [accounting](/docs/demo/services/accounting/)             | .NET       | Processes incoming orders and count the sum of all orders (mock/).                                                                   |
| [ad](/docs/demo/services/ad/)                             | Java       | Provides text ads based on given context words.                                                                                      |
| [agent](/docs/demo/services/agent/)                       | Python     | Provides an AI assistant that routes user prompts through a LangGraph agent using built-in or MCP-provided shop tools.               |
| [cart](/docs/demo/services/cart/)                         | .NET       | Stores the items in the user's shopping cart in Valkey and retrieves it.                                                             |
| [chatbot](/docs/demo/services/chatbot/)                   | Python     | Provides a Gradio-based chat UI that forwards user messages to the agent service.                                                    |
| [checkout](/docs/demo/services/checkout/)                 | Go         | Retrieves user cart, prepares order and orchestrates the payment, shipping and the email notification.                               |
| [currency](/docs/demo/services/currency/)                 | C++        | Converts one money amount to another currency. Uses real values fetched from European Central Bank. It's the highest QPS service.    |
| [email](/docs/demo/services/email/)                       | Ruby       | Sends users an order confirmation email (mock/).                                                                                     |
| [flagd-ui](/docs/demo/services/flagd-ui/)                 | Elixir     | Allows toggling and editing of feature flags.                                                                                        |
| [fraud-detection](/docs/demo/services/fraud-detection/)   | Kotlin     | Analyzes incoming orders and detects fraud attempts (mock/).                                                                         |
| [frontend](/docs/demo/services/frontend/)                 | TypeScript | Exposes an HTTP server to serve the website. Does not require sign up / login and generates session IDs for all users automatically. |
| [frontend-proxy](/docs/demo/services/frontend-proxy/)     | Envoy      | Reverse proxy that fronts the web store and the observability UIs on a single port.                                                  |
| [image-provider](/docs/demo/services/image-provider/)     | NGINX      | Statically hosts the product images used by the frontend.                                                                            |
| [Kafka](/docs/demo/services/kafka/)                       | Java       | Message queue connecting the checkout service to the accounting and fraud detection services.                                        |
| [load-generator](/docs/demo/services/load-generator/)     | Python     | Continuously sends requests imitating realistic user shopping flows to the frontend.                                                 |
| [mcp](/docs/demo/services/mcp/)                           | Python     | Exposes the shop tools over the Model Context Protocol for the agent and other MCP-compatible clients.                               |
| [payment](/docs/demo/services/payment/)                   | JavaScript | Charges the given credit card info (mock/) with the given amount and returns a transaction ID.                                       |
| [product-catalog](/docs/demo/services/product-catalog/)   | Go         | Provides the list of products from a JSON file and ability to search products and get individual products.                           |
| [quote](/docs/demo/services/quote/)                       | PHP        | Calculates the shipping costs, based on the number of items to be shipped.                                                           |
| [recommendation](/docs/demo/services/recommendation/)     | Java       | Recommends other products based on what's given in the cart.                                                                         |
| [shipping](/docs/demo/services/shipping/)                 | Rust       | Gives shipping cost estimates based on the shopping cart. Ships items to the given address (mock/).                                  |
| [react-native-app](/docs/demo/services/react-native-app/) | TypeScript | React Native mobile application that provides a UI on top of the shopping services.                                                  |
