import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import type { SyncExportResponse } from "./sync.types";

export function validateBackupExport(payload: unknown): SyncExportResponse {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid backup response from server.");
  }
  const typed = payload as Partial<SyncExportResponse>;
  if (
    typeof typed.version !== "number" ||
    !typed.snapshot ||
    typeof typed.snapshot !== "object"
  ) {
    throw new Error("Backup payload is missing required snapshot data.");
  }
  return typed as SyncExportResponse;
}

export async function saveAndShareBackupJson(
  backup: SyncExportResponse,
): Promise<{ filename: string }> {
  const validated = validateBackupExport(backup);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `Finora_Backup_${dateStamp}_${Date.now()}.json`;
  const content = JSON.stringify(validated, null, 2);

  if (Platform.OS === "web") {
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    return { filename };
  }

  const file = new FileSystem.File(FileSystem.Paths.cache, filename);
  try {
    file.create({ overwrite: true });
    await file.write(content);

    if (!(await Sharing.isAvailableAsync())) {
      throw new Error("File sharing is not available on this device.");
    }

    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      UTI: "public.json",
      dialogTitle: "Export Finora backup",
    });

    return { filename };
  } finally {
    try {
      if (file.exists) {
        file.delete();
      }
    } catch {
      // Best-effort temp file cleanup
    }
  }
}
