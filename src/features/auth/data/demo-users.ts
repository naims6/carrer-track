export type AccountRole = "user" | "admin";
export type AccountStatus = "active" | "suspended";

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  accountRole: AccountRole;
  status: AccountStatus;
  createdAt: string;
  avatarUrl?: string;
}

export type PublicUser = Omit<DemoUser, "password">;

export const DEMO_USERS: DemoUser[] = [
  {
    id: "demo-1",
    name: "Alex Mercer",
    email: "demo@interviewqna.dev",
    password: "demo1234",
    role: "Fullstack Candidate",
    accountRole: "user",
    status: "active",
    createdAt: "2026-11-10T09:00:00.000Z",
  },
  {
    id: "demo-2",
    name: "Samira Khan",
    email: "samira@interviewqna.dev",
    password: "samira1234",
    role: "AI Engineer",
    accountRole: "user",
    status: "active",
    createdAt: "2026-12-02T14:30:00.000Z",
  },
  {
    id: "demo-admin",
    name: "Naimul Admin",
    email: "admin@interviewqna.dev",
    password: "admin1234",
    role: "Platform Admin",
    accountRole: "admin",
    status: "active",
    createdAt: "2026-10-01T08:00:00.000Z",
  },
];
