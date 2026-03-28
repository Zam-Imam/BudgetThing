"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, ResponsiveContainer, PieChart as RePieChart, Pie, Cell } from "recharts";
import { Wallet, TrendingUp, TrendingDown, Lightbulb, AlertCircle } from "lucide-react";
import type { Profile, Transaction, Category, Budget } from "@/lib/types";
import { getBudgetAdvice } from "@/lib/advice";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  const currentMonth = new Date().toISOString().slice(0, 7);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const startOfMonth = `${currentMonth}-01`;
    const endOfMonth = new Date(
      parseInt(currentMonth.split("-")[0]),
      parseInt(currentMonth.split("-")[1]),
      0
    ).toISOString().split("T")[0];

    const [profileRes, txnRes, catRes, budgetRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("transactions")
        .select("*, category:categories(*)")
        .eq("user_id", user.id)
        .gte("date", startOfMonth)
        .lte("date", endOfMonth)
        .order("date", { ascending: false }),
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase
        .from("budgets")
        .select("*, category:categories(*)")
        .eq("user_id", user.id)
        .eq("month", currentMonth),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (txnRes.data) setTransactions(txnRes.data);
    if (catRes.data) {
      const uniqueCats = Array.from(new Map(catRes.data.map((c) => [c.name, c])).values());
      setCategories(uniqueCats);
    }
    if (budgetRes.data) setBudgets(budgetRes.data);
    setLoading(false);
  }, [supabase, currentMonth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const leftToSpend = profile?.monthly_income ? profile.monthly_income - totalExpenses : 0; // Corrected moneyOut to totalExpenses

  // Calculate Over Budget Categories
  const categoryExpenses = useMemo(() => {
    const expenses: Record<string, number> = {};
    transactions.forEach(t => {
      if (t.type === "expense") {
        expenses[t.category_id] = (expenses[t.category_id] || 0) + t.amount;
      }
    });
    return expenses;
  }, [transactions]);

  const overBudgetAdvice = useMemo(() => {
    for (const budget of budgets) {
      const spent = categoryExpenses[budget.category_id] || 0;
      if (spent > budget.amount) {
        const cat = categories.find(c => c.id === budget.category_id);
        if (cat) {
          return {
            categoryName: cat.name,
            amountOver: spent - budget.amount,
            tip: getBudgetAdvice(cat.name, spent - budget.amount)
          };
        }
      }
    }
    return null;
  }, [budgets, categoryExpenses, categories]);

  // Category spending for pie chart
  const categorySpending = categories
    .map((cat) => {
      const spent = transactions
        .filter((t) => t.type === "expense" && t.category_id === cat.id)
        .reduce((s, t) => s + t.amount, 0);
      return { name: `${cat.emoji} ${cat.name}`, value: spent, color: cat.color };
    })
    .filter((c) => c.value > 0);

  // Budget alerts
  const budgetAlerts = budgets
    .map((b) => {
      const spent = transactions
        .filter((t) => t.type === "expense" && t.category_id === b.category_id)
        .reduce((s, t) => s + t.amount, 0);
      const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
      return {
        ...b,
        spent,
        pct,
        catName: b.category
          ? `${(b.category as Category).emoji} ${(b.category as Category).name}`
          : "Unknown",
      };
    })
    .filter((b) => b.pct >= 80);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-gray-400">Loading your dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Hey{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}! 👋
        </h1>
        <p className="text-muted-foreground mt-1">Here&apos;s your money snapshot for this month.</p>
      </div>

      {overBudgetAdvice && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20 dark:border-orange-900 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-orange-800 dark:text-orange-400 text-base flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Budget Alert: {overBudgetAdvice.categoryName}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-3 text-orange-900 dark:text-orange-200 text-sm">
              <Lightbulb className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{overBudgetAdvice.tip}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm bg-emerald-50 dark:bg-emerald-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-emerald-700 font-medium">Money In</p>
                <p className="text-2xl font-bold text-emerald-800">
                  {formatCurrency(totalIncome + (profile?.monthly_income || 0), profile?.currency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-red-50 dark:bg-red-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-red-700 font-medium">Money Out</p>
                <p className="text-2xl font-bold text-red-800">
                  {formatCurrency(totalExpenses, profile?.currency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-blue-50 dark:bg-blue-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <Wallet className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-blue-700 font-medium">Left to Spend</p>
                <p className={`text-2xl font-bold ${leftToSpend >= 0 ? "text-blue-800" : "text-red-800"}`}>
                  {formatCurrency(leftToSpend, profile?.currency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Budget alerts */}
      {budgetAlerts.length > 0 && (
        <Card className="border-0 shadow-sm bg-amber-50 border-amber-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-amber-800">
              <AlertCircle className="w-4 h-4" />
              Heads up! Some budgets are getting tight
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {budgetAlerts.map((b) => (
              <div key={b.id} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-amber-900 font-medium">{b.catName}</span>
                  <span className="text-amber-700">
                    {formatCurrency(b.spent, profile?.currency)} / {formatCurrency(b.amount, profile?.currency)}{" "}
                    ({Math.round(b.pct)}%)
                  </span>
                </div>
                <Progress
                  value={Math.min(b.pct, 100)}
                  className="h-2 bg-amber-200"
                />
                {b.pct >= 100 && (
                  <p className="text-xs text-red-600 font-medium">
                    ⚠️ You&apos;ve gone over this budget!
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Where your money went</CardTitle>
          </CardHeader>
          <CardContent>
            {categorySpending.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                No expenses yet this month. Start tracking!
              </p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={categorySpending}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {categorySpending.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      formatter={(value: any) => formatCurrency(Number(value || 0), profile?.currency)}
                    />
                  </RePieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 justify-center -mt-2">
                  {categorySpending.map((c, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      {c.name}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent transactions */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Recent transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                No transactions yet. Go add some!
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.slice(0, 7).map((t) => (
                  <div key={t.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">
                        {(t.category as Category)?.emoji || "📦"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {t.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(t.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-semibold ${
                        t.type === "income"
                          ? "text-emerald-600"
                          : "text-red-500"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount, profile?.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
