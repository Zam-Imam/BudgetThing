# 🚀 BudgetThing: AI-Powered Personal Finance Tracker

BudgetThing is a smart, modern, and privacy-first personal finance application built with **Next.js** and **Supabase**. It helps users track income, expenses, budgets, and financial goals seamlessly. A standout feature is the **100% Offline AI Receipt Scanner**, which automatically extracts transaction details directly from photos without sending data to any external server.

---

## 👨‍💻 Team Members
Meet the team behind BudgetThing:

* **Team Leader:** Ali Mohammad Imam (Roll No: 2430077)
* **Member:** Siddharth Patel (Roll No: 2430126)
* **Member:** Shoveet Kumar Behera (Roll No: 2430122)
* **Member:** Rohit Mishra (Roll No: 2430184)

---

## ✨ Key Features
* **Smart Dashboard:** Visual insights into your monthly spending, income flow, and budget utilization using interactive Recharts.
* **Offline Receipt Scanner:** Built-in computer vision using `Tesseract.js` that scans receipts locally on your device to automatically extract amount, date, description, and suggested categories. Zero API keys, zero rate limits, and zero privacy concerns.
* **Budget Tracking:** Create granular budgets for different categories (Food, Transport, etc.) and track your limits with animated progress bars.
* **Goal Setting:** Save up for a vacation, a new laptop, or an emergency fund with dedicated financial goals and progress tracking.
* **Responsive & Premium UI:** A beautifully crafted interface using Tailwind CSS, Shadcn UI, and Framer Motion for micro-animations. Fully responsive for mobile and desktop.
* **Secure Authentication:** User accounts and robust data protection powered by Supabase Auth and Row Level Security (RLS).
* **CSV Exports:** Export your transaction history with a single click.

---

## 🛠 Tech Stack
* **Frontend:** Next.js 14 (App Router), React, TypeScript
* **Styling & UI:** Tailwind CSS, Shadcn UI, Lucide Icons, Recharts
* **Backend & Database:** Supabase (PostgreSQL), Next.js API Routes
* **Machine Learning / OCR:** Tesseract.js (WebAssembly, 100% Client-Side)

---

## ⚙️ How to Run Locally (Instructions for Judges)

Follow these steps to run the application on your local machine:

### 1. Prerequisites
* **Node.js**: v18.0.0 or higher
* **npm**: v9.0.0 or higher
* **Git**

### 2. Setup the Project
Clone the repository and install dependencies:
```bash
# Clone the repository
git clone <your-repo-url>
cd budgeting-app

# Install dependencies
npm install
```

### 3. Environment Variables
You need a Supabase project to run the database. (If a live URL was provided to the judges, please skip this, or use the provided `.env.local` variables).

Create a `.env.local` file in the root directory:
```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```
> *Note: The AI Receipt Scanner runs completely locally in the browser, so no Google Cloud or Gemini API keys are required!*

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to see the application in action.

---

## 🚀 Future Scopes

While BudgetThing currently provides a world-class web experience, personal finance is inherently mobile. Our roadmap includes expanding into the mobile ecosystem:

1. **Native Android & iOS Applications:**
   * Rebuilding the frontend using **React Native / Expo** to provide a seamless App Store and Google Play experience.
   * Leveraging native device capabilities for faster camera access (for the receipt scanner) and push notifications (for budget limit warnings).
2. **Bank Sync Integration:**
   * Connecting directly to bank accounts via the Account Aggregator framework (or Plaid for international) for automated transaction syncing.
3. **Advanced AI Insights:**
   * Integrating LLMs to provide personalized weekly financial reports, savings advice, and anomaly detection in spending behavior.
4. **Subscription Management:**
   * Automatically detecting recurring expenses and alerting the user of upcoming renewal dates or price hikes.
