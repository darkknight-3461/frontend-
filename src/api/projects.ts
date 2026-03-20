import { apiClient } from "./client";
import type { Project } from "../types";

export const getAllProjects = async (): Promise<Project[]> => {
  const { data } = await apiClient.get<Project[]>("/projects/all");
  return data;
};
