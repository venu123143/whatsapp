import {
  CheckCircle2Icon,
  MessageSquareTextIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  AUTH_CONFIG,
  AUTH_FEATURE_HIGHLIGHTS,
} from "@/features/auth/constants/auth.constants";

export function AuthBrandShowcase() {
  return (
    <section className="hidden lg:flex lg:col-span-7 relative flex-col justify-between overflow-hidden border-r bg-sidebar p-12 xl:p-16">
      <div className="pointer-events-none absolute -top-32 -left-32 size-[440px] rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 size-[380px] rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
          <MessageSquareTextIcon className="size-6" />
        </div>
        <div>
          <span className="font-display text-xl font-bold tracking-tight">
            WhatsApp Web
          </span>
          <Badge variant="emerald" className="ml-2.5">
            {AUTH_CONFIG.APP_VERSION_LABEL}
          </Badge>
        </div>
      </div>

      <div className="relative z-10 max-w-xl space-y-8 my-auto py-8">
        <div className="space-y-4">
          <Badge variant="outline" className="gap-1.5 py-1 px-3">
            <ShieldCheckIcon className="size-3.5 text-primary" />
            Fast, Private & Responsive Across Every Device
          </Badge>
          <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12]">
            Connect effortlessly with messages, voice & HD video.
          </h1>
          <p className="text-muted-foreground text-base leading-relaxed">
            Sign in with your mobile number to synchronize conversations,
            groups, voice notes, and live calls seamlessly across desktop,
            tablet, and phone.
          </p>
        </div>

        <div className="grid gap-4">
          {AUTH_FEATURE_HIGHLIGHTS.map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-4 rounded-2xl border bg-card/60 backdrop-blur-xs p-4 shadow-2xs"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <item.icon className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
        <CheckCircle2Icon className="size-4 text-primary" />
        <span>Protected with end-to-end session rotation</span>
      </div>
    </section>
  );
}
