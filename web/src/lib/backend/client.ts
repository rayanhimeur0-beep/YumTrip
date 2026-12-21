"use client";

import { createClient, type BackendClient } from "@aws-amplifygen3/backend-client-js";
import { getAmplifyBackendConfig } from "./config";
import type { YumTripDatabase } from "./database.types";

let browserClient: BackendClient<YumTripDatabase> | undefined;

export function getBrowserBackend() {
  if (typeof window === "undefined") {
    throw new Error("The browser backend client can only be used in the browser.");
  }
  if (browserClient) {
    return browserClient;
  }

  const config = getAmplifyBackendConfig();
  browserClient = createClient<YumTripDatabase>(config.url, config.publishableKey, {
    auth: { sessionStore: "cookie" },
  });
  return browserClient;
}
