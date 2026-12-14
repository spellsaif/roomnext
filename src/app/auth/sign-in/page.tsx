"use client";

import { useState } from "react";
import Link from "next/link";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { signIn } from "@/modules/auth/auth-client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn.email({
        email,
        password,
      });
      if (res.error) {
        setError(res.error.message ?? "Invalid email or password");
      } else {
        const meRes = await fetch("/api/me");
        const meData = meRes.ok ? await meRes.json() : null;
        const roles: string[] = meData?.user?.roles ?? [];
        if (roles.includes("super_admin") || roles.includes("moderator")) {
          window.location.assign("/admin");
        } else {
          window.location.assign("/");
        }
      }
    } catch {
      setError("Failed to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-6 sm:p-8">
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={1}>Sign in to RoomNext</Heading>
            <Text color="secondary" size="sm">
              Access saved rooms, enquiries, or your owner dashboard.
            </Text>
          </VStack>

          <form onSubmit={handleSubmit}>
            <VStack gap={4}>
              <TextInput
                type="email"
                label="Email"
                isRequired
                value={email}
                onChange={(val) => setEmail(val)}
                placeholder="you@example.com"
                autoComplete="email"
              />

              <VStack gap={1}>
                <TextInput
                  type="password"
                  label="Password"
                  isRequired
                  value={password}
                  onChange={(val) => setPassword(val)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <HStack hAlign="end">
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs font-medium text-emerald-700 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </HStack>
              </VStack>

              {error && (
                <Text size="sm" className="rounded-lg bg-red-50 p-2.5 font-medium text-red-700">
                  {error}
                </Text>
              )}

              <Button type="submit" className="w-full" isLoading={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </VStack>
          </form>

          <Text size="sm" color="secondary" justify="center">
            New to RoomNext?{" "}
            <Link href="/auth/sign-up" className="font-semibold text-emerald-700 hover:underline">
              Create an account
            </Link>
          </Text>
        </VStack>
      </Card>
    </div>
  );
}
