"use client";

import { useRef } from "react";

type GrowingFieldProps = {
  name: string;
  maxLength: number;
  className?: string;
  defaultValue?: string;
  required?: boolean;
};

/** One line tall until the words need more room, then the box grows with them. */
export function GrowingField({ name, maxLength, className = "", defaultValue, required }: GrowingFieldProps) {
  const field = useRef<HTMLTextAreaElement>(null);

  function grow(element: HTMLTextAreaElement) {
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }

  return (
    <textarea
      ref={(node) => {
        field.current = node;
        if (node) grow(node);
      }}
      name={name}
      rows={1}
      required={required}
      defaultValue={defaultValue}
      maxLength={maxLength}
      onInput={(event) => grow(event.currentTarget)}
      className={`block w-full resize-none overflow-hidden rounded-xl border border-forest-ink/15 px-3 py-2.5 text-[1.0625rem] leading-7 outline-none focus-visible:ring-2 focus-visible:ring-action-green ${className}`}
    />
  );
}
