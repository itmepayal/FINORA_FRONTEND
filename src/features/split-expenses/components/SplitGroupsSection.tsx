import { useEffect, useState } from "react";
import { View } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import {
  Action,
  Card,
  Chip,
  EmptyState,
  FormInput,
} from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useSplitsStore } from "../../../store/splits/splits.store";
import type {
  GroupSplitMethod,
  SplitGroupStatus,
} from "../../../services/splits/splits.types";
import { colors, spacing } from "../../../theme";
import { Sheet, styles } from "../../../components/shared/ManagementScreenShared";

function newIdempotencyKey(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SplitGroupsSection({
  currentUserId,
  money,
}: {
  currentUserId: string;
  money: (amount: number) => string;
}) {
  const { showConfirm, toast } = useFeedback();

  const groups = useSplitsStore((s) => s.groups);
  const groupsPagination = useSplitsStore((s) => s.groupsPagination);
  const selectedGroup = useSplitsStore((s) => s.selectedGroup);
  const groupBalances = useSplitsStore((s) => s.groupBalances);
  const groupParticipants = useSplitsStore((s) => s.groupParticipants);
  const groupExpenses = useSplitsStore((s) => s.groupExpenses);
  const simplifiedSettlements = useSplitsStore((s) => s.simplifiedSettlements);
  const groupSettlements = useSplitsStore((s) => s.groupSettlements);
  const groupReport = useSplitsStore((s) => s.groupReport);
  const groupActivity = useSplitsStore((s) => s.groupActivity);
  const isLoadingGroups = useSplitsStore((s) => s.isLoadingGroups);
  const isLoadingGroupDetail = useSplitsStore((s) => s.isLoadingGroupDetail);
  const isMutatingGroup = useSplitsStore((s) => s.isMutatingGroup);
  const groupError = useSplitsStore((s) => s.groupError);

  const fetchGroups = useSplitsStore((s) => s.fetchGroups);
  const createGroup = useSplitsStore((s) => s.createGroup);
  const updateGroup = useSplitsStore((s) => s.updateGroup);
  const fetchGroupWorkspace = useSplitsStore((s) => s.fetchGroupWorkspace);
  const archiveGroup = useSplitsStore((s) => s.archiveGroup);
  const addParticipants = useSplitsStore((s) => s.addParticipants);
  const removeOrLeaveParticipant = useSplitsStore(
    (s) => s.removeOrLeaveParticipant,
  );
  const createGroupExpense = useSplitsStore((s) => s.createGroupExpense);
  const updateGroupExpense = useSplitsStore((s) => s.updateGroupExpense);
  const voidGroupExpense = useSplitsStore((s) => s.voidGroupExpense);
  const createSettlement = useSplitsStore((s) => s.createSettlement);
  const confirmSettlement = useSplitsStore((s) => s.confirmSettlement);
  const rejectSettlement = useSplitsStore((s) => s.rejectSettlement);
  const cancelSettlement = useSplitsStore((s) => s.cancelSettlement);
  const clearSelectedGroup = useSplitsStore((s) => s.clearSelectedGroup);

  const [groupFilter, setGroupFilter] = useState<SplitGroupStatus | "all">(
    "active",
  );
  const [tab, setTab] = useState<
    "expenses" | "balances" | "settlements" | "activity"
  >("expenses");

  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberUserId, setMemberUserId] = useState("");

  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState<GroupSplitMethod>("equal");
  const [expValues, setExpValues] = useState("");

  const [settlementOpen, setSettlementOpen] = useState(false);
  const [settToUserId, setSettToUserId] = useState("");
  const [settAmount, setSettAmount] = useState("");
  const [settNote, setSettNote] = useState("");
  const [settIdempKey, setSettIdempKey] = useState(() =>
    newIdempotencyKey("sett"),
  );

  useEffect(() => {
    void fetchGroups({ page: 1, status: groupFilter });
  }, [fetchGroups, groupFilter]);

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      toast.error("Group name is required.");
      return;
    }
    try {
      await createGroup({
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
      });
      setCreateGroupOpen(false);
      setGroupName("");
      setGroupDesc("");
      toast.success("Split group created.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not create group.",
      );
    }
  };

  const handleAddParticipant = async () => {
    if (!selectedGroup || !memberUserId.trim()) {
      toast.error("Enter a valid registered User ID.");
      return;
    }
    try {
      await addParticipants(selectedGroup._id, { userId: memberUserId.trim() });
      setAddMemberOpen(false);
      setMemberUserId("");
      toast.success("Participant added.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not add participant.",
      );
    }
  };

  const handleCreateExpense = async () => {
    if (!selectedGroup) return;
    const totalNum = Number(expAmount);
    if (!expDesc.trim() || !Number.isFinite(totalNum) || totalNum <= 0) {
      toast.error("Enter a valid description and positive amount.");
      return;
    }
    const activeMembers = groupParticipants.filter((p) => p.status === "active");
    if (!activeMembers.length) {
      toast.error("No active participants in group.");
      return;
    }

    const rawNums = expValues
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));

    const allocations = activeMembers.map((m, idx) => {
      if (expMethod === "equal") return { userId: m.userId };
      if (expMethod === "exact") {
        return { userId: m.userId, amount: rawNums[idx] ?? 0 };
      }
      if (expMethod === "percentage") {
        return { userId: m.userId, percentage: rawNums[idx] ?? 0 };
      }
      return { userId: m.userId, shares: rawNums[idx] ?? 1 };
    });

    if (expMethod === "exact") {
      const sumPaise = allocations.reduce(
        (s, a) => s + Math.round((a.amount ?? 0) * 100),
        0,
      );
      if (sumPaise !== Math.round(totalNum * 100)) {
        toast.error("Exact split amounts must equal the total expense amount.");
        return;
      }
    }
    if (expMethod === "percentage") {
      const sumPct = allocations.reduce((s, a) => s + (a.percentage ?? 0), 0);
      if (Math.abs(sumPct - 100) > 0.01) {
        toast.error("Percentages must sum to 100%.");
        return;
      }
    }

    try {
      if (editingExpenseId) {
        await updateGroupExpense(selectedGroup._id, editingExpenseId, {
          description: expDesc.trim(),
          amount: totalNum,
          splitMethod: expMethod,
          allocations,
        });
        toast.success("Group expense updated.");
      } else {
        await createGroupExpense(selectedGroup._id, {
          description: expDesc.trim(),
          amount: totalNum,
          splitMethod: expMethod,
          allocations,
          idempotencyKey: newIdempotencyKey("exp"),
        });
        toast.success("Group expense added.");
      }
      setExpenseOpen(false);
      setEditingExpenseId(null);
      setExpDesc("");
      setExpAmount("");
      setExpValues("");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : editingExpenseId
            ? "Could not update group expense."
            : "Could not add group expense.",
      );
    }
  };

  const handleUpdateGroup = async () => {
    if (!selectedGroup || !groupName.trim()) {
      toast.error("Group name is required.");
      return;
    }
    try {
      await updateGroup(selectedGroup._id, {
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
      });
      setEditGroupOpen(false);
      toast.success("Group updated.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update group.",
      );
    }
  };

  const handleCreateSettlement = async () => {
    if (!selectedGroup) return;
    const amt = Number(settAmount);
    if (!settToUserId || !Number.isFinite(amt) || amt <= 0) {
      toast.error("Select a receiver and enter a valid positive amount.");
      return;
    }
    try {
      await createSettlement(selectedGroup._id, {
        toUserId: settToUserId,
        amount: amt,
        note: settNote.trim() || undefined,
        idempotencyKey: settIdempKey,
      });
      setSettlementOpen(false);
      setSettAmount("");
      setSettNote("");
      setSettIdempKey(newIdempotencyKey("sett"));
      toast.success("Pending settlement created.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not create settlement.",
      );
    }
  };

  if (selectedGroup) {
    const activeMembers = groupParticipants.filter((p) => p.status === "active");
    const nameMap = new Map(
      groupParticipants.map((p) => [p.userId, p.displayName]),
    );

    return (
      <>
        <View style={styles.sectionRow}>
          <Action
            title="← All groups"
            secondary
            onPress={() => clearSelectedGroup()}
          />
          {selectedGroup.status === "active" ? (
            <View style={{ flexDirection: "row", gap: spacing.xs }}>
              <Action
                title="Edit"
                secondary
                onPress={() => {
                  setGroupName(selectedGroup.name);
                  setGroupDesc(selectedGroup.description ?? "");
                  setEditGroupOpen(true);
                }}
              />
              <Action
                title="Archive"
                secondary
                onPress={() =>
                  showConfirm({
                    title: "Archive split group?",
                    message: "History is preserved, and new edits are disabled.",
                    destructive: true,
                    confirmText: "Archive",
                    onConfirm: () => void archiveGroup(selectedGroup._id),
                  })
                }
              />
            </View>
          ) : null}
        </View>

        <Card>
          <Text style={styles.bodyMedium}>{selectedGroup.name}</Text>
          {selectedGroup.description ? (
            <Text style={styles.muted}>{selectedGroup.description}</Text>
          ) : null}
          <Text style={styles.muted}>
            Total expenses: {money(groupBalances?.totalGroupExpenses ?? 0)} ·{" "}
            {activeMembers.length} active members
          </Text>
        </Card>

        {groupError ? (
          <Card>
            <EmptyState title="Group sync issue" detail={groupError} />
            <Action
              title="Retry"
              onPress={() => void fetchGroupWorkspace(selectedGroup._id)}
            />
          </Card>
        ) : null}

        <View style={styles.chipRow}>
          {(
            [
              ["expenses", "Expenses"],
              ["balances", "Balances"],
              ["settlements", "Settlements"],
              ["activity", "Activity"],
            ] as const
          ).map(([key, label]) => (
            <Chip
              key={key}
              text={label}
              active={tab === key}
              onPress={() => setTab(key)}
            />
          ))}
        </View>

        {isLoadingGroupDetail ? (
          <EmptyState
            title="Loading group workspace..."
            detail="Fetching balances, expenses, and settlements."
          />
        ) : null}

        {tab === "expenses" ? (
          <>
            <Action
              title="Add group expense"
              onPress={() => {
                setEditingExpenseId(null);
                setExpDesc("");
                setExpAmount("");
                setExpMethod("equal");
                setExpValues("");
                setExpenseOpen(true);
              }}
            />
            {groupExpenses.length ? (
              groupExpenses.map((exp) => (
                <Card key={exp._id}>
                  <View style={styles.sectionRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bodyMedium}>{exp.description}</Text>
                      <Text style={styles.muted}>
                        Paid by {nameMap.get(exp.paidByUserId) ?? "Member"} ·{" "}
                        {exp.splitMethod}
                      </Text>
                    </View>
                    <Text style={styles.bodyMedium}>{money(exp.amount)}</Text>
                  </View>
                  {exp.status === "active" ? (
                    <View style={styles.sectionRow}>
                      <Action
                        title="Edit"
                        secondary
                        onPress={() => {
                          setEditingExpenseId(exp._id);
                          setExpDesc(exp.description);
                          setExpAmount(String(exp.amount));
                          setExpMethod(exp.splitMethod);
                          setExpValues("");
                          setExpenseOpen(true);
                        }}
                      />
                      <Action
                        title="Void expense"
                        secondary
                        onPress={() =>
                          showConfirm({
                            title: "Void group expense?",
                            message:
                              "This voids the expense in balances while preserving audit history.",
                            destructive: true,
                            confirmText: "Void",
                            onConfirm: () =>
                              void voidGroupExpense(selectedGroup._id, exp._id),
                          })
                        }
                      />
                    </View>
                  ) : (
                    <Text style={styles.muted}>Voided</Text>
                  )}
                </Card>
              ))
            ) : (
              <EmptyState
                title="No group expenses"
                detail="Add an expense to start tracking balances."
              />
            )}
          </>
        ) : null}

        {tab === "balances" ? (
          <>
            <Action
              title="Add participant"
              secondary
              onPress={() => setAddMemberOpen(true)}
            />
            {groupParticipants.map((p) => (
              <Card key={p.userId}>
                <View style={styles.sectionRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bodyMedium}>
                      {p.displayName} ({p.role})
                    </Text>
                    <Text style={styles.muted}>
                      Paid {money(p.paid)} · Owed {money(p.owed)}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color:
                        p.netBalancePaise >= 0
                          ? colors.primary
                          : colors.expense,
                      fontWeight: "600",
                    }}
                  >
                    {p.netBalancePaise >= 0 ? "+" : ""}
                    {money(p.netBalance)}
                  </Text>
                </View>
                {p.status === "active" && p.role !== "admin" ? (
                  <Action
                    title={
                      p.userId === currentUserId ? "Leave group" : "Remove"
                    }
                    secondary
                    onPress={() =>
                      showConfirm({
                        title:
                          p.userId === currentUserId
                            ? "Leave split group?"
                            : `Remove ${p.displayName}?`,
                        message:
                          "Participant can only leave or be removed when their balance is ₹0.",
                        destructive: true,
                        confirmText: "Confirm",
                        onConfirm: () =>
                          void removeOrLeaveParticipant(
                            selectedGroup._id,
                            p.userId,
                          ),
                      })
                    }
                  />
                ) : null}
              </Card>
            ))}
          </>
        ) : null}

        {tab === "settlements" ? (
          <>
            <Action
              title="Record settlement"
              onPress={() => {
                setSettIdempKey(newIdempotencyKey("sett"));
                setSettlementOpen(true);
              }}
            />
            {simplifiedSettlements.length > 0 ? (
              <Card>
                <Text style={styles.bodyMedium}>Suggested settlements</Text>
                {simplifiedSettlements.map((sug, idx) => (
                  <View
                    key={`${sug.fromUserId}-${sug.toUserId}-${idx}`}
                    style={styles.sectionRow}
                  >
                    <Text style={styles.muted}>
                      {sug.fromDisplayName} → {sug.toDisplayName}:{" "}
                      {money(sug.amount)}
                    </Text>
                    {sug.fromUserId === currentUserId ? (
                      <Chip
                        text="Settle"
                        active
                        onPress={() => {
                          setSettToUserId(sug.toUserId);
                          setSettAmount(String(sug.amount));
                          setSettIdempKey(newIdempotencyKey("sett"));
                          setSettlementOpen(true);
                        }}
                      />
                    ) : null}
                  </View>
                ))}
              </Card>
            ) : null}

            {groupSettlements.length ? (
              groupSettlements.map((sett) => (
                <Card key={sett._id}>
                  <View style={styles.sectionRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bodyMedium}>
                        {nameMap.get(sett.fromUserId) ?? "Member"} →{" "}
                        {nameMap.get(sett.toUserId) ?? "Member"}
                      </Text>
                      <Text style={styles.muted}>Status: {sett.status}</Text>
                    </View>
                    <Text style={styles.bodyMedium}>{money(sett.amount)}</Text>
                  </View>
                  {sett.status === "pending" &&
                  sett.toUserId === currentUserId ? (
                    <View style={{ flexDirection: "row", gap: spacing.xs }}>
                      <Action
                        title="Confirm"
                        onPress={() =>
                          void confirmSettlement(selectedGroup._id, sett._id)
                        }
                      />
                      <Action
                        title="Reject"
                        secondary
                        onPress={() =>
                          void rejectSettlement(selectedGroup._id, sett._id)
                        }
                      />
                    </View>
                  ) : null}
                  {sett.status === "pending" &&
                  (sett.fromUserId === currentUserId ||
                    sett.createdBy === currentUserId) ? (
                    <Action
                      title="Cancel"
                      secondary
                      onPress={() =>
                        void cancelSettlement(selectedGroup._id, sett._id)
                      }
                    />
                  ) : null}
                </Card>
              ))
            ) : (
              <EmptyState
                title="No settlements yet"
                detail="Recorded settlements and confirmations will appear here."
              />
            )}
          </>
        ) : null}

        {tab === "activity" ? (
          <>
            {groupReport ? (
              <Card>
                <Text style={styles.bodyMedium}>Group report</Text>
                <Text style={styles.muted}>
                  Expenses: {money(groupReport.periodSummary.totalExpenses)} (
                  {groupReport.periodSummary.expenseCount}) · Pending dues:{" "}
                  {money(groupReport.pendingDues.totalPayable)}
                </Text>
              </Card>
            ) : null}
            {groupActivity.map((act) => (
              <Card key={act._id}>
                <Text style={styles.bodyMedium}>{act.summary}</Text>
                <Text style={styles.muted}>
                  {new Date(act.createdAt).toLocaleString("en-IN")}
                </Text>
              </Card>
            ))}
          </>
        ) : null}

        <Sheet
          visible={addMemberOpen}
          title="Add participant"
          onClose={() => setAddMemberOpen(false)}
        >
          <FormInput
            label="Registered User ID"
            value={memberUserId}
            onChangeText={setMemberUserId}
            placeholder="24-char MongoDB User ID"
          />
          <Action
            title="Add to group"
            loading={isMutatingGroup}
            onPress={() => void handleAddParticipant()}
          />
        </Sheet>

        <Sheet
          visible={expenseOpen}
          title={editingExpenseId ? "Edit group expense" : "Add group expense"}
          onClose={() => {
            setExpenseOpen(false);
            setEditingExpenseId(null);
          }}
        >
          <FormInput
            label="Description"
            value={expDesc}
            onChangeText={setExpDesc}
            placeholder="Dinner, Taxi, Stay"
          />
          <FormInput
            label="Amount (₹)"
            value={expAmount}
            onChangeText={setExpAmount}
            keyboardType="numeric"
            placeholder="1000"
          />
          <View style={styles.chipRow}>
            {(["equal", "exact", "percentage", "shares"] as const).map((m) => (
              <Chip
                key={m}
                text={m}
                active={expMethod === m}
                onPress={() => setExpMethod(m)}
              />
            ))}
          </View>
          {expMethod !== "equal" ? (
            <FormInput
              label={
                expMethod === "exact"
                  ? "Exact amounts (comma-separated per member)"
                  : expMethod === "percentage"
                    ? "Percentages (comma-separated, sum 100)"
                    : "Shares (comma-separated positive weights)"
              }
              value={expValues}
              onChangeText={setExpValues}
              placeholder="e.g. 500, 500"
            />
          ) : null}
          <Action
            title={editingExpenseId ? "Update group expense" : "Save group expense"}
            loading={isMutatingGroup}
            onPress={() => void handleCreateExpense()}
          />
        </Sheet>

        <Sheet
          visible={editGroupOpen}
          title="Edit split group"
          onClose={() => setEditGroupOpen(false)}
        >
          <FormInput
            label="Group name"
            value={groupName}
            onChangeText={setGroupName}
            placeholder="Goa Trip, Flatmates"
          />
          <FormInput
            label="Description (optional)"
            value={groupDesc}
            onChangeText={setGroupDesc}
            placeholder="Shared expenses"
          />
          <Action
            title="Save changes"
            loading={isMutatingGroup}
            onPress={() => void handleUpdateGroup()}
          />
        </Sheet>

        <Sheet
          visible={settlementOpen}
          title="Record pending settlement"
          onClose={() => setSettlementOpen(false)}
        >
          <Text style={styles.muted}>Pay to participant</Text>
          <View style={styles.chipRow}>
            {activeMembers
              .filter((m) => m.userId !== currentUserId)
              .map((m) => (
                <Chip
                  key={m.userId}
                  text={m.displayName}
                  active={settToUserId === m.userId}
                  onPress={() => setSettToUserId(m.userId)}
                />
              ))}
          </View>
          <FormInput
            label="Amount (₹)"
            value={settAmount}
            onChangeText={setSettAmount}
            keyboardType="numeric"
            placeholder="250"
          />
          <FormInput
            label="Note (optional)"
            value={settNote}
            onChangeText={setSettNote}
            placeholder="UPI reference"
          />
          <Action
            title="Submit pending settlement"
            loading={isMutatingGroup}
            onPress={() => void handleCreateSettlement()}
          />
        </Sheet>
      </>
    );
  }

  return (
    <>
      <View style={styles.chipRow}>
        {(["active", "archived", "all"] as const).map((st) => (
          <Chip
            key={st}
            text={st === "active" ? "Active" : st === "archived" ? "Archived" : "All"}
            active={groupFilter === st}
            onPress={() => setGroupFilter(st)}
          />
        ))}
      </View>

      <Action
        title="Create split group"
        onPress={() => setCreateGroupOpen(true)}
      />

      {groupError && !groups.length ? (
        <Card>
          <EmptyState title="Unable to load split groups" detail={groupError} />
          <Action
            title="Retry"
            onPress={() => void fetchGroups({ page: 1, status: groupFilter, refresh: true })}
          />
        </Card>
      ) : null}

      {isLoadingGroups && !groups.length ? (
        <EmptyState
          title="Loading split groups..."
          detail="Fetching your groups and ledger balances."
        />
      ) : groups.length ? (
        groups.map((grp) => (
          <Card key={grp._id}>
            <View style={styles.sectionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bodyMedium}>{grp.name}</Text>
                <Text style={styles.muted}>
                  {grp.participantCount ?? 1} members · Total{" "}
                  {money(grp.totalExpenses ?? 0)}
                </Text>
              </View>
              <Text
                style={{
                  color:
                    (grp.myNetBalancePaise ?? 0) >= 0
                      ? colors.primary
                      : colors.expense,
                  fontWeight: "600",
                }}
              >
                {(grp.myNetBalancePaise ?? 0) >= 0 ? "+" : ""}
                {money(grp.myNetBalance ?? 0)}
              </Text>
            </View>
            <Action
              title="Open group"
              secondary
              onPress={() => void fetchGroupWorkspace(grp._id)}
            />
          </Card>
        ))
      ) : (
        <EmptyState
          title="No split groups yet"
          detail="Create a group to split trip, rent, or dinner expenses."
        />
      )}

      {groupsPagination && groupsPagination.page < groupsPagination.totalPages ? (
        <Action
          title="Load more groups"
          secondary
          onPress={() =>
            void fetchGroups({
              page: groupsPagination.page + 1,
              status: groupFilter,
            })
          }
        />
      ) : null}

      <Sheet
        visible={createGroupOpen}
        title="Create split group"
        onClose={() => setCreateGroupOpen(false)}
      >
        <FormInput
          label="Group name"
          value={groupName}
          onChangeText={setGroupName}
          placeholder="Goa Trip, Flatmates"
        />
        <FormInput
          label="Description (optional)"
          value={groupDesc}
          onChangeText={setGroupDesc}
          placeholder="Shared expenses"
        />
        <Action
          title="Create group"
          loading={isMutatingGroup}
          onPress={() => void handleCreateGroup()}
        />
      </Sheet>
    </>
  );
}
