-- =============================================
-- BudgetBuddy – Advanced Features Migration
-- Run this in the Supabase SQL Editor
-- =============================================

-- 1. Add currency support to Profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS currency text DEFAULT 'INR';

-- 2. Add recurring flag to Transactions
ALTER TABLE public.transactions
ADD COLUMN IF NOT EXISTS is_recurring boolean DEFAULT false;

-- 3. Create Goals table
CREATE TABLE IF NOT EXISTS public.goals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  target_amount numeric NOT NULL CHECK (target_amount > 0),
  current_amount numeric DEFAULT 0 CHECK (current_amount >= 0),
  deadline date,
  emoji text DEFAULT '🎯',
  color text DEFAULT '#3b82f6',
  created_at timestamptz DEFAULT now()
);

-- 4. Set up Row Level Security for Goals
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own goals"
  ON public.goals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own goals"
  ON public.goals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals"
  ON public.goals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals"
  ON public.goals FOR DELETE
  USING (auth.uid() = user_id);

-- Check if everything went smoothly:
-- You should see success messages for the ALTER TABLE and CREATE TABLE commands.
