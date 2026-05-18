"use server";

import { redirect } from "next/navigation";
import { API_BASE_URL } from "../lib/api";
import { createSession, deleteSession, getSession } from "../lib/session";

export type AuthState = {
  error?: string;
} | null;

export async function registerAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();
  const password = formData.get("password") as string;
  const role = formData.get("role") as string;

  if (!name || !email || !password || !role) {
    return { error: "All fields are required." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  let user: { id: number; name: string; email: string; role: string };
  try {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    if (res.status === 409) return { error: "Email already registered." };
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { error: body.detail ?? "Registration failed." };
    }
    user = await res.json();
  } catch {
    return { error: "Could not reach the server. Is the backend running?" };
  }

  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as "doctor" | "researcher" | "both",
  });

  redirect(user.role === "doctor" ? "/home" : "/research");
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get("email") as string)?.trim();
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  let user: { id: number; name: string; email: string; role: string };
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401) return { error: "Invalid email or password." };
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      return { error: body.detail ?? "Login failed." };
    }
    user = await res.json();
  } catch {
    return { error: "Could not reach the server. Is the backend running?" };
  }

  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as "doctor" | "researcher" | "both",
  });

  redirect(user.role === "doctor" ? "/home" : user.role === "both" ? "/" : "/research");
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}

export async function getSessionAction() {
  return await getSession();
}
