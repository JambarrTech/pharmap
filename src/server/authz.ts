export type Role = "super_admin" | "moderateur" | "pharmacien";

export type AuthUser = {
  id: string;
  role: Role;
  placeId: number | null;
  active: boolean;
};

export type AdminAction =
  | "place:read"
  | "place:write"
  | "place:update_own"
  | "duty:read"
  | "duty:write"
  | "duty:request_swap"
  | "change_request:create"
  | "change_request:review"
  | "announcement:read"
  | "announcement:write"
  | "emergency:read"
  | "emergency:write"
  | "awa:read"
  | "awa:write"
  | "analytics:read"
  | "audit:read"
  | "user:manage"
  | "settings:read"
  | "settings:write";

export type ResourceType =
  | "place"
  | "duty"
  | "change_request"
  | "announcement"
  | "emergency"
  | "user"
  | "audit"
  | "settings"
  | "awa"
  | "analytics"
  | "global";

export type Resource = {
  type: ResourceType;
  placeId?: number | null;
  ownerId?: string | null;
};

const MODERATOR_ALLOWED: AdminAction[] = [
  "place:read",
  "place:write",
  "duty:read",
  "duty:write",
  "change_request:review",
  "announcement:read",
  "announcement:write",
  "emergency:read",
  "emergency:write",
  "awa:read",
  "awa:write",
  "analytics:read",
  "audit:read",
  "settings:read",
];

const PHARMACIST_OWN: AdminAction[] = [
  "place:read",
  "place:update_own",
  "duty:read",
  "duty:request_swap",
  "change_request:create",
];

/**
 * Couche d'autorisation unique, appelée par chaque Server Action / Route Handler.
 * Un pharmacien n'est autorisé que sur la ressource rattachée à son place_id.
 */
export function can(user: AuthUser, action: AdminAction, resource: Resource): boolean {
  if (!user.active) return false;
  if (user.role === "super_admin") return true;
  if (user.role === "moderateur") return MODERATOR_ALLOWED.includes(action);
  if (user.role === "pharmacien") {
    if (!PHARMACIST_OWN.includes(action)) return false;
    if (user.placeId == null) return false;
    return resource.placeId === user.placeId;
  }
  return false;
}

/** Filtre obligatoire pour toute requête d'un pharmacien. */
export function scopePlaceId(user: AuthUser): number | null {
  return user.role === "pharmacien" ? user.placeId : null;
}

export function assertCan(user: AuthUser, action: AdminAction, resource: Resource): void {
  if (!can(user, action, resource)) throw new Error("forbidden");
}
