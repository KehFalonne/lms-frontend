"use client";

import { AlertCircle, CalendarClock, CheckCircle2, Clock3, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AdmissionsOpeningDateEditor({
  value,
  onChange,
  dirty = false,
}: {
  value: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
  dirty?: boolean;
}) {
  const openingDate =
    typeof value.applicationOpensAt === "string" ? value.applicationOpensAt : "";

  const currentDate = new Date();
  const today = [
    currentDate.getFullYear(),
    String(currentDate.getMonth() + 1).padStart(2, "0"),
    String(currentDate.getDate()).padStart(2, "0"),
  ].join("-");
  const isOpen = Boolean(openingDate && openingDate <= today);
  const isPast = Boolean(openingDate && openingDate < today);
  const formattedDate = openingDate
    ? new Date(`${openingDate}T00:00:00`).toLocaleDateString(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <section className="border-border/60 space-y-4 rounded-2xl border bg-white/85 p-4 backdrop-blur sm:p-6 dark:bg-slate-800/75">
      <div>
        <h3 className="text-sm font-semibold">Application opening date</h3>
        <p className="text-muted-foreground mt-1 max-w-2xl text-xs leading-5">
          Set when applications open. The public admissions section updates automatically
          on this date.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="w-full max-w-sm space-y-1.5 text-xs font-medium">
          Applications open on
          <Input
            type="date"
            value={openingDate}
            onChange={(event) => onChange({ applicationOpensAt: event.target.value })}
          />
        </label>
        {openingDate && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ applicationOpensAt: "" })}
          >
            <X className="h-4 w-4" aria-hidden />
            Clear date
          </Button>
        )}
      </div>

      <div
        className="border-border/70 bg-surface/70 flex items-start gap-3 rounded-xl border p-4"
        aria-live="polite"
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            isOpen ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
          }`}
        >
          {isOpen ? (
            <CheckCircle2 className="h-5 w-5" aria-hidden />
          ) : (
            <CalendarClock className="h-5 w-5" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isOpen ? "success" : openingDate ? "info" : "outline"}>
              {!openingDate ? "Date not set" : isOpen ? "Applications open" : "Opening soon"}
            </Badge>
            <span className="text-muted-foreground text-xs">
              {dirty ? "Unsaved preview" : "Saved public status"}
            </span>
          </div>
          <p className="mt-2 text-sm font-medium">
            {!openingDate
              ? "The opening date will be announced soon."
              : isOpen
                ? `Applications are open${isPast ? ` · opened ${formattedDate}` : " today"}.`
                : `Applications open ${formattedDate}.`}
          </p>
          <p className="text-muted-foreground mt-1 text-xs leading-5">
            {!openingDate
              ? "The public page will show that the date is coming soon."
              : isOpen
                ? "The public page will show that applications are open."
                : "The public page will show this date and update to open automatically."}
          </p>
          {isPast && (
            <p className="text-warning mt-3 flex items-start gap-2 text-xs leading-5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                This date has passed. Applications will appear as open until you update or
                clear the date.
              </span>
            </p>
          )}
          {openingDate && !isOpen && (
            <p className="text-muted-foreground mt-3 flex items-center gap-2 text-xs">
              <Clock3 className="h-4 w-4 shrink-0" aria-hidden />
              Opens {formattedDate}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
