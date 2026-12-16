import { useCallback, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { router, useFocusEffect } from "expo-router";
import { Paperclip, Trash2, Upload, X } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { Action, Card, EmptyState, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import { useTransactionStore } from "../../../store/transaction/transaction.store";
import { getAuthSession } from "../../auth/services/authSession.service";
import type { BackendAttachment } from "../../../services/attachments/attachments.types";
import { colors, radius, spacing, typography } from "../../../theme";

export function AttachmentsScreen() {
  const items = useAttachmentStore((s) => s.items);
  const pagination = useAttachmentStore((s) => s.pagination);
  const isLoading = useAttachmentStore((s) => s.isLoading);
  const isUploading = useAttachmentStore((s) => s.isUploading);
  const isDeleting = useAttachmentStore((s) => s.isDeleting);
  const error = useAttachmentStore((s) => s.error);
  const fetchAttachments = useAttachmentStore((s) => s.fetchAttachments);
  const fetchAttachmentById = useAttachmentStore((s) => s.fetchAttachmentById);
  const uploadAttachment = useAttachmentStore((s) => s.uploadAttachment);
  const deleteAttachment = useAttachmentStore((s) => s.deleteAttachment);

  const transactions = useTransactionStore((s) => s.transactions);
  const fetchTransactions = useTransactionStore((s) => s.fetchTransactions);

  const { showConfirm, showMessage, toast } = useFeedback();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [previewItem, setPreviewItem] = useState<BackendAttachment | null>(
    null,
  );
  const [imageError, setImageError] = useState(false);

  const loadData = useCallback(
    async (page = 1) => {
      const session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
      }));
      const authed = session.status === "authenticated";
      setIsAuthenticated(authed);
      if (!authed) return;

      await Promise.all([
        fetchAttachments({ page, limit: 20 }),
        transactions.length === 0
          ? fetchTransactions({ reset: true }).catch(() => undefined)
          : Promise.resolve(),
      ]);
    },
    [fetchAttachments, fetchTransactions, transactions.length],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(1);
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData(1);
    } finally {
      setRefreshing(false);
    }
  };

  const handleUploadReceipt = async () => {
    if (isUploading) return;
    const targetTx = transactions[0];
    if (!targetTx) {
      showMessage({
        title: "No transactions found",
        message:
          "Add a transaction first so Finora can link your receipt image to it.",
        variant: "info",
      });
      return;
    }

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["image/jpeg", "image/png", "image/webp"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      await uploadAttachment(targetTx.id, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
        webFile: asset.file,
      });
      toast.success(`Receipt linked to "${targetTx.name}"`);
    } catch (err) {
      showMessage({
        title: "Upload failed",
        message:
          err instanceof Error ? err.message : "Could not upload receipt.",
        variant: "error",
      });
    }
  };

  const openPreview = async (item: BackendAttachment) => {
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
        void deleteAttachment(item._id, item.transactionId)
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
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <Title
        title="Receipts & attachments"
        subtitle="Uploaded transaction receipts"
        back
        fallback="/screens/profile"
      />

      {!isAuthenticated ? (
        <Card style={s.card}>
          <EmptyState
            title="Sign in required"
            detail="Sign in to view and manage your cloud-stored transaction receipts."
          />
        </Card>
      ) : (
        <>
          <Action
            title={isUploading ? "Uploading receipt..." : "Upload receipt"}
            icon={<Upload size={16} color={colors.background} />}
            disabled={isUploading}
            loading={isUploading}
            onPress={() => void handleUploadReceipt()}
          />

          {error && items.length === 0 ? (
            <Card style={s.card}>
              <EmptyState title="Unable to load attachments" detail={error} />
              <Action title="Retry" onPress={() => void loadData(1)} />
            </Card>
          ) : isLoading && items.length === 0 ? (
            <Card style={s.card}>
              <EmptyState
                title="Loading receipts..."
                detail="Fetching your uploaded transaction attachments."
              />
            </Card>
          ) : items.length === 0 ? (
            <Card style={s.card}>
              <EmptyState
                title="No receipts yet"
                detail="Attach JPEG, PNG, or WebP receipts from here or any Transaction Details screen."
              />
            </Card>
          ) : (
            <View style={s.list}>
              {items.map((item) => {
                const linkedTx = transactions.find(
                  (t) => t.id === item.transactionId,
                );
                return (
                  <Card key={item._id} style={s.itemCard}>
                    <Pressable
                      style={s.itemRow}
                      onPress={() => void openPreview(item)}
                    >
                      <Image
                        source={{ uri: item.storageUri }}
                        style={s.thumb}
                        resizeMode="cover"
                      />
                      <View style={s.meta}>
                        <Text numberOfLines={1} style={s.itemTitle}>
                          {linkedTx ? linkedTx.name : "Transaction receipt"}
                        </Text>
                        <Text style={s.muted}>
                          {item.mimeType} ·{" "}
                          {new Date(item.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete attachment"
                      onPress={() => handleDelete(item)}
                      hitSlop={8}
                    >
                      <Trash2 size={16} color={colors.expense} />
                    </Pressable>
                  </Card>
                );
              })}

              {pagination?.hasNextPage ? (
                <Action
                  title="Load more receipts"
                  secondary
                  onPress={() => void loadData((pagination.page || 1) + 1)}
                />
              ) : null}
            </View>
          )}
        </>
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
              <View style={s.titleRow}>
                <Paperclip size={16} color={colors.primary} />
                <Text style={s.heading}>Receipt preview</Text>
              </View>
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
              <View style={s.modalActions}>
                <Action
                  title="Open transaction"
                  secondary
                  onPress={() => {
                    const txId = previewItem.transactionId;
                    setPreviewItem(null);
                    router.push(`/screens/transaction/${txId}` as never);
                  }}
                />
                <Action
                  title={isDeleting ? "Deleting..." : "Delete receipt"}
                  destructive
                  disabled={isDeleting}
                  onPress={() => handleDelete(previewItem)}
                />
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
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
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  meta: { flex: 1, minWidth: 0 },
  itemTitle: { ...typography.bodyMedium, color: colors.text },
  muted: { ...typography.caption, color: colors.textMuted },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  heading: { ...typography.bodyMedium, color: colors.text },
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
  modalActions: { gap: spacing.sm },
});
