import { ACTIONS } from "@/content/actions/catalog";
import { HOLLOW_KING } from "@/content/bosses/hollow-king";
import { proposedConfig } from "@/content/config/defaults";
import { ENEMIES } from "@/content/enemies/catalog";
import { ROOM_TEMPLATES } from "@/content/rooms/templates";
import { TREASURES } from "@/content/treasures/catalog";
import type { Catalogs, ResolvedConfig } from "@/lib/domain/types";

export function loadCatalogs(config: ResolvedConfig = proposedConfig()): Catalogs {
  return {
    enemies: ENEMIES,
    actions: ACTIONS,
    rooms: ROOM_TEMPLATES,
    boss: HOLLOW_KING,
    treasures: TREASURES,
    config,
  };
}
