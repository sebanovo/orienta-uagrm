import axios from "axios";

import { clearToken, http, setToken } from "@/shared/api/http";

import type { LoginResponse, SessionUser } from "./types";

export async function loginRequest(
  email: string,
  password: string,
): Promise<SessionUser> {
  const { data } = await http.post<LoginResponse>("/auth/login/", {
    email,
    password,
  });
  setToken(data.token);
  return data.user;
}

export async function meRequest(): Promise<SessionUser | null> {
  const { data } = await http.get<{ user: SessionUser | null }>("/auth/me/");
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  try {
    await http.post("/auth/logout/");
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      throw error;
    }
  } finally {
    clearToken();
  }
}
