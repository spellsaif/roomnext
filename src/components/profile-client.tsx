"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ProfileClient({
  user,
}: {
  user: { name: string; email: string; phone?: string | null; roles: string[] };
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone: phone || null }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Could not update profile");
      else {
        setMsg("Profile updated successfully.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSave}>
        <VStack gap={4}>
          <Heading level={2}>Account Details</Heading>
          <TextInput label="Email" value={user.email} isReadOnly />
          <TextInput
            label="Full Name"
            isRequired
            value={name}
            onChange={setName}
          />
          <TextInput
            label="Contact Phone"
            isOptional
            value={phone}
            onChange={setPhone}
            placeholder="+91 98..."
          />

          <VStack gap={1.5}>
            <Text size="xsm" color="secondary" weight="medium">
              Active Roles
            </Text>
            <HStack gap={2} wrap="wrap">
              {user.roles.map((r) => (
                <Badge key={r}>{r.replace("_", " ")}</Badge>
              ))}
            </HStack>
          </VStack>

          {err && <Text size="sm" className="text-red-700">{err}</Text>}
          {msg && <Text size="sm" className="text-emerald-800">{msg}</Text>}

          <HStack hAlign="end">
            <Button type="submit" isLoading={saving}>
              Save Profile
            </Button>
          </HStack>
        </VStack>
      </form>
    </Card>
  );
}
