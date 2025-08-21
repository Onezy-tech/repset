// app/gym/[gymId]/me/dashboard/page.tsx
import React from "react";
import { getServerAuthSession, getUserByClerkId } from "@/lib/auth";
import {
  Activity, Flame, Trophy, Users as UsersIcon, PlayCircle,
  Clock, CheckCircle2, Zap, StretchHorizontal, Dumbbell
} from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";

/* ---------- Color helpers ---------- */
const tone = {
  blue:   "bg-blue-600",
  orange: "bg-orange-500",
  green:  "bg-emerald-600",
  purple: "bg-violet-600",
  rose:   "bg-rose-600",
  amber:  "bg-amber-500",
  gray:   "bg-zinc-400",
} as const;

const soft = {
  blue:   "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  green:  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  purple: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  rose:   "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  amber:  "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  gray:   "bg-zinc-100 text-zinc-700 dark:bg-zinc-500/15 dark:text-zinc-300",
} as const;

/* ---------- Shared UI tokens ---------- */
const CARD  = "rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950";
const CELL  = "rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950";
const TRACK = "h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800";

/* ---------- Dummy data ---------- */
const stats = [
  { label: "Workouts This Month", value: "18",    delta: "+3 from last month", color: "purple", icon: UsersIcon },
  { label: "Calories Burned",     value: "12,450", delta: "+1,200 this week",  color: "orange", icon: Flame },
  { label: "Current Streak",      value: "7 days", delta: "Personal best!",    color: "green",  icon: Trophy },
  { label: "Classes Attended",    value: "24",     delta: "+6 this month",     color: "blue",   icon: Activity },
] as const;

const recentWorkouts = [
  { title: "Upper Body Strength", category: "Strength Training", meta: "8 exercises • 45 min • 320 cal", date: "2024-02-10", color: "rose"   },
  { title: "HIIT Cardio Blast",   category: "HIIT",              meta: "6 exercises • 30 min • 285 cal", date: "2024-02-09", color: "orange" },
  { title: "Leg Day Power",       category: "Strength Training", meta: "10 exercises • 50 min • 410 cal", date: "2024-02-08", color: "purple" },
  { title: "Yoga Flow",           category: "Flexibility",       meta: "12 exercises • 40 min • 180 cal", date: "2024-02-07", color: "green"  },
] as const;

const quickWorkouts = [
  { title: "15‑Min HIIT",      tag: "Beginner",     tagColor: "blue",   meta: ["15 min", "180 cal", "6 exercises"],  Icon: Zap },
  { title: "Morning Stretch",  tag: "Easy",         tagColor: "green",  meta: ["10 min", "50 cal", "8 exercises"],   Icon: StretchHorizontal },
  { title: "Core Blast",       tag: "Intermediate", tagColor: "amber",  meta: ["20 min", "120 cal", "10 exercises"], Icon: Activity },
  { title: "Strength Circuit", tag: "Advanced",     tagColor: "rose",   meta: ["25 min", "200 cal", "8 exercises"],  Icon: Dumbbell },
] as const;

const todaysClasses = [
  { title: "HIIT Blast", coach: "Mike Rodriguez",  time: "6:00 PM",  dur: "45 min", spots: 7, status: "booked" as const, progress: 80, accent: "green" },
  { title: "Yoga Flow",  coach: "Emma Chen",       time: "7:00 AM",  dur: "60 min", spots: 8, status: "open"   as const, progress: 68, accent: "blue"  },
  { title: "Spin Class", coach: "David Wilson",    time: "12:00 PM", dur: "45 min", spots: 3, status: "open"   as const, progress: 86, accent: "rose"  },
] as const;

const goals = {
  weightLoss: { label: "Weight Loss Goal", value: 68, target: 65, percent: 95, color: "blue"   },
  streak:     { label: "Workout Streak",   value: 7,  target: 30, percent: 23, color: "orange" },
  monthly:    { label: "Monthly Classes",  value: 12, target: 20, percent: 60, color: "green"  },
  weekly:     { label: "Weekly Challenge", note: "Complete 5 workouts this week", value: 3, target: 5, color: "amber" },
} as const;

