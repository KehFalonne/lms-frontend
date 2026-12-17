import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AdmissionsOpeningDateEditor } from "@/features/settings/components/admissions-opening-date-editor";

describe("AdmissionsOpeningDateEditor", () => {
  it("clearly separates unsaved preview status from saved status", () => {
    const onChange = vi.fn();
    const view = render(
      <AdmissionsOpeningDateEditor
        value={{ applicationOpensAt: "" }}
        onChange={onChange}
        dirty={false}
      />
    );

    expect(screen.getByText("Saved public status")).toBeInTheDocument();
    expect(screen.getByText("The opening date will be announced soon.")).toBeInTheDocument();

    view.rerender(
      <AdmissionsOpeningDateEditor
        value={{ applicationOpensAt: "2099-01-15" }}
        onChange={onChange}
        dirty
      />
    );
    const dateInput = screen.getByLabelText("Applications open on");
    expect(dateInput).toHaveValue("2099-01-15");
    expect(screen.getByText("Unsaved preview")).toBeInTheDocument();
    expect(screen.getByText(/^Applications open .+2099\.$/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear date" }));
    expect(onChange).toHaveBeenCalledWith({ applicationOpensAt: "" });
  });

  it("explains that a past opening date will appear as open", () => {
    render(
      <AdmissionsOpeningDateEditor
        value={{ applicationOpensAt: "2000-01-15" }}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByText("Applications open")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This date has passed. Applications will appear as open until you update or clear the date."
      )
    ).toBeInTheDocument();
  });
});
