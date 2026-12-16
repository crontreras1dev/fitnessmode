import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidatePathMock } = vi.hoisted(() => ({ revalidatePathMock: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));

import { revalidateLocalizedPath } from "../src/i18n/revalidate";

describe("revalidateLocalizedPath", () => {
  beforeEach(() => {
    revalidatePathMock.mockReset();
  });

  it("revalidates every locale with its internal /[locale] prefix", () => {
    revalidateLocalizedPath("/trainers/bogota/cristian");
    expect(revalidatePathMock.mock.calls).toEqual([
      ["/en/trainers/bogota/cristian"],
      ["/es/trainers/bogota/cristian"],
    ]);
  });

  it("maps the root path to /en and /es without a trailing slash", () => {
    revalidateLocalizedPath("/");
    expect(revalidatePathMock.mock.calls).toEqual([["/en"], ["/es"]]);
  });
});
