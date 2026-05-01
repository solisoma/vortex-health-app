"use client";

import type { AnalysisGoal, AnalysisGoalOption } from "../../research/upload/types";

const GOALS: AnalysisGoalOption[] = [
  {
    id: "adverse_event",
    title: "Adverse Event Detection",
    description: "Find potential drug or treatment related adverse events",
    icon: "🛡️",
    iconBg: "#DBEAFE",
  },
  {
    id: "treatment_comparison",
    title: "Treatment Comparison",
    description: "Compare outcomes between treatments or drugs",
    icon: "📊",
    iconBg: "#EDE9FE",
  },
  {
    id: "disease_progression",
    title: "Disease Progression Study",
    description: "Analyze disease progression over time",
    icon: "📈",
    iconBg: "#FEF3C7",
  },
  {
    id: "clinical_trial_cohort",
    title: "Clinical Trial Cohort Discovery",
    description: "Find eligible patients for clinical trials",
    icon: "🔬",
    iconBg: "#D1FAE5",
  },
  {
    id: "natural_history",
    title: "Natural History Study",
    description: "Study the natural progression of a disease",
    icon: "🧬",
    iconBg: "#FCE7F3",
  },
  {
    id: "custom_analysis",
    title: "Custom Analysis",
    description: "Enter your own research question or objective",
    icon: "✨",
    iconBg: "#F3E8FF",
  },
];

interface AnalysisGoalPickerProps {
  selected: AnalysisGoal | null;
  onSelect: (goal: AnalysisGoal) => void;
}

export default function AnalysisGoalPicker({
  selected,
  onSelect,
}: AnalysisGoalPickerProps) {
  return (
    <div>
      <p className="text-sm font-semibold text-text-body mb-1">
        Extraction Goal{" "}
        <span className="font-normal text-text-label">(Choose one)</span>
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        {GOALS.map((goal) => {
          const isActive = selected === goal.id;
          return (
            <button
              key={goal.id}
              id={`goal-${goal.id}`}
              onClick={() => onSelect(goal.id)}
              className={`
                relative flex items-start gap-3 p-4 rounded-xl border-2 text-left
                transition-all duration-200 group
                ${
                  isActive
                    ? "border-border bg-surface hover:border-primary/30 hover:shadow-sm"
                    : "border-goal-selected-border bg-goal-selected-bg shadow-sm"
                }
              `}
            >
              {/* Radio indicator */}
              <div
                className={`
                  w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5
                  transition-all duration-200
                  ${isActive ? "border-primary" : "border-text-label/40"}
                `}
              >
                {isActive && (
                  <div className="w-2.5 h-2.5 rounded-full bg-primary animate-[scale-in_150ms_ease-out]" />
                )}
              </div>

              {/* Icon */}
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                style={{ background: goal.iconBg }}
              >
                {goal.icon}
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-body leading-snug">
                  {goal.title}
                </p>
                <p className="text-xs text-text-label mt-0.5 leading-relaxed">
                  {goal.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
