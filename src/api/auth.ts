import { apiClient } from "./client";
import type { User, AuthTokens } from "../types";

export interface LoginResponse extends AuthTokens {
  user: User;
}

export const login = async (username: string, password: string): Promise<LoginResponse> => {
  const { data } = await apiClient.post<LoginResponse>("/auth/login", { username, password });
  return data;
};

export const register = async (
  email: string,
  username: string,
  password: string
): Promise<LoginResponse> => {
  const { data } = await apiClient.post<LoginResponse>("/registration", { email, username, password });
  return data;
};

export const submitOnboarding = async (
  username: string,
  project_id: string
): Promise<User> => {
  const { data } = await apiClient.post<User>("/auth/submit-onboarding", { username, project_id });
  return data;
};

export const pollMe = async (username: string): Promise<User> => {
  const { data } = await apiClient.get<User>(`/auth/me?username=${encodeURIComponent(username)}`);
  return data;
};
