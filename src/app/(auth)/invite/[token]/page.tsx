import { notFound } from "next/navigation";
import { getInvitationByToken } from "@/actions/settings";
import { InviteAcceptClient } from "./invite-accept-client";

type PageProps = {
  params: Promise<{ token: string }>;
};

export default async function InvitePage({ params }: PageProps) {
  const { token } = await params;
  const invitation = await getInvitationByToken(token);

  if (!invitation) notFound();

  return (
    <InviteAcceptClient
      token={token}
      email={invitation.email}
      roles={invitation.roles}
      expiresAt={invitation.expiresAt}
    />
  );
}
