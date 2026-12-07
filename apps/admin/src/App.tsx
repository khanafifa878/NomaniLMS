import { Button } from "@/components/ui/button";

export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-8 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <span className="inline-block size-2 rounded-full bg-gold" />
          Nomani Institute
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin dashboard</h1>
        <p className="text-muted-foreground">
          Setup check: if the green button below and this card look right, the foundation works.
        </p>
        <div className="flex gap-3">
          <Button>Primary</Button>
          <Button variant="outline">Outline</Button>
        </div>
      </div>
    </main>
  );
}
