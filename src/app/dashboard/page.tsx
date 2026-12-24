import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, grade, role")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-16">
      <h1 className="text-3xl font-bold">Личный кабинет</h1>
      <p>Email: {user.email}</p>
      <p>Класс: {profile?.grade ?? "не указан"}</p>
      <p className="text-slate-500">
        Прогресс решённых задач, уровни и серия дней (streak) появятся на
        следующем этапе.
      </p>
    </main>
  );
}
