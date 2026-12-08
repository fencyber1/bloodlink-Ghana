"use client";

import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { cn } from "@/lib/utils";

/**
 * Searchable single-select for server-rendered forms.
 *
 * Base UI's combobox root owns form submission itself: `name` renders the
 * hidden field the server action reads, and `required` is enforced before
 * submit — so this is a drop-in replacement for a native <select>.
 * `defaultValue` preselects (also used to echo GET filter params).
 */
export function FormCombobox({
  name,
  options,
  defaultValue,
  placeholder = "Select…",
  required = false,
  disabled = false,
  clearable = false,
  className,
  inputClassName,
}: {
  name: string;
  options: readonly string[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  inputClassName?: string;
}) {
  return (
    <div className={cn("w-full", className)}>
      <Combobox
        items={options}
        name={name}
        disabled={disabled}
        defaultValue={defaultValue ? defaultValue : null}
      >
        <ComboboxInput
          className={cn("h-12 w-full rounded-xl bg-white", inputClassName)}
          placeholder={placeholder}
          disabled={disabled}
          showClear={clearable}
          aria-required={required || undefined}
        />
        <ComboboxContent>
          <ComboboxEmpty>No results found.</ComboboxEmpty>
          <ComboboxList>
            <ComboboxCollection>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxCollection>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
