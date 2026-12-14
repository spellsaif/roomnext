"use client";

import * as React from "react";
import { Button as AstryxButton } from "@astryxdesign/core/Button";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm" | "lg" | "icon";
  isLoading?: boolean;
}

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).filter(Boolean).join(" ").trim();
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "default",
      size = "default",
      disabled,
      isLoading,
      children,
      title,
      className,
      type = "button",
      ...props
    },
    ref
  ) => {
    const mappedVariant =
      variant === "default"
        ? "primary"
        : variant === "outline"
          ? "secondary"
          : variant;

    const mappedSize = size === "default" ? "md" : size === "icon" ? "sm" : size;
    const textLabel = extractText(children) || title || props["aria-label"] || "Button";

    return (
      <AstryxButton
        ref={ref}
        label={textLabel}
        variant={mappedVariant}
        size={mappedSize}
        isDisabled={disabled}
        isLoading={isLoading}
        isIconOnly={size === "icon"}
        type={type}
        tooltip={title}
        className={className}
        {...(props as Record<string, unknown>)}
      >
        {children}
      </AstryxButton>
    );
  }
);
Button.displayName = "Button";
