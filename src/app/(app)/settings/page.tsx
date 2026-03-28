"use client";

import { useTheme } from "next-themes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Moon, Sun, MonitorSmartphone, Banknote, Loader2 } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [savingCurrency, setSavingCurrency] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => setMounted(true), []);

  const loadProfile = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    if (data) setProfile(data);
  }, [supabase]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const updateCurrency = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCurrency = e.target.value;
    if (!profile) return;
    setSavingCurrency(true);
    await supabase.from("profiles").update({ currency: newCurrency }).eq("id", profile.id);
    setProfile({ ...profile, currency: newCurrency });
    setSavingCurrency(false);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your app preferences.</p>
      </div>

      <Card className="border shadow-sm">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <MonitorSmartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Appearance & Preferences
          </CardTitle>
          <CardDescription>Customize how BudgetThing works for you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base text-foreground">Dark Mode</Label>
              <p className="text-sm text-muted-foreground w-[80%]">
                Switch between light and dark themes. Note: &quot;System&quot; preference will be overridden when toggling this.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-muted-foreground" />
              <Switch
                checked={theme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              />
              <Moon className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
          
          <div className="flex items-center justify-between border-t pt-6">
            <div className="space-y-0.5">
              <Label className="text-base text-foreground flex items-center gap-2">
                <Banknote className="w-4 h-4" /> Default Currency
              </Label>
              <p className="text-sm text-muted-foreground w-[80%]">
                Choose the currency symbol used across your dashboard and logs.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {savingCurrency && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
              <select
                disabled={!profile || savingCurrency}
                value={profile?.currency || "INR"}
                onChange={updateCurrency}
                className="h-9 w-24 rounded-md border border-input bg-transparent dark:bg-card px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="INR" className="bg-background text-foreground">₹ INR</option>
                <option value="USD" className="bg-background text-foreground">$ USD</option>
                <option value="EUR" className="bg-background text-foreground">€ EUR</option>
                <option value="GBP" className="bg-background text-foreground">£ GBP</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
