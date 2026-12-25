import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold">olmat67</h1>
      <p className="text-lg text-slate-600">
        Платформа подготовки к олимпиадам по математике (1–11 классы) с
        ИИ-репетитором: теория с формулами, задачи с подсказками и разбором
        шагов.
      </p>
      <nav className="flex flex-wrap gap-4">
        <Link
          href="/catalog"
          className="rounded border border-slate-300 px-4 py-2"
        >
          Каталог
        </Link>
        <Link
          href="/login"
          className="rounded bg-slate-900 px-4 py-2 text-white"
        >
          Войти
        </Link>
        <Link
          href="/dashboard"
          className="rounded border border-slate-300 px-4 py-2"
        >
          Личный кабинет
        </Link>
      </nav>
    </main>
  );
}
