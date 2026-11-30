// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import MeshBlobs from "../MeshBlobs";

afterEach(cleanup);

describe("MeshBlobs snapshot", () => {
  it("matches the rendered output (structure, tokens)", () => {
    const { container } = render(<MeshBlobs />);
    const html = container.innerHTML;

    expect(html).toContain("mesh");
    expect(container.querySelectorAll("span")).toHaveLength(3);

    expect(html).toMatchSnapshot();
  });
});
