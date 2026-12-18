"use client";

import React from "react";
import Link from "next/link";
import { Edition } from "@/components/Edition";

import { toast } from "../../../components/ui/Toast";
import { DashboardData, UserStats } from "../../../types";
import { ProtectedRoute } from "../../../components/ProtectedRoute";
import { StreakBadge } from "../../../components/StreakBadge";
import { GoalProgressWidget } from "../../../components/GoalProgressWidget";
import { WeeklyActivityChart } from "../../../components/WeeklyActivityChart";
import { ActivityFeed } from "../../../components/ActivityFeed";
import { RecommendationsShelf } from "../../../components/RecommendationsShelf";
import {
  useGetDashboardQuery,
  useGetUserStatsQuery,
  useUpdateGoalMutation,
} from "../../../store/services/api";

export default function DashboardPage() {
  const {
    data: dashboard,
    isLoading: isDashboardLoading,
    refetch,
  } = useGetDashboardQuery() as {
    refetch: () => void;
    data?: DashboardData;
    isLoading: boolean;
  };

  const { data: stats, isLoading: isStatsLoading } = useGetUserStatsQuery() as {
    data?: UserStats;
    isLoading: boolean;
  };

  const [updateGoal] = useUpdateGoalMutation();

  if (isDashboardLoading || isStatsLoading) {
    return (
      <ProtectedRoute>
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-2"></div>
          <div className="h-4 w-32 bg-gray-200 rounded animate-pulse mb-8"></div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white border border-gray-100 rounded-xl p-4 h-24 animate-pulse"
              >
                <div className="h-8 w-16 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 w-24 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-8">
              <div className="h-40 bg-gray-100 rounded-xl animate-pulse"></div>
              <div className="h-64 bg-gray-100 rounded-xl animate-pulse"></div>
            </div>
            <div className="lg:col-span-1 space-y-4">
              <div className="h-24 bg-gray-100 rounded-xl animate-pulse"></div>
              <div className="h-32 bg-gray-100 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!dashboard)
    return (
      <ProtectedRoute>
        <div className="p-10" role="alert">
          Your dashboard could not load.{" "}
          <button className="secondary" onClick={refetch}>
            Retry
          </button>
        </div>
      </ProtectedRoute>
    );
  const reading = dashboard.continueReading.filter((item) => item.bookId);
  const latest = reading[0];
  return (
    <ProtectedRoute>
      <section className="overview">
        <div className="welcome">
          <h1>Welcome back, {dashboard.user.name.split(" ")[0]}</h1>
          <Link className="secondary" href="/search">
            Browse library ↗
          </Link>
        </div>
        <div className="dashboard-grid">
          <div className="resume">
            <div>
              <Edition title={latest?.bookId.title ?? "Computer Networks"} />
            </div>
            <div>
              <span className="eyebrow">
                {latest ? "Continue reading" : "Get started"}
              </span>
              <h2>{latest?.bookId.title ?? "Try a guided chapter"}</h2>
              {latest && (
                <>
                  <progress max="100" value={latest.progress} />
                  <p>{latest.progress}% complete</p>
                </>
              )}
              <div className="actions">
                <Link
                  className="primary"
                  href={
                    latest ? "/book/" + latest.bookId._id + "/read" : "/demo"
                  }
                >
                  {latest ? "Resume reading" : "Try a sample"} →
                </Link>
                {latest && (
                  <Link
                    className="secondary"
                    href={"/book/" + latest.bookId._id + "/read#practice"}
                  >
                    Practice
                  </Link>
                )}
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <GoalProgressWidget
              {...dashboard.goalProgress}
              onGoalChange={async (monthlyGoal) => {
                try {
                  await updateGoal({ monthlyGoal }).unwrap();
                  toast.success("Reading goal updated!");
                } catch {
                  toast.error("Could not save your goal. Please retry.");
                }
              }}
            />
            <StreakBadge
              streak={dashboard.user.streak}
              longestStreak={dashboard.user.longestStreak}
              isActiveToday={dashboard.user.isActiveToday}
            />
          </div>
          <div className="stats">
            {[
              [dashboard.user.totalBooksRead, "Books read"],
              [dashboard.user.totalMinutesRead, "Minutes read"],
              [
                stats?.byStatus?.["in-progress"] ?? reading.length,
                "In progress",
              ],
              [stats?.favouriteGenre || "—", "Top genre"],
            ].map(([value, label]) => (
              <div key={label}>
                <b>{value}</b>
                {label}
              </div>
            ))}
          </div>
          <div>
            <h2>Reading list</h2>
            {[...reading, ...dashboard.recentlyCompleted]
              .filter((i) => i.bookId)
              .map((i) => (
                <Link
                  className="shelf-row"
                  href={"/book/" + i.bookId._id}
                  key={i._id}
                >
                  <div>
                    <Edition title={i.bookId.title} />
                  </div>
                  <b>
                    {i.bookId.title}
                    <small>{i.bookId.author}</small>
                  </b>
                  <span>{i.progress}%</span>
                </Link>
              ))}
            {!latest && !dashboard.recentlyCompleted.length && (
              <Link href="/search">Choose your first book →</Link>
            )}
            <h2>Recent activity</h2>
            <ActivityFeed activities={dashboard.recentActivity} />
          </div>
          <div>
            <h2>Reading activity</h2>
            <WeeklyActivityChart weeklyActivity={dashboard.weeklyActivity} />
          </div>
        </div>
        <RecommendationsShelf title="Recommended for you" showRefresh={false} />
      </section>
    </ProtectedRoute>
  );
}
