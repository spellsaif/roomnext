"use client";

import { useState } from "react";
import Link from "next/link";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-6 sm:p-8">
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={1}>Reset your password</Heading>
            <Text color="secondary" size="sm">
              Enter your registered email address and we&apos;ll send recovery instructions if an
              account exists.
            </Text>
          </VStack>

          {submitted ? (
            <VStack gap={4}>
              <Text size="sm" className="rounded-lg bg-emerald-50 p-4 text-emerald-900">
                If an account exists for <strong>{email}</strong>, password reset instructions have
                been queued. (Email delivery requires configuring Resend in production.)
              </Text>
              <Link href="/auth/sign-in" className="block">
                <Button variant="outline" className="w-full">
                  Back to Sign in
                </Button>
              </Link>
            </VStack>
          ) : (
            <form onSubmit={handleSubmit}>
              <VStack gap={4}>
                <TextInput
                  type="email"
                  label="Email"
                  isRequired
                  value={email}
                  onChange={(val) => setEmail(val)}
                  placeholder="you@example.com"
                />
                <Button type="submit" className="w-full">
                  Send reset link
                </Button>
              </VStack>
            </form>
          )}
        </VStack>
      </Card>
    </div>
  );
}
