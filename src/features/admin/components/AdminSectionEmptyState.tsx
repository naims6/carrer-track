import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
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

interface AdminSectionEmptyStateProps {
  title: string;
  statusLabel?: string;
  description: string;
  liveHref: string;
  liveLabel: string;
}

export function AdminSectionEmptyState({
  title,
  statusLabel = "Coming soon",
  description,
  liveHref,
  liveLabel,
}: AdminSectionEmptyStateProps) {
  return (
    <Card className="max-w-2xl" padding="default">
      <CardHeader>
        <Badge variant="soft">{statusLabel}</Badge>
        <CardTitle className="mt-2 font-serif text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          This management section is not wired yet. You can manage users now or
          preview the live user-facing pages.
        </p>
      </CardContent>
      <CardFooter className="gap-2">
        <Button asChild variant="default">
          <Link href="/admin/users">
            <ArrowLeft className="h-4 w-4" />
            <span>Go to User Management</span>
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={liveHref}>
            <ExternalLink className="h-4 w-4" />
            <span>{liveLabel}</span>
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
