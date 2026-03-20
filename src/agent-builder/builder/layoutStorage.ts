import type { XYPosition } from "@xyflow/react";
import type { BuilderComponentConfig, Component } from "../types/autogen";

export interface StoredNodePosition {
    position: XYPosition;
    isUserPositioned: boolean;
    timestamp: number;
}

interface LayoutStorageRecord {
    [teamId: string]: {
        [componentKey: string]: StoredNodePosition;
    };
}

const LAYOUT_STORAGE_KEY = "agent-builder-team-layout";
const STORAGE_VERSION = 1;
const MAX_STORAGE_AGE = 30 * 24 * 60 * 60 * 1000;

function hashString(input: string) {
    let hash = 0;
    for (let index = 0; index < input.length; index += 1) {
        hash = (hash << 5) - hash + input.charCodeAt(index);
        hash |= 0;
    }
    return hash.toString(36);
}

export function generateComponentKey(component: Component<BuilderComponentConfig>) {
    const configHash = hashString(JSON.stringify(component.config ?? {}));
    const label = component.label || (typeof component.config === "object" && component.config && "name" in component.config ? String((component.config as Record<string, unknown>).name) : component.component_type);
    return `${component.component_type}_${label}_${configHash}`;
}

function getLayoutStorage(): LayoutStorageRecord {
    try {
        const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
        if (!raw) {
            return {};
        }

        const parsed = JSON.parse(raw) as { version?: number; data?: LayoutStorageRecord };
        if (parsed.version !== STORAGE_VERSION) {
            localStorage.removeItem(LAYOUT_STORAGE_KEY);
            return {};
        }

        return parsed.data ?? {};
    } catch {
        localStorage.removeItem(LAYOUT_STORAGE_KEY);
        return {};
    }
}

function saveLayoutStorage(storage: LayoutStorageRecord) {
    localStorage.setItem(
        LAYOUT_STORAGE_KEY,
        JSON.stringify({
            version: STORAGE_VERSION,
            data: storage,
        })
    );
}

function cleanupOldEntries(storage: LayoutStorageRecord): LayoutStorageRecord {
    const now = Date.now();
    return Object.fromEntries(
        Object.entries(storage)
            .map(([teamId, entries]) => {
                const filtered = Object.fromEntries(Object.entries(entries).filter(([, entry]) => now - entry.timestamp < MAX_STORAGE_AGE));
                return [teamId, filtered];
            })
            .filter(([, entries]) => Object.keys(entries).length > 0)
    );
}

export function saveNodePosition(teamId: string, component: Component<BuilderComponentConfig>, position: XYPosition, isUserPositioned = true) {
    const componentKey = generateComponentKey(component);
    const storage = cleanupOldEntries(getLayoutStorage());

    if (!storage[teamId]) {
        storage[teamId] = {};
    }

    storage[teamId][componentKey] = {
        position,
        isUserPositioned,
        timestamp: Date.now(),
    };

    saveLayoutStorage(storage);
}

export function getStoredPosition(teamId: string, component: Component<BuilderComponentConfig>) {
    return getLayoutStorage()[teamId]?.[generateComponentKey(component)] ?? null;
}

export function isComponentUserPositioned(teamId: string, component: Component<BuilderComponentConfig>) {
    return getStoredPosition(teamId, component)?.isUserPositioned ?? false;
}

export function clearTeamLayoutStorage(teamId: string) {
    const storage = getLayoutStorage();
    delete storage[teamId];
    saveLayoutStorage(storage);
}

export function clearUserPositionedFlags(teamId: string) {
    const storage = getLayoutStorage();
    const teamStorage = storage[teamId];
    if (!teamStorage) {
        return;
    }

    Object.values(teamStorage).forEach((entry) => {
        entry.isUserPositioned = false;
    });

    saveLayoutStorage(storage);
}
