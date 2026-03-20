import { apiClient } from "../../api/client";
import type { Team } from "../types/autogen";

type ApiEnvelope<T> = {
    status: boolean;
    message?: string;
    data: T;
};

async function readEnvelope<T>(promise: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
    const { data } = await promise;
    if (!data.status) {
        throw new Error(data.message || "AutoGen Team Builder request failed");
    }
    return data.data;
}

export const teamBuilderApi = {
    listTeams(userId: string) {
        return readEnvelope(apiClient.get<ApiEnvelope<Team[]>>(`/teams/?user_id=${userId}`));
    },
    getTeam(teamId: number, userId: string) {
        return readEnvelope(apiClient.get<ApiEnvelope<Team>>(`/teams/${teamId}?user_id=${userId}`));
    },
    saveTeam(team: Partial<Team>, userId: string) {
        return readEnvelope(
            apiClient.post<ApiEnvelope<Team>>("/teams/", {
                ...team,
                user_id: userId,
            })
        );
    },
    deleteTeam(teamId: number, userId: string) {
        return readEnvelope(apiClient.delete<ApiEnvelope<null>>(`/teams/${teamId}?user_id=${userId}`));
    },
};
