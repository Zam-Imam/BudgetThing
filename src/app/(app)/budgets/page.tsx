"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Loader2, Trash2, Edit2 } from "lucide-react";
import type { Category, Budget, Transaction, Profile } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function BudgetsPage() {
  const supabase = createClient();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const startOfMonth = `${currentMonth}-01`;
    const endOfMonth = new Date(
      parseInt(currentMonth.split("-")[0]),
      parseInt(currentMonth.split("-")[1]),
      0
    ).toISOString().split("T")[0];

    const [profileRes, budgetRes, catRes, txnRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("budgets")
        .select("*, category:categories(*)")
        .eq("user_id", user.id)
        .eq("month", currentMonth),
      supabase.from("categories").select("*").eq("user_id", user.id),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .gte("date", startOfMonth)
        .lte("date", endOfMonth),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (budgetRes.data) setBudgets(budgetRes.data);
    if (catRes.data) {
      const uniqueCats = Array.from(new Map(catRes.data.map((c) => [c.name, c])).values());
      setCategories(uniqueCats);
      if (!categoryId && uniqueCats.length > 0) {
        setCategoryId(uniqueCats[0].id);
      }
    }
    if (txnRes.data) setTransactions(txnRes.data);
    setLoading(false);
  }, [supabase, currentMonth, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // fix earlier editingId naming bug (I wrote एडिटिंगId instead of editingId)
    const budgetData = {
      user_id: user.id,
      category_id: categoryId,
      amount: parseFloat(amount),
      month: currentMonth,
    };

    if (editingId) {
      await supabase.from("budgets").update(budgetData).eq("id", editingId);
    } else {
      await supabase.from("budgets").insert(budgetData);
    }

    setAmount("");
    setEditingId(null);
    setDialogOpen(false);
    setSaving(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("budgets").delete().eq("id", id);
    loadData();
  };

  const openEditDialog = (budget: Budget) => {
    setEditingId(budget.id);
    setCategoryId(budget.category_id);
    setAmount(budget.amount.toString());
    setDialogOpen(true);
  };

  const calculateSpent = (catId: string) => {
    return transactions
      .filter((t) => t.category_id === catId)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading budgets...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Monthly Budgets</h1>
          <p className="text-muted-foreground mt-1">Set limits to control spending.</p>
        </div>
        <div className="w-full sm:w-auto flex">
          <Dialog 
            open={dialogOpen} 
            onOpenChange={(open) => {
            if (!open) {
              setEditingId(null);
              setAmount("");
            }
            setDialogOpen(open);
          }}
        >
          <DialogTrigger
            render={
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl" />
            }
          >
            <Plus className="w-4 h-4 mr-2" /> New Limit
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit Budget Limit" : "Set New Budget Limit"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Category</Label>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex items-center gap-2 p-2.5 rounded-xl text-sm border transition-all ${
                        categoryId === cat.id
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "border-border text-muted-foreground hover:border-border/80 hover:bg-accent/50"
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Monthly Limit ({profile?.currency || 'INR'})</Label>
                <Input
                  type="number"
                  placeholder="e.g. 5000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-11 text-lg"
                  min={0}
                />
              </div>

              <Button
                onClick={handleSave}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={saving || !amount || parseFloat(amount) <= 0 || !categoryId}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Limit
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgets.length === 0 ? (
          <div className="col-span-full border-2 border-dashed border-border rounded-xl p-12 text-center text-muted-foreground">
            No budgets created yet. Set a limit to start tracking!
          </div>
        ) : (
          budgets.map((b) => {
            const spent = calculateSpent(b.category_id);
            const rawPct = (spent / b.amount) * 100;
            const pct = isNaN(rawPct) || !isFinite(rawPct) ? 0 : rawPct;
            const over = pct >= 100;
            const warning = pct >= 80 && pct < 100;

            let bgColor = "bg-emerald-600";
            if (over) bgColor = "bg-red-500";
            else if (warning) bgColor = "bg-amber-500";

            return (
              <Card key={b.id} className={`border ${over ? "border-red-500 shadow-sm" : "border-border shadow-sm"} overflow-hidden`}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span className="text-lg">{(b.category as Category)?.emoji || "📦"}</span>
                      {(b.category as Category)?.name || "Unknown"}
                    </CardTitle>
                    <div className="flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity absolute right-4 top-4">
                      <button 
                        onClick={() => openEditDialog(b)}
                        className="p-1.5 text-muted-foreground hover:bg-accent rounded-md"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(b.id)}
                        className="p-1.5 text-muted-foreground hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className={`text-2xl font-bold ${over ? "text-red-600 dark:text-red-500" : "text-foreground"}`}>
                        {formatCurrency(spent, profile?.currency)}
                      </p>
                      <p className="text-sm text-muted-foreground">spent</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">{formatCurrency(b.amount, profile?.currency)}</p>
                      <p className="text-xs text-muted-foreground">limit</p>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <Progress 
                      value={Math.min(pct, 100)} 
                      className={`h-2 ${over ? "bg-red-100" : (warning ? "bg-amber-100" : "bg-emerald-100")}`}
                      indicatorClassName={bgColor}
                    />
                    <div className="flex justify-between text-xs font-medium">
                      <span className={over ? "text-red-600 dark:text-red-400 font-bold" : warning ? "text-amber-600 dark:text-amber-500" : "text-muted-foreground"}>
                        {Math.round(pct)}% {over && "OVER"}
                      </span>
                      <span className="text-muted-foreground">
                        {b.amount - spent > 0 ? `${formatCurrency(b.amount - spent, profile?.currency)} left` : "0 left"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
