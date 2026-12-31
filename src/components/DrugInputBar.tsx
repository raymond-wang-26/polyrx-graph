"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pill, Plus, Search, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SAMPLE_PRESETS, type SampleStackPreset } from "@/lib/samples";
import { CONTEXT_TAGS, type NormalizeSuggestion } from "@/lib/schemas";
import { cn } from "@/lib/utils";

const MAX_ITEMS = 10;

interface DrugInputBarProps {
  items: string[];
  context: string[];
  loading: boolean;
  onItemsChange: (items: string[]) => void;
  onContextChange: (context: string[]) => void;
  onAnalyze: (items?: string[], context?: string[]) => void;
}

export function DrugInputBar({
  items,
  context,
  loading,
  onItemsChange,
  onContextChange,
  onAnalyze,
}: DrugInputBarProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NormalizeSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setFetching(true);
      try {
        const res = await fetch(
          `/api/normalize?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            suggestions: NormalizeSuggestion[];
          };
          setSuggestions(data.suggestions ?? []);
          setShowDropdown(true);
          setActiveIndex(-1);
        }
      } catch {
        // Ignore aborted or transient fetch errors during typing
      } finally {
        setFetching(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function addItem(rawValue: string) {
    const parts = rawValue
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const next = [...items];
    for (const part of parts) {
      if (next.length >= MAX_ITEMS) break;
      const exists = next.some((i) => i.toLowerCase() === part.toLowerCase());
      if (!exists) next.push(part);
    }
    onItemsChange(next);
    setQuery("");
    setSuggestions([]);
    setShowDropdown(false);
    setActiveIndex(-1);
  }

  function removeItem(target: string) {
    onItemsChange(items.filter((item) => item !== target));
  }

  function toggleContext(tag: string) {
    if (context.includes(tag)) {
      onContextChange(context.filter((c) => c !== tag));
    } else {
      onContextChange([...context, tag]);
    }
  }

  function applyPreset(preset: SampleStackPreset) {
    onItemsChange(preset.items);
    onContextChange(preset.context);
    setQuery("");
    setShowDropdown(false);
    onAnalyze(preset.items, preset.context);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }
    if (e.key === "ArrowUp" && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        addItem(suggestions[activeIndex].name);
      } else if (query.trim()) {
        addItem(query);
      } else if (items.length >= 2) {
        onAnalyze();
      }
      return;
    }
    if (e.key === "Escape") {
      setShowDropdown(false);
    }
    if (e.key === "Backspace" && !query && items.length > 0) {
      removeItem(items[items.length - 1]);
    }
  }

  const canAnalyze = items.length >= 2 && !loading;

  return (
    <Card className="border-border/80 bg-card shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5">
          {/* Input row */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <div className="relative flex-1" ref={dropdownRef}>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuery(nextVal);
                    if (nextVal.trim().length < 2) {
                      setSuggestions([]);
                      setFetching(false);
                      setShowDropdown(false);
                    }
                  }}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowDropdown(true);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    items.length >= MAX_ITEMS
                      ? "Maximum 10 items reached"
                      : "Add medication or supplement (e.g., Metformin, Ibuprofen, St. John's Wort)..."
                  }
                  disabled={items.length >= MAX_ITEMS}
                  className="h-11 pl-10 pr-24 text-sm"
                  aria-label="Add medication or supplement"
                />
                <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {fetching && (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!query.trim() || items.length >= MAX_ITEMS}
                    onClick={() => addItem(query)}
                    className="h-7 px-2.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </div>

              {showDropdown && suggestions.length > 0 && (
                <div
                  role="listbox"
                  className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-card shadow-xl"
                >
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={`${suggestion.name}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addItem(suggestion.name);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                        idx === activeIndex
                          ? "bg-muted text-foreground"
                          : "hover:bg-muted/70 text-foreground"
                      )}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Pill className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                        {suggestion.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {suggestion.source === "rxnorm" && suggestion.rxcui
                          ? `RxCUI ${suggestion.rxcui}`
                          : suggestion.source === "supplement_catalog"
                            ? "Supplement"
                            : "Suggested"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              type="button"
              size="lg"
              disabled={!canAnalyze}
              onClick={() => onAnalyze()}
              className="h-11 shrink-0 px-6 font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Stack ({items.length}/{MAX_ITEMS})
                </>
              )}
            </Button>
          </div>

          {/* Active item chips */}
          <div className="flex min-h-[32px] flex-wrap items-center gap-2">
            {items.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                Add at least 2 medications or supplements—or try a sample stack
                below.
              </span>
            ) : (
              items.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 py-1 pl-3 pr-2 text-xs font-medium text-teal-900 dark:border-teal-500/30 dark:bg-teal-950/50 dark:text-teal-200"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    aria-label={`Remove ${item}`}
                    className="rounded-full p-0.5 text-teal-700 transition-colors hover:bg-teal-200/70 dark:text-teal-300 dark:hover:bg-teal-800/70 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))
            )}
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onItemsChange([]);
                  onContextChange([]);
                }}
                className="ml-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Context pills & sample stacks */}
          <div className="flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Context:
              </span>
              {CONTEXT_TAGS.map((tag) => {
                const active = context.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleContext(tag)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950"
                        : "border-border bg-card text-muted-foreground hover:border-slate-400 hover:text-foreground"
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Try sample:
              </span>
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={loading}
                  onClick={() => applyPreset(preset)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-teal-500 hover:bg-teal-50/70 dark:hover:bg-teal-950/40 disabled:opacity-50 cursor-pointer"
                  title={preset.shortDesc}
                >
                  <Badge
                    variant="outline"
                    className="h-4 border-0 px-0 text-[10px] text-teal-700 dark:text-teal-300"
                  >
                    ●
                  </Badge>
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
