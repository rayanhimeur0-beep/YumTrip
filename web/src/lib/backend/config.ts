export type AmplifyBackendConfig = {
  url: string;
  publishableKey: string;
};

export function getAmplifyBackendConfig(): AmplifyBackendConfig {
  const rawUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!rawUrl || !publishableKey) {
    throw new Error(
      "Amplify backend configuration is missing AMPLIFY_BACKEND_URL or AMPLIFY_BACKEND_PUBLISHABLE_KEY.",
    );
  }

  let endpoint: URL;
  try {
    endpoint = new URL(rawUrl);
  } catch {
    throw new Error("AMPLIFY_BACKEND_URL must be an absolute URL.");
  }

  const isLocalHttp =
    endpoint.protocol === "http:" &&
    (endpoint.hostname === "localhost" || endpoint.hostname === "127.0.0.1");
  if (
    (endpoint.protocol !== "https:" && !isLocalHttp) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.pathname !== "/" ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error("AMPLIFY_BACKEND_URL must be a secure backend origin.");
  }

  return {
    url: endpoint.origin,
    publishableKey,
  };
}
