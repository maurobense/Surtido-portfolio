import RegisterForm from "../../components/RegisterForm";
import Canasto from "../../components/design/Canasto";

export default function RegistroPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-8">
      <section className="w-full max-w-sm rounded-lg border border-stone-200 bg-surface p-7 shadow-md">
        <div className="mb-6 flex items-center gap-3">
          <Canasto variant="happy" size="sm" />
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink">Crear cuenta</h1>
            <p className="text-sm font-medium text-stone-600">Tu surtido, inventario e historial por separado.</p>
          </div>
        </div>
        <RegisterForm />
      </section>
    </main>
  );
}
