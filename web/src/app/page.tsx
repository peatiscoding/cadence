'use client'

import { useAuth } from '@/components/layout/auth-provider'
import { RecentActivities } from '@/components/dashboard/recent-activities'
import { WorkflowStatisticsPanel } from '@/components/dashboard/workflow-statistics'
import { useLiveActivities } from '@/lib/hooks/use-live-activities'
import { useWorkflowStats } from '@/lib/hooks/use-workflow-stats'
import { Loader2, Zap, Settings, BarChart3 } from 'lucide-react'

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth()
  const { activities, loading: activitiesLoading } = useLiveActivities()
  const { stats, loading: statsLoading, error: statsError } = useWorkflowStats()

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" />
        <span className="text-muted-foreground">Loading...</span>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Zap className="h-6 w-6 text-primary" />
        </div>
        <h2 className="mt-6 text-3xl font-bold">Welcome to Cadence</h2>
        <p className="mt-4 text-lg text-muted-foreground">
          A configurable project management tool designed to adapt to your workflow.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in to access your dashboard and start managing your projects.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {[
            { icon: Zap, color: 'bg-blue-500', title: 'Fast Setup', desc: 'Get started quickly with pre-configured workflows.' },
            { icon: Settings, color: 'bg-green-500', title: 'Configurable', desc: 'Customize workflows, fields, and transitions.' },
            { icon: BarChart3, color: 'bg-purple-500', title: 'Analytics', desc: 'Track progress with comprehensive reporting.' },
          ].map((item) => (
            <div key={item.title} className="pt-6">
              <div className="flow-root rounded-xl border bg-card px-6 pb-8 shadow">
                <div className="-mt-6">
                  <span className={`inline-flex items-center justify-center rounded-md ${item.color} p-3 shadow-lg`}>
                    <item.icon className="h-6 w-6 text-white" />
                  </span>
                  <h3 className="mt-8 text-lg font-medium">{item.title}</h3>
                  <p className="mt-4 text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="mt-2 text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening with your projects.
          </p>
        </div>
        <WorkflowStatisticsPanel stats={stats} loading={statsLoading} error={statsError} />
        <RecentActivities activities={activities} loading={activitiesLoading} />
      </div>
    </div>
  )
}
