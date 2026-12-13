import { CameraIcon, CircleDotIcon, ImagePlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface StatusWelcomePaneProps {
  onUpload: () => void;
  onOpenCamera: () => void;
}

export function StatusWelcomePane({ onUpload, onOpenCamera }: StatusWelcomePaneProps) {
  return (
    <main className="hidden md:flex md:col-span-7 lg:col-span-8 h-full items-center justify-center chat-wallpaper p-8">
      <Card className="max-w-md text-center shadow-lg">
        <CardHeader className="items-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <CircleDotIcon className="size-7" />
          </div>
          <CardTitle className="mt-2">Share Ephemeral Moments</CardTitle>
          <CardDescription>
            Select any contact&apos;s update on the left to watch full-screen stories, or share your
            own photo update.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center gap-3">
          <Button onClick={onUpload} className="rounded-full">
            <ImagePlusIcon className="size-4" />
            Upload Photo
          </Button>
          <Button variant="outline" onClick={onOpenCamera} className="rounded-full">
            <CameraIcon className="size-4" />
            Use Camera
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