/* ---------- Small UI primitives ---------- */
function StatCard({
  label, value, delta, color, Icon,
}: {
  label: string; value: string; delta: string;
  color: keyof typeof tone; Icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Reveal>
      <div
        className={cn(
          CARD,
          "h-full flex flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-floatIn"
        )}
      >
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
          <div className={cn("grid size-10 place-items-center rounded-full", soft[color])}>
            <Icon className="size-5" />
          </div>
        </div>

        <div className="mt-2 text-[28px] leading-7 font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          {value}
        </div>

        <div className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">{delta}</div>

        {/* Spacer so accent stays at bottom */}
        <div className="flex-1" />

        {/* accent strip with shimmer */}
        <div className="relative mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div className={cn("absolute inset-0", tone[color])} />
          <div
            className="absolute inset-y-0 -left-full w-1/2 bg-white/40 blur-[2px] motion-safe:animate-shimmer"
            aria-hidden
          />
        </div>
      </div>
    </Reveal>
  );
}

function Chip({ text, color }: { text: string; color: keyof typeof soft }) {
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-none",
      soft[color]
    )}>
      {text}
    </span>
  );
}

/** Progress animates from 0 → value using CSS var --p */
function Progress({ value, color }: { value: number; color: keyof typeof tone }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={TRACK}>
      <div
        className={cn("h-2 w-full origin-left rounded-full will-change-transform", tone[color], "motion-safe:animate-grow")}
        style={{ ['--p' as any]: pct / 100 }}
      />
    </div>
  );
}

/* ---------- Page (Server Component) ---------- */
interface UserDashboardPageProps { params: Promise<{ gymId: string }>; }

