import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandMark } from "@/components/layout/brand-mark";

describe("BrandMark", () => {
  it("uses the configured school logo when available", () => {
    const { container } = render(<BrandMark logoUrl="https://example.edu/logo.png" />);
    const mark = container.firstElementChild;
    const image = container.querySelector("img");

    expect(image).toHaveAttribute("src", "https://example.edu/logo.png");
    expect(image).toHaveClass("object-contain");
    expect(mark).toHaveClass("h-10", "w-10", "rounded-full");
    expect(mark).not.toHaveClass("ring-1");
    expect(mark?.className).not.toContain("shadow-");
    expect(container.querySelector("svg")).not.toBeInTheDocument();
  });

  it("keeps the graduation cap as the fallback mark", () => {
    const { container } = render(<BrandMark />);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(container.querySelector("svg.lucide-graduation-cap")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("h-9", "w-9", "rounded-full");
  });

  it("falls back to the graduation cap when the configured image fails", () => {
    const { container } = render(<BrandMark logoUrl="https://example.edu/broken.png" />);
    const image = container.querySelector("img");

    expect(image).not.toBeNull();
    if (image) fireEvent.error(image);

    expect(container.querySelector("svg.lucide-graduation-cap")).toBeInTheDocument();
  });
});
