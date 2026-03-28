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
import { Plus, Loader2, Trash2, Edit2, Target, Coins } from "lucide-react";
import type { Goal, Profile } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function GoalsPage() {
  const supabase = createClient();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state for Goal
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [emoji, setEmoji] = useState("🎯");
  const [deadline, setDeadline] = useState("");

  // Form state for Adding Funds
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [fundsAmount, setFundsAmount] = useState("");

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [profileRes, goalsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (goalsRes.data) setGoals(goalsRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveGoal = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const goalData = {
      user_id: user.id,
      name,
      target_amount: parseFloat(targetAmount),
      emoji,
      deadline: deadline || null,
    };

    if (editingId) {
      await supabase.from("goals").update(goalData).eq("id", editingId);
    } else {
      await supabase.from("goals").insert(goalData);
    }

    resetForm();
    setDialogOpen(false);
    loadData();
  };

  const handleAddFunds = async () => {
    if (!selectedGoal || !fundsAmount) return;
    setSaving(true);
    
    const amount = parseFloat(fundsAmount);
    const newAmount = selectedGoal.current_amount + amount;

    await supabase.from("goals").update({ current_amount: newAmount }).eq("id", selectedGoal.id);

    setFundsAmount("");
    setSelectedGoal(null);
    setAddFundsOpen(false);
    setSaving(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("goals").delete().eq("id", id);
    loadData();
  };

  const openEditDialog = (goal: Goal) => {
    setEditingId(goal.id);
    setName(goal.name);
    setTargetAmount(goal.target_amount.toString());
    setEmoji(goal.emoji);
    setDeadline(goal.deadline || "");
    setDialogOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setTargetAmount("");
    setEmoji("🎯");
    setDeadline("");
    setSaving(false);
  };

  const EMOJI_OPTIONS = ["🎯", "💻", "✈️", "🚗", "🏠", "🎓", "💍", "🏥"];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-muted-foreground">Loading saving goals...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Savings Goals</h1>
          <p className="text-muted-foreground mt-1">Save up for the things that matter.</p>
        </div>
        <div className="w-full sm:w-auto flex">
          <Dialog 
            open={dialogOpen} 
          onOpenChange={(open) => {
            if (!open) resetForm();
            setDialogOpen(open);
          }}
        >
          <DialogTrigger
            render={
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl" />
            }
          >
            <Plus className="w-4 h-4 mr-2" /> New Goal
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit Savings Goal" : "Create Savings Goal"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Emoji</Label>
                <div className="flex flex-wrap gap-2">
                  {EMOJI_OPTIONS.map((e) => (
                    <button
                      key={e}
                      onClick={() => setEmoji(e)}
                      className={`w-10 h-10 text-xl flex items-center justify-center rounded-xl border transition-all ${
                        emoji === e
                          ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 dark:bg-emerald-950/40"
                          : "border-border hover:bg-accent"
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Goal Name</Label>
                <Input
                  placeholder="e.g. New Laptop"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label>Target Amount ({profile?.currency || 'INR'})</Label>
                <Input
                  type="number"
                  placeholder="e.g. 50000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="h-11 text-lg"
                  min={1}
                />
              </div>

              <div className="space-y-2">
                <Label>Deadline (Optional)</Label>
                <Input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="h-11"
                />
              </div>

              <Button
                onClick={handleSaveGoal}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={saving || !name || !targetAmount || parseFloat(targetAmount) <= 0}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Goal
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Add Funds Dialog */}
      <Dialog open={addFundsOpen} onOpenChange={setAddFundsOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-emerald-500" />
              Add Funds
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground text-center">
              Adding funds to <strong>{selectedGoal?.emoji} {selectedGoal?.name}</strong>
            </p>
            <div className="space-y-2">
              <Label>Amount ({profile?.currency || 'INR'})</Label>
              <Input
                type="number"
                placeholder="e.g. 500"
                value={fundsAmount}
                onChange={(e) => setFundsAmount(e.target.value)}
                className="h-11 text-center text-lg font-bold"
                min={1}
              />
            </div>
            <Button
              onClick={handleAddFunds}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={saving || !fundsAmount || parseFloat(fundsAmount) <= 0}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Confirm Deposit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {goals.length === 0 ? (
           <div className="col-span-full border-2 border-dashed border-border rounded-xl p-12 text-center text-muted-foreground flex flex-col items-center">
            <Target className="w-12 h-12 mb-3 text-muted-foreground/50" />
            <p className="font-medium text-foreground">No goals yet</p>
            <p className="text-sm">Create a goal to start saving for your dreams!</p>
          </div>
        ) : (
          goals.map((g) => {
            const rawPct = (g.current_amount / g.target_amount) * 100;
            const pct = isNaN(rawPct) || !isFinite(rawPct) ? 0 : rawPct;
            const reached = pct >= 100;

            return (
              <Card key={g.id} className={`border ${reached ? "border-emerald-500 shadow-sm" : "border-border shadow-sm"} overflow-hidden relative group`}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <span className="text-2xl bg-accent p-2 rounded-xl">{g.emoji}</span>
                      <div>
                        <p>{g.name}</p>
                        {g.deadline && (
                          <p className="text-xs text-muted-foreground font-normal mt-0.5">
                            Target: {new Date(g.deadline).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                          </p>
                        )}
                      </div>
                    </CardTitle>
                    <div className="flex items-center gap-1 opacity-0 hover:opacity-100 transition-opacity absolute right-4 top-4 bg-card rounded-md shadow-sm border">
                      <button 
                        onClick={() => openEditDialog(g)}
                        className="p-2 text-muted-foreground hover:bg-accent hover:text-foreground rounded-l-md"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-px h-4 bg-border" />
                      <button 
                        onClick={() => handleDelete(g.id)}
                        className="p-2 text-muted-foreground hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-500 rounded-r-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-end mb-1">
                      <span className={`text-xl font-bold ${reached ? "text-emerald-600 dark:text-emerald-500" : "text-foreground"}`}>
                        {formatCurrency(g.current_amount, profile?.currency)}
                      </span>
                      <span className="text-sm text-muted-foreground font-medium">
                        / {formatCurrency(g.target_amount, profile?.currency)}
                      </span>
                    </div>
                    
                    <Progress 
                      value={Math.min(pct, 100)} 
                      className={`h-2.5 ${reached ? "bg-emerald-100" : "bg-accent"}`}
                      indicatorClassName={reached ? "bg-emerald-500" : "bg-primary"}
                    />
                    
                    <div className="flex justify-between text-xs font-medium">
                      <span className={reached ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-muted-foreground"}>
                        {Math.round(pct)}% {reached && "🎉"}
                      </span>
                      {!reached ? (
                         <span className="text-muted-foreground">
                           {formatCurrency(g.target_amount - g.current_amount, profile?.currency)} to go
                         </span>
                      ) : (
                         <span className="text-emerald-600 dark:text-emerald-400 font-bold">Goal Reached!</span>
                      )}
                    </div>
                  </div>

                  <Button 
                    variant={reached ? "outline" : "default"}
                    className={`w-full ${!reached && "bg-emerald-600 hover:bg-emerald-700 text-white"}`}
                    onClick={() => {
                      setSelectedGoal(g);
                      setAddFundsOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" /> Add Funds
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
