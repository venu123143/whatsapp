import { useMemo } from "react";
import { Loader2Icon } from "lucide-react";
import { ContactListItem } from "@/features/contacts/components/ContactListItem";
import { APP_DEFAULTS } from "@/constants/constant";
import { formatDisplayName } from "@/lib/utils/phone";
import { groupUsersByInitial } from "@/lib/utils/user";
import type { User } from "@/types/models";

interface AlphabeticalContactListProps {
  users: User[];
  busyUserId: string | null;
  onSelect: (user: User) => void;
}

export function AlphabeticalContactList({ users, busyUserId, onSelect }: AlphabeticalContactListProps) {
  const sections = useMemo(() => groupUsersByInitial(users), [users]);

  return (
    <div className="pb-6">
      {sections.map(([letter, sectionUsers]) => (
        <section key={letter}>
          <div className="sticky top-0 z-10 bg-muted/85 backdrop-blur-xs px-4 py-1.5 text-xs font-bold text-primary">
            {letter}
          </div>
          {sectionUsers.map((contact) => {
            const isBusy = busyUserId === contact._id;
            return (
              <ContactListItem
                key={contact._id}
                label={formatDisplayName(contact.name, contact.mobile)}
                subtitle={contact.about || APP_DEFAULTS.DEFAULT_ABOUT}
                avatarUrl={contact.profile}
                disabled={isBusy}
                className="border-b border-border/30"
                onClick={() => onSelect(contact)}
                trailing={
                  isBusy && <Loader2Icon className="size-4 animate-spin text-primary shrink-0" />
                }
              />
            );
          })}
        </section>
      ))}
    </div>
  );
}
