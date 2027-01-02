import {
  DEMO_USERS,
  type AccountRole,
  type AccountStatus,
  type DemoUser,
  type PublicUser,
} from "@/features/auth/data/demo-users";

export const SESSION_STORAGE_KEY = "interview_qna_session";
export const USERS_STORAGE_KEY = "interview_qna_registered_users";
const DEMO_OVERRIDES_KEY = "interview_qna_demo_user_overrides";

type DemoUserOverride = Partial<
  Pick<DemoUser, "name" | "role" | "accountRole" | "status">
> & { deleted?: boolean };

export function toPublicUser(user: DemoUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accountRole: user.accountRole,
    status: user.status,
    createdAt: user.createdAt,
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
  };
}

function readJsonRecord<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readRegisteredUsers(): DemoUser[] {
  const parsed = readJsonRecord<unknown>(USERS_STORAGE_KEY, []);
  if (!Array.isArray(parsed)) return [];
  return (parsed as Partial<DemoUser>[]).map((u) => ({
    id: u.id ?? `user-${Date.now()}`,
    name: u.name ?? "User",
    email: u.email ?? "",
    password: u.password ?? "",
    role: u.role ?? "Candidate",
    accountRole: u.accountRole ?? "user",
    status: u.status ?? "active",
    createdAt: u.createdAt ?? new Date().toISOString(),
    ...(u.avatarUrl ? { avatarUrl: u.avatarUrl } : {}),
  }));
}

function readDemoOverrides(): Record<string, DemoUserOverride> {
  const parsed = readJsonRecord<unknown>(DEMO_OVERRIDES_KEY, {});
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  return parsed as Record<string, DemoUserOverride>;
}

export function getAllUsers(): DemoUser[] {
  const overrides = readDemoOverrides();
  const demos = DEMO_USERS.filter((u) => !overrides[u.id]?.deleted).map(
    (u) => ({
      ...u,
      ...overrides[u.id],
    })
  );
  return [...demos, ...readRegisteredUsers()];
}

export function getAllPublicUsers(): PublicUser[] {
  return getAllUsers().map(toPublicUser);
}

export function appendRegisteredUser(user: DemoUser): void {
  if (typeof window === "undefined") return;
  const registered = readRegisteredUsers();
  window.localStorage.setItem(
    USERS_STORAGE_KEY,
    JSON.stringify([...registered, user])
  );
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  accountRole: AccountRole;
}

export function createManagedUser(
  input: CreateUserInput
): { ok: true; user: PublicUser } | { ok: false; error: string } {
  const trimmedName = input.name.trim();
  const normalizedEmail = input.email.trim().toLowerCase();

  if (!trimmedName) {
    return { ok: false, error: "Name is required." };
  }
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const exists = getAllUsers().some(
    (u) => u.email.toLowerCase() === normalizedEmail
  );
  if (exists) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const newUser: DemoUser = {
    id: `user-${Date.now()}`,
    name: trimmedName,
    email: normalizedEmail,
    password: input.password,
    role: input.accountRole === "admin" ? "Platform Admin" : "Candidate",
    accountRole: input.accountRole,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  appendRegisteredUser(newUser);
  return { ok: true, user: toPublicUser(newUser) };
}

export function updateManagedUser(
  userId: string,
  patch: Partial<Pick<DemoUser, "name" | "role" | "accountRole" | "status">>
): PublicUser | null {
  if (typeof window === "undefined") return null;

  const isDemo = DEMO_USERS.some((u) => u.id === userId);
  if (isDemo) {
    const overrides = readDemoOverrides();
    overrides[userId] = { ...overrides[userId], ...patch };
    window.localStorage.setItem(DEMO_OVERRIDES_KEY, JSON.stringify(overrides));
    const updated = getAllUsers().find((u) => u.id === userId);
    return updated ? toPublicUser(updated) : null;
  }

  const registered = readRegisteredUsers();
  let updatedUser: DemoUser | null = null;
  const next = registered.map((u) => {
    if (u.id !== userId) return u;
    updatedUser = { ...u, ...patch };
    return updatedUser;
  });
  window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(next));
  return updatedUser ? toPublicUser(updatedUser) : null;
}

export function deleteManagedUser(userId: string): void {
  if (typeof window === "undefined") return;

  const isDemo = DEMO_USERS.some((u) => u.id === userId);
  if (isDemo) {
    const overrides = readDemoOverrides();
    overrides[userId] = { ...overrides[userId], deleted: true };
    window.localStorage.setItem(DEMO_OVERRIDES_KEY, JSON.stringify(overrides));
    return;
  }

  const registered = readRegisteredUsers().filter((u) => u.id !== userId);
  window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(registered));
}

export function updateUserStatus(
  userId: string,
  status: AccountStatus
): PublicUser | null {
  return updateManagedUser(userId, { status });
}
