# Bundled plugins

`beltasker` is the distributable source of `dsh-plugin-beltasker 1.6.15`, copied from the standalone BelTasker repository at commit `c3f6d78229811d58a1d1f0a5a28a24662296de34`. Only the package's published-file allowlist, package metadata and README are included. No runtime data, credentials, Git metadata or AI Factory originals are copied. The Docker image includes this snapshot without needing a sibling checkout or a runtime download. To update it, refresh these distributable files from the standalone repository and rebuild.

Startup adds BelTasker only when the profile has no BelTasker bundle, including its legacy package names. Existing installed versions are preserved to avoid downgrades and duplicate Cordis entries. Its own README documents optional AI Factory support and licensing.

## Subscription extensions

`subscriptions-upstream` preserves the deployed MIT-licensed `dsh-plugin-subscriptions 0.9.17-local.1`, including the existing Codex reasoning-replay fix. Version `0.9.17-local.3` adds compact Kimi/Z.ai key panels and Qwen browser OAuth to the same Subscriptions component; the Codex server/OAuth behavior remains unchanged. Embedded Google Antigravity OAuth client credentials have been removed from both modular files and the server bundle; that disabled integration now requires an explicitly configured client. No account credentials are supplied by this repository. Upstream license and provenance remain in that directory.

`subscription-keys` is a companion backend. It uses Harness's credential service and native pi-ai adapter for fixed Coding Plan endpoints. It never writes keys into plugin manifests or browser responses and does not fall back to pay-as-you-go endpoints. Kimi and GLM still enforce their supported-client and plan policies; this bridge does not disguise Harness as another client.

The UI is rebuilt from the modular JS entry point during the Docker build using pinned `esbuild 0.25.12`. To rebuild locally with an existing esbuild executable:

```bash
node docker/build-subscriptions-client.mjs /path/to/esbuild
```

The running profile can own an installed copy of `dsh-plugin-subscriptions` that shadows the image package. Deploy the locally packed `0.9.17-local.3` through the Harness plugin manager, preserving the existing profile and credentials. Do not delete the profile or replace its OAuth store.

Coding keys are entered only through the authenticated local panel. Kimi and Z.ai connect with a key only and use built-in model lists; these are not account-verified catalogs. Qwen uses Plus/Pro browser device OAuth, verifies membership and fetches its authenticated model catalog. Its public `qwen-code-cli` OAuth client registration follows the user's existing proxy integration; third-party availability remains subject to Qwen policy. HTTP uses the actual Harness User-Agent. Access/refresh tokens are atomically saved as one credential record and refreshed on demand. No browser cookies are extracted. Ordinary metered API keys must not be used in the Kimi/Z.ai fields. Successful saving does not validate plan coverage or inference access.
