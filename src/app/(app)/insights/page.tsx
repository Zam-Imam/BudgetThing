"use client";

import { useEffect, useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { BrainCircuit, CalendarDays, Flame, Repeat, ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { Transaction, Profile } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function InsightsPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    async function fetchInsights() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

      const [profileRes, txnRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .gte("date", firstDay)
          .lte("date", lastDay)
      ]);

      if (profileRes.data) setProfile(profileRes.data);
      if (txnRes.data) setTransactions(txnRes.data);
      setLoading(false);
    }
    fetchInsights();
  }, [supabase]);

  // Compute daily spending totals
  const dailyTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    transactions.filter(t => t.type === "expense").forEach((t) => {
      totals[t.date] = (totals[t.date] || 0) + t.amount;
    });
    return totals;
  }, [transactions]);

  // Find max spending day
  const maxSpendDayStr = useMemo(() => {
    if (Object.keys(dailyTotals).length === 0) return null;
    return Object.keys(dailyTotals).reduce((a, b) => dailyTotals[a] > dailyTotals[b] ? a : b);
  }, [dailyTotals]);

  // Safe Date to ISO String (ignoring timezone offsets)
  const toLocalIso = (date: Date) => {
    const offset = date.getTimezoneOffset();
    const d = new Date(date.getTime() - (offset * 60 * 1000));
    return d.toISOString().split('T')[0];
  };

  // Calendar Modifiers
  const modifiers = {
    hasExpense: (date: Date) => {
      const dateStr = toLocalIso(date);
      const isMax = dateStr === maxSpendDayStr;
      const isRecurring = transactions.some(t => t.date === dateStr && t.is_recurring);
      return !!dailyTotals[dateStr] && !isMax && !isRecurring;
    },
    maxExpense: (date: Date) => {
      const dateStr = toLocalIso(date);
      const isRecurring = transactions.some(t => t.date === dateStr && t.is_recurring);
      return dateStr === maxSpendDayStr && !isRecurring;
    },
    recurringExpense: (date: Date) => {
      const dateStr = toLocalIso(date);
      return transactions.some(t => t.date === dateStr && t.type === "expense" && t.is_recurring);
    },
    recurringIncome: (date: Date) => {
      const dateStr = toLocalIso(date);
      return transactions.some(t => t.date === dateStr && t.type === "income" && t.is_recurring);
    }
  };

  // Explicit CSS overrides for calendar tiles
  const modifiersStyles = {
    hasExpense: { backgroundColor: "#d1fae5", color: "#065f46", fontWeight: "bold" },
    maxExpense: { backgroundColor: "#fee2e2", color: "#b91c1c", border: "2px solid #ef4444", fontWeight: "bold" },
    recurringExpense: { backgroundColor: "#ef4444", color: "white", fontWeight: "bold" },
    recurringIncome: { backgroundColor: "#10b981", color: "white", fontWeight: "bold" }
  };

  const selectedDayTransactions = useMemo(() => {
    if (!selectedDate) return [];
    const dateStr = toLocalIso(selectedDate);
    return transactions.filter(t => t.date === dateStr);
  }, [selectedDate, transactions]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading AI Insights...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <BrainCircuit className="w-6 h-6 text-emerald-600" />
          AI Insights
        </h1>
        <p className="text-muted-foreground mt-1">
          Discover patterns and see when you spend the most.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-start">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-emerald-600" />
              Spending Calendar
            </CardTitle>
            <CardDescription>
              Click on a day to view its transactions. <span className="font-semibold text-red-500">Red</span> and <span className="font-semibold text-emerald-500">Green</span> days are recurring expenses and recurring income respectively.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center flex-col items-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-xl border p-4 bg-card shadow-sm"
              modifiers={modifiers}
              modifiersStyles={modifiersStyles}
            />

            {maxSpendDayStr && (
              <div className="mt-6 flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200 rounded-xl max-w-sm w-full">
                <Flame className="w-5 h-5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Peak Spending Day!</p>
                  <p className="text-xs opacity-90 mt-1">
                    On {new Date(maxSpendDayStr).toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric' })},
                    you spent a total of {formatCurrency(dailyTotals[maxSpendDayStr], profile?.currency)}!
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Selected Day View */}
        <Card className="border-0 shadow-sm bg-card min-h-[400px]">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base">
              {selectedDate ? selectedDate.toLocaleDateString("en-US", { weekday: 'long', month: 'long', day: 'numeric' }) : "Select a day"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {selectedDayTransactions.length === 0 ? (
              <div className="text-center text-muted-foreground py-12 flex flex-col items-center">
                <CalendarDays className="w-10 h-10 mb-2 opacity-20" />
                <p className="text-sm">No activity on this date.</p>
              </div>
            ) : (
              selectedDayTransactions.map((t) => (
                <div key={t.id} className="flex justify-between items-center p-3 rounded-xl border bg-background group">
                  <div>
                    <div className="flex items-center gap-2">
                      {t.type === "income" ? (
                        <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-red-500" />
                      )}
                      <span className="font-medium text-sm text-foreground">{t.description}</span>
                      {t.is_recurring && (
                        <span className="inline-flex items-center text-[10px] font-medium bg-emerald-100/50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 px-1.5 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/50">
                          <Repeat className="w-3 h-3 mr-1" /> Monthly
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`text-sm font-semibold ${t.type === "income" ? "text-emerald-600" : "text-red-500"}`}>
                    {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount, profile?.currency)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
