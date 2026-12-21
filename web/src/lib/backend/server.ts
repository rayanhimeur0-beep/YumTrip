import "server-only";

import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { cookies } from "next/headers";
import { getAmplifyBackendConfig } from "./config";
import type { YumTripDatabase } from "./database.types";
import {
  AuthenticationRequiredError,
  AuthorizationRequiredError,
  BackendRequestError,
  requireBackendData,
} from "./errors";

const fetchWithoutCache: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });

async function getRequestSession() {
  const config = getAmplifyBackendConfig();
  const auth = createServerAuth({
    baseUrl: `${config.url}/auth`,
    publishableKey: config.publishableKey,
    cookies: await cookies(),
  });
  const result = await auth.getSession();

  if (result.error) {
    throw new BackendRequestError(result.error.message, result.error.code);
  }
  if (!result.data.session) {
    throw new AuthenticationRequiredError();
  }

  return { config, session: result.data.session };
}

export async function getAuthenticatedBackend() {
  const { config, session } = await getRequestSession();
  const client = createClient<YumTripDatabase>(config.url, config.publishableKey, {
    webTokenProvider: () => session.access_token,
    global: { fetch: fetchWithoutCache },
  });

  return { client, user: session.user };
}

export async function getAdminBackend() {
  const { client, user } = await getAuthenticatedBackend();
  const { data, error } = await client.rpc("is_current_user_admin");
  const isAdmin = requireBackendData(data, error, "administrator verification");

  if (!isAdmin) {
    throw new AuthorizationRequiredError();
  }

  return { client, user };
}
