import { Input } from "@ui-sdk/react/input";

/** 検索フォーム。GET で送るので、JavaScript が動く前でも検索できる。 */
export function SearchForm({
  action = "/",
  name = "q",
  defaultValue = "",
  placeholder,
  label,
  submitLabel = "検索",
  maxLength = 150,
}: {
  action?: string;
  name?: string;
  defaultValue?: string;
  placeholder?: string;
  label: string;
  submitLabel?: string;
  maxLength?: number;
}) {
  return (
    <form action={action} role="search" className="flex gap-2">
      <Input
        type="search"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        required
        maxLength={maxLength}
        className="flex-1"
      />
      <button
        type="submit"
        className="h-8 rounded-(--ui-radius) bg-foreground px-4 text-sm font-medium text-background hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        {submitLabel}
      </button>
    </form>
  );
}
