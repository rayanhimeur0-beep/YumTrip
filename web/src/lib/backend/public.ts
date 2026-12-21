"use client";

import { z } from "zod";
import { getBrowserBackend } from "./client";
import { requireBackendData } from "./errors";

const routeIdSchema = z.string().uuid();

export async function getAvailableRouteSlots(routeId: unknown) {
  const id = routeIdSchema.parse(routeId);
  const client = getBrowserBackend();
  const { data, error } = await client.rpc("available_route_slots", {
    p_route_id: id,
  });
  return requireBackendData(data, error, "route availability");
}
