"use client";

const MAX_CHARS = 500;

interface CustomQueryInputProps {
  value: string;
  onChange: (value: string) => void;
}

export default function CustomQueryInput({ value, onChange }: CustomQueryInputProps) {
  const charCount = value.length;

  return (
    <div>
      <p className="text-xs text-text-label mb-2">
        Enter a natural language question or research objective.
      </p>

      <div className="relative">
        <textarea
          id="custom-query-input"
          value={value}
          onChange={(e) => {
            if (e.target.value.length <= MAX_CHARS) {
              onChange(e.target.value);
            }
          }}
          placeholder="Find patients reporting dizziness after taking BetaBlock-X"
          rows={3}
          className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-body
            placeholder:text-text-label resize-none
            focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40
            transition-all duration-200"
        />

        {/* Character counter */}
        <span
          className={`absolute bottom-3 right-3 text-xs font-medium transition-colors ${
            charCount > MAX_CHARS * 0.9
              ? "text-severe"
              : "text-text-muted"
          }`}
        >
          {charCount}/{MAX_CHARS}
        </span>
      </div>

      {/* Tips bar */}
      <div className="flex items-start gap-2 mt-2.5 px-1">
        <span className="text-primary text-sm shrink-0">✦</span>
        <p className="text-xs text-text-label leading-relaxed">
          Tips: Be specific for better results. Mention drugs, symptoms, conditions, age groups, etc.
        </p>
      </div>
    </div>
  );
}
