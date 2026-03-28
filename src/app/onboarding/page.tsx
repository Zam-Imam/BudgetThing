"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { DEFAULT_CATEGORIES } from "@/lib/types";
import { ArrowRight, Loader2, PartyPopper, DollarSign } from "lucide-react";

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleFinish = async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    // Upsert profile with income
    await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || null,
      monthly_income: parseFloat(monthlyIncome) || 0,
      onboarded: true,
    });

    // Insert default categories
    const cats = DEFAULT_CATEGORIES.map((c) => ({
      user_id: user.id,
      name: c.name,
      emoji: c.emoji,
      color: c.color,
    }));
    await supabase.from("categories").insert(cats);

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-200/30 rounded-full blur-3xl" />
      </div>

      <Card className="w-full max-w-md relative z-10 shadow-xl border-0 bg-white/80 backdrop-blur-sm">
        {step === 1 && (
          <>
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-2">
                <PartyPopper className="w-8 h-8 text-emerald-600" />
              </div>
              <CardTitle className="text-2xl font-bold">Welcome aboard! 🎉</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                Let&apos;s get you set up in under a minute. We&apos;ll create some spending
                categories for you and ask one simple question.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 mb-6">
                <p className="text-sm font-medium text-gray-700">
                  We&apos;ll create these categories for you:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <div
                      key={c.name}
                      className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg p-2.5"
                    >
                      <span>{c.emoji}</span>
                      <span className="text-gray-700">{c.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                onClick={() => setStep(2)}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Looks good! <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </>
        )}

        {step === 2 && (
          <>
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-2">
                <DollarSign className="w-8 h-8 text-emerald-600" />
              </div>
              <CardTitle className="text-2xl font-bold">One quick question</CardTitle>
              <CardDescription className="text-base leading-relaxed">
                How much money do you bring in each month? This helps us
                calculate what&apos;s &quot;left to spend.&quot; You can change this later!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="income">Monthly income (₹ / $ / any amount)</Label>
                  <Input
                    id="income"
                    type="number"
                    placeholder="e.g. 30000"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="h-11 text-lg"
                    min={0}
                  />
                  <p className="text-xs text-muted-foreground">
                    Tip: Include salary, allowance, freelance — any money coming in.
                  </p>
                </div>
                <Button
                  onClick={handleFinish}
                  className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={loading || !monthlyIncome}
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Finish Setup & Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
