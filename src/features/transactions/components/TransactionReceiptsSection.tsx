import { useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Paperclip, Trash2, Upload, X } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import type { BackendAttachment } from "../../../services/attachments/attachments.types";
import { colors, radius, spacing, typography } from "../../../theme";

const EMPTY_ATTACHMENTS: BackendAttachment[] = [];

export function TransactionReceiptsSection({
  transactionId,
  isAuthenticated,
}: {
  transactionId: string;
  isAuthenticated: boolean;
}) {
  const attachments = useAttachmentStore(
    (s) => s.byTransaction[transactionId] ?? EMPTY_ATTACHMENTS,
  );
  const isLoading = useAttachmentStore((s) => s.isLoading);
  const error = useAttachmentStore((s) => s.error);
  const isUploading = useAttachmentStore((s) => s.isUploading);
  const isDeleting = useAttachmentStore((s) => s.isDeleting);
  const uploadAttachment = useAttachmentStore((s) => s.uploadAttachment);
  const deleteAttachment = useAttachmentStore((s) => s.deleteAttachment);
  const fetchAttachmentById = useAttachmentStore((s) => s.fetchAttachmentById);
  const { showConfirm, showMessage, toast } = useFeedback();

  const [previewItem, setPreviewItem] = useState<BackendAttachment | null>(
    null,
  );
  const [imageError, setImageError] = useState(false);

  if (!isAuthenticated) return null;

  const handlePickAndUpload = async () => {
    if (isUploading) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["image/jpeg", "image/png", "image/webp"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      await uploadAttachment(transactionId, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
        webFile: asset.file,
      });
      toast.success("Receipt uploaded");
    } catch (err) {
      showMessage({
        title: "Upload failed",
        message:
          err instanceof Error ? err.message : "Could not upload receipt.",
        variant: "error",
      });
    }
  };

  const handleOpenPreview = async (item: BackendAttachment) => {
    setImageError(false);
    setPreviewItem(item);
    try {
      const fresh = await fetchAttachmentById(item._id);
      setPreviewItem(fresh);
    } catch {
      // Keep cached item if refresh fails
    }
  };

  const handleDelete = (item: BackendAttachment) => {
    if (isDeleting) return;
    showConfirm({
      title: "Delete receipt?",
      message:
        "This removes the receipt image from Finora and cloud storage. Your transaction will remain.",
      confirmText: "Delete",
      destructive: true,
      variant: "error",
      onConfirm: () => {
        void deleteAttachment(item._id, transactionId)
          .then(() => {
            if (previewItem?._id === item._id) setPreviewItem(null);
            toast.success("Receipt deleted");
          })
          .catch((err) => {
            toast.error(
              err instanceof Error ? err.message : "Could not delete receipt.",
            );
          });
      },
    });
  };

  return (
    <View style={s.section}>
      <View style={s.headerRow}>
        <View style={s.titleRow}>
          <Paperclip size={16} color={colors.primary} />
          <Text style={s.heading}>Receipts ({attachments.length})</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handlePickAndUpload()}
          disabled={isUploading}
          style={s.uploadBtn}
        >
          <Upload size={14} color={colors.primary} />
          <Text style={s.uploadText}>
            {isUploading ? "Uploading..." : "Add receipt"}
          </Text>
        </Pressable>
      </View>

      {attachments.length === 0 ? (
        <Card style={s.emptyCard}>
          <Text style={s.muted}>
            {isLoading
              ? "Loading receipts..."
              : error
                ? error
                : "No receipts attached yet. Add a JPEG, PNG, or WebP receipt (max 5 MB)."}
          </Text>
        </Card>
      ) : (
        <View style={s.list}>
          {attachments.map((item) => (
            <Card key={item._id} style={s.itemCard}>
              <Pressable
                style={s.itemRow}
                onPress={() => void handleOpenPreview(item)}
              >
                <Image
                  source={{ uri: item.storageUri }}
                  style={s.thumb}
                  resizeMode="cover"
                />
                <View style={s.meta}>
                  <Text style={s.itemTitle}>Receipt image</Text>
                  <Text style={s.muted}>
                    {item.mimeType} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete receipt"
                onPress={() => handleDelete(item)}
                hitSlop={8}
              >
                <Trash2 size={16} color={colors.expense} />
              </Pressable>
            </Card>
          ))}
        </View>
      )}

      <Modal
        visible={!!previewItem}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewItem(null)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.heading}>Receipt preview</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPreviewItem(null)}
              >
                <X size={20} color={colors.text} />
              </Pressable>
            </View>
            {previewItem && !imageError ? (
              <Image
                source={{ uri: previewItem.storageUri }}
                style={s.fullImage}
                resizeMode="contain"
                onError={() => setImageError(true)}
              />
            ) : (
              <Text style={s.muted}>Could not load receipt image.</Text>
            )}
            {previewItem ? (
              <Action
                title={isDeleting ? "Deleting..." : "Delete receipt"}
                destructive
                disabled={isDeleting}
                onPress={() => handleDelete(previewItem)}
              />
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  section: { gap: spacing.sm, marginTop: spacing.md },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  heading: { ...typography.bodyMedium, color: colors.text },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  uploadText: { ...typography.caption, color: colors.primary },
  emptyCard: { padding: spacing.md },
  muted: { ...typography.caption, color: colors.textMuted },
  list: { gap: spacing.sm },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.sm,
    gap: spacing.sm,
  },
  itemRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  meta: { flex: 1, minWidth: 0 },
  itemTitle: { ...typography.bodyMedium, color: colors.text },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fullImage: {
    width: "100%",
    height: 320,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
});
