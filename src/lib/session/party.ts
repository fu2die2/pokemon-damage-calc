import type { Member } from "@/components/party/model";
import { membersFromParty } from "@/components/party/model";

export type PartySession = {
  members: Member[];
  /** ローカルストレージからの初回読み込みが終わっている。 */
  hydrated: boolean;
};

export function initialParty(): PartySession {
  return {
    members: membersFromParty(null),
    hydrated: false,
  };
}
