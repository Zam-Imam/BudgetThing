"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Loader2, Trash2, Repeat, Download, Camera, Upload, X, CheckCircle2, AlertCircle, ScanLine } from "lucide-react";
import type { Category, Transaction, Profile } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function TransactionsPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Receipt scanner state
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [type, setType] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [isRecurring, setIsRecurring] = useState(false);

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [profileRes, txnRes, catRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("transactions")
        .select("*, category:categories(*)")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(50),
      supabase.from("categories").select("*").eq("user_id", user.id),
    ]);

    if (profileRes.data) setProfile(profileRes.data);
    if (txnRes.data) setTransactions(txnRes.data);
    if (catRes.data && catRes.data.length > 0) {
      const uniqueCats = Array.from(new Map(catRes.data.map((c) => [c.name, c])).values());
      setCategories(uniqueCats);
      if (!categoryId) setCategoryId(uniqueCats[0].id);
    } else if (catRes.data && catRes.data.length === 0) {
      // Auto-create default categories if missing
      const { DEFAULT_CATEGORIES } = await import("@/lib/types");
      const cats = DEFAULT_CATEGORIES.map((c) => ({
        user_id: user.id,
        name: c.name,
        emoji: c.emoji,
        color: c.color,
      }));
      await supabase.from("categories").insert(cats);
      
      const newCatRes = await supabase.from("categories").select("*").eq("user_id", user.id);
      if (newCatRes.data && newCatRes.data.length > 0) {
        setCategories(newCatRes.data);
        if (!categoryId) setCategoryId(newCatRes.data[0].id);
      }
    }
    setLoading(false);
  }, [supabase, categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("transactions").insert({
      user_id: user.id,
      category_id: type === "expense" ? categoryId : null,
      amount: parseFloat(amount),
      description,
      type,
      date,
      is_recurring: isRecurring,
    });

    setAmount("");
    setDescription("");
    setDate(new Date().toISOString().split("T")[0]);
    setIsRecurring(false);
    setDialogOpen(false);
    setSaving(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("transactions").delete().eq("id", id);
    loadData();
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) return;
    
    // Create headers
    const headers = ["Date", "Description", "Category", "Type", "Amount", "Recurring"];
    
    // Create rows
    const rows = transactions.map(t => [
      new Date(t.date).toLocaleDateString(),
      `"${t.description.replace(/"/g, '""')}"`, // escape quotes
      (t.category as Category)?.name || "Uncategorized",
      t.type,
      t.amount,
      t.is_recurring ? "Yes" : "No"
    ].join(","));
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `budgetthing_transactions_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ─── Receipt Scanner ───────────────────────────────────────────────

  const compressImage = (dataUrl: string, maxWidth = 1200, quality = 0.7): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = dataUrl;
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setScanError("Please select an image file.");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setScanError("Image is too large. Please use an image under 10MB.");
      return;
    }

    setScanError(null);
    setScanSuccess(false);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const raw = reader.result as string;
      const compressed = await compressImage(raw);
      setScanPreview(compressed);
    };
    reader.readAsDataURL(file);
  };

  const handleScanReceipt = async () => {
    if (!scanPreview) return;

    setScanning(true);
    setScanError(null);
    setScanSuccess(false);

    try {
      const Tesseract = (await import("tesseract.js")).default;
      const result = await Tesseract.recognize(scanPreview, "eng");
      const text = result.data.text;
      
      const { parseReceipt } = await import("@/lib/receipt-parser");
      const data = parseReceipt(text);

      // Pre-fill the Add Transaction form
      setType("expense");

      if (data.amount) {
        setAmount(data.amount.toString());
      }
      if (data.date) {
        setDate(data.date);
      }
      if (data.description) {
        setDescription(data.description);
      }
      if (data.suggestedCategory && categories.length > 0) {
        const matchedCat = categories.find(
          (c) => c.name.toLowerCase() === data.suggestedCategory?.toLowerCase()
        );
        if (matchedCat) {
          setCategoryId(matchedCat.id);
        }
      }

      setScanSuccess(true);
      setScanning(false);

      // After a brief moment showing success, close scan dialog and open add dialog
      setTimeout(() => {
        setScanDialogOpen(false);
        setScanPreview(null);
        setScanSuccess(false);
        setDialogOpen(true);
      }, 1200);
    } catch (err) {
      console.error(err);
      setScanError("Failed to extract details. Please try a clearer photo.");
      setScanning(false);
    }
  };

  const resetScanDialog = () => {
    setScanPreview(null);
    setScanError(null);
    setScanSuccess(false);
    setScanning(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-gray-400">Loading transactions...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
          <p className="text-muted-foreground mt-1">Track money coming in and going out.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button 
            variant="outline" 
            onClick={handleExportCSV}
            className="rounded-xl border-dashed"
            disabled={transactions.length === 0}
          >
            <Download className="w-4 h-4 mr-2" /> Export
          </Button>

          {/* ── Scan Receipt Button ── */}
          <Dialog 
            open={scanDialogOpen} 
            onOpenChange={(open) => {
              setScanDialogOpen(open);
              if (!open) resetScanDialog();
            }}
          >
            <DialogTrigger
              render={
                <Button className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl" />
              }
            >
              <Camera className="w-4 h-4 mr-2" /> Scan
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ScanLine className="w-5 h-5 text-violet-600" />
                  Scan Receipt
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-2">
                <p className="text-sm text-muted-foreground">
                  Upload or capture a photo of your receipt. We&apos;ll extract the amount, date, and category automatically.
                </p>

                {/* File input area */}
                {!scanPreview ? (
                  <label
                    htmlFor="receipt-upload"
                    className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-violet-200 dark:border-violet-800 rounded-2xl cursor-pointer hover:bg-violet-50/50 dark:hover:bg-violet-950/20 transition-colors"
                  >
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <div className="w-14 h-14 rounded-2xl bg-violet-100 dark:bg-violet-950/40 flex items-center justify-center">
                        <Upload className="w-7 h-7 text-violet-600" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium text-foreground">
                          Tap to upload or take photo
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          JPG, PNG, HEIC — max 10MB
                        </p>
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      id="receipt-upload"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="relative">
                    {/* Image preview */}
                    <div className="relative rounded-2xl overflow-hidden border bg-accent">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={scanPreview}
                        alt="Receipt preview"
                        className="w-full max-h-64 object-contain"
                      />
                      {scanning && (
                        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full border-4 border-violet-200 border-t-violet-600 animate-spin" />
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-medium text-foreground">Scanning receipt...</p>
                            <p className="text-xs text-muted-foreground mt-1">Extracting details with AI</p>
                          </div>
                        </div>
                      )}
                      {scanSuccess && (
                        <div className="absolute inset-0 bg-emerald-500/10 backdrop-blur-sm flex flex-col items-center justify-center gap-3 animate-in fade-in duration-300">
                          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                          </div>
                          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                            Receipt scanned successfully!
                          </p>
                        </div>
                      )}
                    </div>
                    {/* Remove image button */}
                    {!scanning && !scanSuccess && (
                      <button
                        onClick={() => {
                          setScanPreview(null);
                          setScanError(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm border flex items-center justify-center hover:bg-background transition-colors"
                      >
                        <X className="w-4 h-4 text-muted-foreground" />
                      </button>
                    )}
                  </div>
                )}

                {/* Error message */}
                {scanError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>{scanError}</p>
                  </div>
                )}

                {/* Scan button */}
                {scanPreview && !scanning && !scanSuccess && (
                  <Button
                    onClick={handleScanReceipt}
                    className="w-full h-11 bg-violet-600 hover:bg-violet-700 text-white"
                  >
                    <ScanLine className="w-4 h-4 mr-2" />
                    Extract Details
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {/* ── Add Transaction Button ── */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl" />
              }
            >
              <Plus className="w-4 h-4 mr-2" /> Add
            </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Transaction</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              {/* Type toggle */}
              <div className="flex rounded-xl overflow-hidden border">
                <button
                  onClick={() => setType("expense")}
                  className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                    type === "expense"
                      ? "bg-red-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  💸 Expense
                </button>
                <button
                  onClick={() => setType("income")}
                  className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                    type === "income"
                      ? "bg-emerald-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  💰 Income
                </button>
              </div>

              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  placeholder="e.g. 250"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-11 text-lg"
                  min={0}
                />
              </div>

              <div className="space-y-2">
                <Label>{type === "expense" ? "What was it for?" : "Source"}</Label>
                <Input
                  placeholder={type === "expense" ? "e.g. Lunch with friends" : "e.g. Monthly Salary"}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="h-11"
                />
              </div>

              {type === "expense" && (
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
              )}

              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="flex items-center justify-between bg-accent p-3 rounded-xl border">
                <div className="space-y-0.5">
                  <Label>Monthly Recurring?</Label>
                  <p className="text-xs text-muted-foreground">This transaction repeats every month.</p>
                </div>
                <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
              </div>

              <Button
                onClick={handleAdd}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={saving || !amount || !description || (type === "expense" && !categoryId)}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Transaction
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Transaction list */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">This month&apos;s transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-12">
              No transactions yet. Tap &quot;Add&quot; to record your first one!
            </p>
          ) : (
            <div className="space-y-2">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-accent transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                      style={{
                        backgroundColor:
                          ((t.category as Category)?.color || "#6b7280") + "20",
                      }}
                    >
                      {(t.category as Category)?.emoji || "📦"}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground flex items-center gap-2">
                        {t.description}
                        {t.is_recurring && (
                          <span className="inline-flex items-center text-[10px] font-medium bg-emerald-100/50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 px-1.5 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/50">
                            <Repeat className="w-3 h-3 mr-1" />
                            Monthly
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {(t.category as Category)?.name || "Uncategorized"} ·{" "}
                        {new Date(t.date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-semibold ${
                        t.type === "income" ? "text-emerald-600" : "text-red-500"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}{formatCurrency(t.amount, profile?.currency)}
                    </span>
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="text-muted-foreground/50 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
