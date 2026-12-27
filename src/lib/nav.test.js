import { describe, expect, test } from "bun:test";
import { NAV_GROUPS, groupOfPath } from "./nav";

describe("menu", () => {
  test("tem cinco grupos e nenhuma página repetida", () => {
    const pages = NAV_GROUPS.flatMap((g) => g.pages.map((p) => p.to));
    expect(NAV_GROUPS).toHaveLength(5);
    expect(new Set(pages).size).toBe(10);
  });
  test("encontra o grupo de cada página", () => {
    expect(groupOfPath("/materiais")?.id).toBe("revisar");
    expect(groupOfPath("/redacao/")?.id).toBe("praticar");
    expect(groupOfPath("/prova/enem-2024")?.id).toBe("praticar");
    expect(groupOfPath("/")?.id).toBe("inicio");
    expect(groupOfPath("/landing")).toBeNull();
  });
});
