# Creator release

The free site and editor need no payment credentials. Run node tests/creator.cjs for mocked server verification. Never put keys in the static directory.

Before accepting subscriptions, verify the business and checkout domain in Paddle, add support and approved terms and refund links, and set the default payment link. Confirm that the installed Edge build supports activation and that the app and dashboard use the same approved host. Test both periods, delayed completion, cancellations and refunds on a separate sandbox build with sandbox credentials, sandbox prices and API URL. This deployment deliberately rejects sandbox credentials.

Set PADDLE_API_KEY (sensitive live key with transaction, subscription and adjustment read access) and PADDLE_CLIENT_TOKEN (public live client token) in Vercel Production. Set CREATOR_ENABLED to true only after testing and approval. Redeploy after environment changes. Turning the flag off leaves existing verification available. Keep credentials valid while any subscriptions remain.

Subscription status is checked on demand, cached in worker memory for up to five minutes, and capped at the billing period end. Keep Paddle cancellation emails. Browser profile removal loses the activation link. Provide support for reconnection before launch. Review storefront copy when pricing changes, including fallback USD amounts and annual savings. This handler does not process webhooks.