export default async function UserDashboardPage({ params }: UserDashboardPageProps) {
  const { gymId } = await params;

  const session = await getServerAuthSession();
  if (!session) return <div className="px-6 py-6 text-sm text-zinc-500">Loading...</div>;

  const currentUser = await getUserByClerkId(session.user.id);
  if (!currentUser) return <div className="px-6 py-6 text-sm text-zinc-500">User not found</div>;

  return (
    <main className=" py-6">
      {/* Header */}
      <Reveal>
        <header className="mb-5">
          <h1 className="text-[28px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Welcome Back, {currentUser.name?.split(" ")[0] ?? "Athlete"}!
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Track your fitness journey and stay motivated with your personalized dashboard.
          </p>
          <p className="mt-1 text-[12px] text-zinc-500">
            User ID: {currentUser.id} • Gym ID: {gymId}
          </p>
        </header>
      </Reveal>

      {/* Stats (equal height) */}
      <section className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-stretch [grid-auto-rows:1fr]">
        {stats.map((s, i) => (
          <StatCard key={i} label={s.label} value={s.value} delta={s.delta} color={s.color as keyof typeof tone} Icon={s.icon} />
        ))}
      </section>

      {/* Recent + Quick (equal height across the row) */}
      <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch [grid-auto-rows:1fr]">
        {/* Recent Workouts */}
        <Reveal>
          <div className={cn(CARD, "xl:col-span-2 h-full flex flex-col overflow-hidden")}>
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">Recent Workouts</h2>
              <button className="text-sm text-blue-600 hover:underline">View All</button>
            </div>

            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 flex-1 overflow-auto">
              {recentWorkouts.map((w, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-5 py-4 transition-colors hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className={cn("grid size-10 place-items-center rounded-full text-white", tone[w.color as keyof typeof tone])}>
                      <Dumbbell className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">{w.title}</p>
                      <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">
                        {w.category} • {w.meta}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400">
                    <span className="whitespace-nowrap">{w.date}</span>
                    <button className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Play">
                      <PlayCircle className="size-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Quick Workouts */}
        <Reveal delay={0.05}>
          <div className={cn(CARD, "h-full flex flex-col")}>
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">Quick Workouts</h2>
              <button className="text-sm text-blue-600 hover:underline">Browse All</button>
            </div>

            <div className="space-y-4 p-5 pt-0 flex-1 overflow-auto">
              {quickWorkouts.map((q, i) => (
                <Reveal key={i} delay={0.05 * i}>
                  <div className={cn(CELL, "p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-sm")}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-start gap-3">
                        <div className={cn("grid size-10 place-items-center rounded-full", soft[q.tagColor as keyof typeof soft])}>
                          <q.Icon className="size-5" />
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">{q.title}</p>
                          <div className="mt-1 flex flex-wrap gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                            {q.meta.map((m, j) => (
                              <span key={j} className="flex items-center gap-1"><Clock className="size-3" />{m}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <Chip text={q.tag} color={q.tagColor as keyof typeof soft} />
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Classes + Goals (equal height) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch [grid-auto-rows:1fr]">
        {/* Today’s Classes */}
        <Reveal>
          <div className={cn(CARD, "h-full flex flex-col")}>
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">Today's Classes</h2>
              <button className="text-sm text-blue-600 hover:underline">View Schedule</button>
            </div>

            <div className="space-y-4 p-5 pt-0 flex-1 overflow-auto">
              {todaysClasses.map((c, i) => {
                const isBooked = c.status === "booked";
                return (
                  <Reveal key={i} delay={0.05 * i}>
                    <div
                      className={cn(
                        CELL, "p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-sm",
                        isBooked && "bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-900"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <div className={cn("grid size-10 place-items-center rounded-full text-white", tone[c.accent as keyof typeof tone])}>
                            <Zap className="size-5" />
                          </div>
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-zinc-100">{c.title}</p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">with {c.coach}</p>
                            <div className="mt-1 flex gap-4 text-xs text-zinc-600 dark:text-zinc-400">
                              <span>⏰ {c.time}</span>
                              <span>🕒 {c.dur}</span>
                              <span>🎟 {c.spots} spots left</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {isBooked ? (
                            <>
                              <Chip text="Booked" color="green" />
                              <button className="text-sm text-rose-600 hover:underline">Cancel</button>
                            </>
                          ) : (
                            <button className="rounded-md bg-rose-600 px-3 py-1.5 text-sm text-white hover:opacity-90">Book Now</button>
                          )}
                        </div>
                      </div>
                      <div className="mt-3">
                        <Progress value={c.progress} color={c.accent as keyof typeof tone} />
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </Reveal>

        {/* Personal Goals */}
        <Reveal delay={0.05}>
          <div className={cn(CARD, "h-full flex flex-col")}>
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">Personal Goals</h2>
              <button className="text-sm text-blue-600 hover:underline">Edit Goals</button>
            </div>

            <div className="space-y-6 p-5 pt-0">
              {/* Weight Loss */}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    <div className={cn("grid size-8 place-items-center rounded-full", soft.blue)}><Activity className="size-4" /></div>
                    {goals.weightLoss.label}
                  </div>
                  <span className="text-zinc-600 dark:text-zinc-400">{goals.weightLoss.value}/{goals.weightLoss.target} kg</span>
                </div>
                <div className="mt-2"><Progress value={goals.weightLoss.percent} color="blue" /></div>
              </div>
              {/* Streak */}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    <div className={cn("grid size-8 place-items-center rounded-full", soft.orange)}><Flame className="size-4" /></div>
                    {goals.streak.label}
                  </div>
                  <span className="text-zinc-600 dark:text-zinc-400">{goals.streak.value}/{goals.streak.target} days</span>
                </div>
                <div className="mt-2"><Progress value={goals.streak.percent} color="orange" /></div>
              </div>
              {/* Monthly */}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    <div className={cn("grid size-8 place-items-center rounded-full", soft.green)}><UsersIcon className="size-4" /></div>
                    {goals.monthly.label}
                  </div>
                  <span className="text-zinc-600 dark:text-zinc-400">{goals.monthly.value}/{goals.monthly.target} classes</span>
                </div>
                <div className="mt-2"><Progress value={goals.monthly.percent} color="green" /></div>
              </div>
              {/* Weekly Challenge */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-500/10">
                <div className="flex items-center gap-2 font-medium text-amber-900 dark:text-amber-200">
                  <CheckCircle2 className="size-5" />
                  Weekly Challenge
                </div>
                <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">{goals.weekly.note}</p>
                <div className="mt-3 flex items-center justify-between text-sm font-medium">
                  <div className="flex-1">
                    <div className={TRACK}>
                      <div
                        className={cn("h-2 w-full origin-left rounded-full will-change-transform", tone.amber, "motion-safe:animate-grow")}
                        style={{ ['--p' as any]: (goals.weekly.value / goals.weekly.target) }}
                      />
                    </div>
                  </div>
                  <span className="ml-3 text-amber-900 dark:text-amber-200">
                    {goals.weekly.value}/{goals.weekly.target}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
