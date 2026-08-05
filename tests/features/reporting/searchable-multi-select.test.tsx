import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SearchableMultiSelect } from "@/features/reporting/components/searchable-multi-select";

describe("SearchableMultiSelect", () => {
  it("filters join options using the pending selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SearchableMultiSelect
        label="Datasources"
        options={[
          {
            label: "Transactions",
            value: "transactions",
            joinOptions: ["merchants"],
          },
          {
            label: "Merchants",
            value: "merchants",
            joinOptions: ["transactions"],
          },
          {
            label: "Customers",
            value: "customers",
            joinOptions: [],
          },
        ]}
        selectedValues={[]}
        showApplyButton
        applyButtonLabel="Select datasources"
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Datasources" }));
    await user.click(screen.getByText("Transactions"));

    expect(screen.getByText("Transactions")).toBeInTheDocument();
    expect(screen.getByText("Merchants")).toBeInTheDocument();
    expect(screen.queryByText("Customers")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Select datasources" }),
    );

    expect(onChange).toHaveBeenCalledWith(["transactions"]);
  });
});
