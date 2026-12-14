"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signUp } from "@/modules/auth/auth-client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signUp.email({
        name,
        email,
        password,
        // @ts-expect-error additionalField phone
        phone: phone || undefined,
      });
      if (res.error) {
        setError(res.error.message ?? "Could not create account");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Failed to register account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-6 sm:p-8">
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={1}>Create your account</Heading>
            <Text color="secondary" size="sm">
              One account to search rooms, enquire, or list your own property.
            </Text>
          </VStack>

          <form onSubmit={handleSubmit}>
            <VStack gap={4}>
              <TextInput
                label="Full Name"
                isRequired
                value={name}
                onChange={(val) => setName(val)}
                placeholder="Aarav Sharma"
                autoComplete="name"
              />

              <TextInput
                type="email"
                label="Email"
                isRequired
                value={email}
                onChange={(val) => setEmail(val)}
                placeholder="you@example.com"
                autoComplete="email"
              />

              <TextInput
                type="tel"
                label="Phone"
                isOptional
                value={phone}
                onChange={(val) => setPhone(val)}
                placeholder="+91 98..."
                autoComplete="tel"
              />

              <TextInput
                type="password"
                label="Password (min 8 chars)"
                isRequired
                value={password}
                onChange={(val) => setPassword(val)}
                placeholder="••••••••"
                autoComplete="new-password"
              />

              {error && (
                <Text size="sm" className="rounded-lg bg-red-50 p-2.5 font-medium text-red-700">
                  {error}
                </Text>
              )}

              <Button type="submit" className="w-full" isLoading={loading}>
                {loading ? "Creating account..." : "Create account"}
              </Button>
            </VStack>
          </form>

          <Text size="sm" color="secondary" justify="center">
            Already have an account?{" "}
            <Link href="/auth/sign-in" className="font-semibold text-emerald-700 hover:underline">
              Sign in
            </Link>
          </Text>
        </VStack>
      </Card>
    </div>
  );
}
