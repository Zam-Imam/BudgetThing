export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  monthly_income: number;
  onboarded: boolean;
  currency: string;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  emoji: string;
  color: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  description: string;
  type: "income" | "expense";
  date: string;
  is_recurring: boolean;
  created_at: string;
  category?: Category;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  month: string; // YYYY-MM
  created_at: string;
  category?: Category;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  emoji: string;
  color: string;
  created_at: string;
}

export const DEFAULT_CATEGORIES = [
  { name: "Food & Drinks", emoji: "🍔", color: "#f97316" },
  { name: "Transport", emoji: "🚌", color: "#3b82f6" },
  { name: "Shopping", emoji: "🛍️", color: "#ec4899" },
  { name: "Bills & Utilities", emoji: "💡", color: "#eab308" },
  { name: "Entertainment", emoji: "🎮", color: "#8b5cf6" },
  { name: "Health", emoji: "💊", color: "#22c55e" },
  { name: "Education", emoji: "📚", color: "#06b6d4" },
  { name: "Other", emoji: "📦", color: "#6b7280" },
];

