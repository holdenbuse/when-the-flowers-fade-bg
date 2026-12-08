import { ACTIONS } from "@/content/actions/catalog";
import { bossById } from "@/content/bosses/catalog";
import { proposedConfig } from "@/content/config/defaults";
import { ENEMIES } from "@/content/enemies/catalog";
import { ROOM_TEMPLATES } from "@/content/rooms/templates";
import { TREASURES } from "@/content/treasures/catalog";
import type { Catalogs, ResolvedConfig } from "@/lib/domain/types";

export function loadCatalogs(config: ResolvedConfig = proposedConfig(), bossId?: string | null): Catalogs {
  return {
    enemies: ENEMIES,
    actions: ACTIONS,
    rooms: ROOM_TEMPLATES,
    boss: bossById(bossId),
    treasures: TREASURES,
    config,
  };
}
