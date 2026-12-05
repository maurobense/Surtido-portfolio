import LoginForm from "../../components/LoginForm";
import Canasto from "../../components/design/Canasto";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-4">
      <section className="w-full max-w-sm rounded-lg border border-stone-200 bg-surface p-7 shadow-md">
        <div className="mb-6 flex items-center gap-3">
          <Canasto variant="happy" size="sm" />
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink">Surtido</h1>
            <p className="text-sm font-medium text-stone-600">Compras y comidas del mes, sin planilla.</p>
          </div>
        </div>
        <LoginForm />
      </section>
    </main>
  );
}
