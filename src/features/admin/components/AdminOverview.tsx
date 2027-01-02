"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Map,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getAdminRoadmaps,
  getAdminStories,
  getAdminTopics,
  getAdminTracks,
} from "@/features/admin/lib/content-store";
import type { PublicUser } from "@/features/auth/data/demo-users";
import { getAllPublicUsers } from "@/features/auth/lib/user-store";
import { getTopicQuestionCount } from "@/features/interview-prep/data";

export function AdminOverview() {
  const [users] = useState<PublicUser[]>(() => getAllPublicUsers());
  const [topics] = useState(() => getAdminTopics());
  const [stories] = useState(() => getAdminStories());
  const [roadmaps] = useState(() => getAdminRoadmaps());

  const stats = useMemo(() => {
    const activeUsers = users.filter((u) => u.status === "active").length;
    const adminCount = users.filter((u) => u.accountRole === "admin").length;

    const totalQuestions = topics.reduce(
      (sum, topic) => sum + getTopicQuestionCount(topic),
      0
    );

    const publishedStories = stories.filter(
      (s) => s.status === "published"
    ).length;

    const totalRoadmapNodes = roadmaps.reduce(
      (sum, track) => sum + track.nodes.length,
      0
    );

    return {
      totalUsers: users.length,
      activeUsers,
      adminCount,
      totalQuestions,
      totalTopics: topics.length,
      totalStories: stories.length,
      publishedStories,
      totalTracks: roadmaps.length,
      totalRoadmapNodes,
    };
  }, [users, topics, stories, roadmaps]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor platform users and content across tracks, stories, and
            roadmaps.
          </p>
        </div>

        <Button asChild variant="default">
          <Link href="/admin/users">
            <Users className="h-4 w-4" />
            <span>Manage Users</span>
          </Link>
        </Button>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="compact">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Total Users</CardDescription>
              <Users className="h-4 w-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">{stats.totalUsers}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats.activeUsers} active · {stats.adminCount} admin
              {stats.adminCount === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Interview Questions</CardDescription>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">{stats.totalQuestions}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Across {stats.totalTopics} topics
            </p>
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Tech Stories</CardDescription>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">{stats.totalStories}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats.publishedStories} published
            </p>
          </CardContent>
        </Card>

        <Card padding="compact">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Career Roadmaps</CardDescription>
              <Map className="h-4 w-4 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl">{stats.totalTracks}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats.totalRoadmapNodes} nodes across {stats.totalTracks} tracks
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown & Quick Links */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card padding="compact">
          <CardHeader>
            <CardTitle className="text-base">Questions by Career Track</CardTitle>
            <CardDescription>
              Current interview prep coverage across tracks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {getAdminTracks().map((track) => {
              const trackTopics = topics.filter((t) => t.track === track.id);
              const questionCount = trackTopics.reduce(
                (sum, t) => sum + getTopicQuestionCount(t),
                0
              );

              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {track.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {trackTopics.length} topic
                      {trackTopics.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Badge variant="secondary">{questionCount} Qs</Badge>
                </div>
              );
            })}
          </CardContent>
          <CardFooter className="mt-auto">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/questions">
                <span>Open Questions Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card padding="compact">
          <CardHeader>
            <CardTitle className="text-base">Workspace Modules</CardTitle>
            <CardDescription>
              Jump directly into management sections or preview the live app.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">User Management</p>
                <p className="text-xs text-muted-foreground">
                  Roles, account status, and user creation
                </p>
              </div>
              <Badge variant="success">Ready</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Roadmaps Editor</p>
                <p className="text-xs text-muted-foreground">
                  Manage tracks, levels, and nodes
                </p>
              </div>
              <Badge variant="success">Ready</Badge>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Questions &amp; Stories</p>
                <p className="text-xs text-muted-foreground">
                  CRUD editors for Q&amp;A and Tech Stories
                </p>
              </div>
              <Badge variant="success">Ready</Badge>
            </div>
          </CardContent>
          <CardFooter className="mt-auto gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/roadmap">Preview Roadmaps</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/stories">Preview Stories</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
