import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, PiggyBank, BarChart3, Shield, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl opacity-40" />
        <div className="absolute top-1/2 -left-40 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl opacity-40" />
        <div className="absolute -bottom-20 right-1/3 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl opacity-40" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between max-w-6xl mx-auto px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center">
            <PiggyBank className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-foreground">BudgetThing</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">Log in</Button>
          </Link>
          <Link href="/signup">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-20 pb-32 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-600 px-4 py-1.5 rounded-full text-sm font-medium mb-8 backdrop-blur-sm">
          <Sparkles className="w-4 h-4" />
          Built for beginners. Zero jargon.
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-foreground leading-tight mb-6 tracking-tight">
          Money made{" "}
          <span className="bg-gradient-to-r from-emerald-500 to-cyan-500 bg-clip-text text-transparent">
            simple
          </span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
          Track what you earn, what you spend, and what&apos;s left — all in plain English.
          No spreadsheets, no finance degree required.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/signup">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-8 h-12 text-base shadow-lg shadow-emerald-200">
              Start budgeting free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        {/* Feature cards */}
        <div className="grid md:grid-cols-3 gap-6 mt-24 text-left">
          {[
            {
              icon: PiggyBank,
              title: "Know what's left",
              desc: "See your Money In, Money Out, and Left to Spend in seconds.",
              color: "bg-emerald-500/10 text-emerald-600",
            },
            {
              icon: BarChart3,
              title: "Visual breakdowns",
              desc: "Colorful charts show exactly where your money goes each month.",
              color: "bg-cyan-500/10 text-cyan-600",
            },
            {
              icon: Shield,
              title: "Friendly alerts",
              desc: "Get a heads-up before you overspend — no scary warnings.",
              color: "bg-amber-500/10 text-amber-600",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-card/70 backdrop-blur-sm rounded-2xl p-6 border border-border/50 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className={`w-12 h-12 ${f.color} rounded-xl flex items-center justify-center mb-4`}>
                <f.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 text-center text-sm text-muted-foreground py-8 border-t border-border/50">
        Built with ❤️ for the MLSA Hackathon 2026
      </footer>
    </div>
  );
}
