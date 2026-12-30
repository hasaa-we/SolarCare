import type { LoginInput, RegisterInput } from "@/server/validators/auth";
import { authClient } from "@/lib/auth-client";


export type AuthResult = { ok: true } | { ok: false; message: string };

// TEMPORARY STUB. Replaced with real Better Auth calls later.
// Keep the function names and the return type exactly as they are.
// export async function loginUser(values: LoginInput): Promise<AuthResult> {
//   await new Promise((resolve) => setTimeout(resolve, 800));
//   console.log("loginUser (stub)", { email: values.email });
//   return { ok: true };
// }

// export async function registerOwner(values: RegisterInput): Promise<AuthResult> {
//   await new Promise((resolve) => setTimeout(resolve, 800));
//   console.log("registerOwner (stub)", { email: values.email, businessName: values.businessName });
//   return { ok: true };
// }

export async function loginUser(values: LoginInput): Promise<AuthResult> {
  const { error } = await authClient.signIn.email({
    email: values.email,
    password: values.password,
  });
  if (error) {
    return { ok: false, message: error.message ?? "Invalid email or password" };
  }
  return { ok: true };
}


export async function registerOwner(values: RegisterInput): Promise<AuthResult> {
  const response = await fetch("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  const json = await response.json().catch(() => null);

  if (!response.ok) {
    return { ok: false, message: json?.error?.message ?? "Registration failed" };
  }

  // The account exists now; sign in right away so the owner lands in the dashboard
  const login = await loginUser({ email: values.email, password: values.password });
  if (!login.ok) {
    return {
      ok: false,
      message: "Your account was created, but we could not sign you in. Please log in.",
    };
  }
  return login;
}