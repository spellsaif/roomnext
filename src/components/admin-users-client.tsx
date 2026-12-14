"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { ROLE_SLUGS, type RoleSlug } from "@/modules/auth/roles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  roles: RoleSlug[];
}

const ASSIGNABLE_ROLES: { slug: RoleSlug; label: string }[] = [
  { slug: ROLE_SLUGS.CUSTOMER, label: "Customer" },
  { slug: ROLE_SLUGS.ROOM_OWNER, label: "Room Owner" },
  { slug: ROLE_SLUGS.MODERATOR, label: "Moderator" },
  { slug: ROLE_SLUGS.SUPPORT_AGENT, label: "Support Agent" },
  { slug: ROLE_SLUGS.SUPER_ADMIN, label: "Super Admin" },
];

export function AdminUsersClient({
  users,
  currentUserId,
  canAssignRoles,
}: {
  users: UserRow[];
  currentUserId: string;
  canAssignRoles: boolean;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggleStatus(u: UserRow) {
    setError(null);
    setBusyId(u.id);
    try {
      const nextStatus = u.status === "active" ? "suspended" : "active";
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to update status");
      else router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleRole(u: UserRow, roleSlug: RoleSlug) {
    setError(null);
    setBusyId(u.id);
    try {
      const nextRoles = u.roles.includes(roleSlug)
        ? u.roles.filter((r) => r !== roleSlug)
        : [...u.roles, roleSlug];
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id, roles: nextRoles }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to update roles");
      else router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <VStack gap={4}>
      {error && (
        <Text size="sm" className="rounded-lg bg-red-50 p-3 font-medium text-red-700">
          {error}
        </Text>
      )}

      {users.map((u) => {
        const isSelf = u.id === currentUserId;
        return (
          <Card key={u.id} className="p-5">
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="start" gap={4} wrap="wrap">
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={3}>{u.name}</Heading>
                    <Badge variant={u.status === "active" ? "success" : "danger"}>
                      {u.status}
                    </Badge>
                    {isSelf && <Badge variant="primary">You</Badge>}
                  </HStack>
                  <Text size="sm" color="secondary">
                    {u.email}
                  </Text>
                </VStack>

                {!isSelf && (
                  <Button
                    size="sm"
                    variant={u.status === "active" ? "destructive" : "outline"}
                    isLoading={busyId === u.id}
                    onClick={() => toggleStatus(u)}
                  >
                    {u.status === "active" ? "Suspend" : "Activate"}
                  </Button>
                )}
              </HStack>

              {canAssignRoles && (
                <HStack gap={2} vAlign="center" wrap="wrap" className="border-t border-stone-100 pt-3">
                  <Text size="xsm" color="secondary" weight="medium">
                    Roles:
                  </Text>
                  {ASSIGNABLE_ROLES.map((r) => {
                    const active = u.roles.includes(r.slug);
                    return (
                      <Button
                        key={r.slug}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "secondary"}
                        disabled={isSelf || busyId === u.id}
                        onClick={() => toggleRole(u, r.slug)}
                      >
                        {r.label}
                      </Button>
                    );
                  })}
                </HStack>
              )}
            </VStack>
          </Card>
        );
      })}
    </VStack>
  );
}
