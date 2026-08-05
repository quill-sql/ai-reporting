import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AxisManager } from "@/features/reporting/components/axes/axis-manager";

const xAxis = {
  field: "created_at",
  label: "Order date",
  format: "month",
};

const yAxis = {
  fields: [
    {
      field: "revenue",
      label: "Revenue",
      format: "dollar amount",
    },
    {
      field: "orders",
      label: "Orders",
      format: "whole number",
    },
  ],
};

const xAxisOptions = [
  { value: "created_at", label: "Created at", format: "MMM_yyyy" },
];

const yAxisOptions = [
  { value: "revenue", label: "Revenue", format: "dollar_amount" },
  { value: "orders", label: "Orders", format: "whole_number" },
  { value: "profit", label: "Profit", format: "dollar_amount" },
];

function renderAxisManager({ chartType = "line", fields = yAxis.fields } = {}) {
  const setReport = vi.fn();
  render(
    <AxisManager
      chartType={chartType}
      setReport={setReport}
      showLegend
      xAxis={xAxis}
      xAxisFormatOptions={["string", "month"]}
      xAxisOptions={xAxisOptions}
      yAxis={{ fields }}
      yAxisFormatOptions={["string", "whole number", "dollar amount"]}
      yAxisOptions={yAxisOptions}
    />,
  );
  return setReport;
}

describe("AxisManager", () => {
  it("updates an X-axis label through the direct xAxis input", async () => {
    const user = userEvent.setup();
    const setReport = renderAxisManager();

    await user.click(
      screen.getByRole("button", { name: "Edit Order date settings" }),
    );
    const labelInput = screen.getByRole("textbox", { name: "Label" });
    await user.clear(labelInput);
    await user.type(labelInput, "Created month");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(setReport).toHaveBeenCalledWith({
      xAxis: {
        field: "created_at",
        label: "Created month",
        format: "month",
      },
    });
  });

  it("adds and removes Y-axis fields through full yAxis replacements", async () => {
    const user = userEvent.setup();
    const setReport = renderAxisManager();

    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByText("Profit"));
    expect(setReport).toHaveBeenCalledWith({
      yAxis: {
        fields: [
          ...yAxis.fields,
          {
            field: "profit",
            label: "Profit",
            format: "string",
          },
        ],
      },
    });

    await user.click(screen.getByRole("button", { name: "Remove Revenue" }));
    expect(setReport).toHaveBeenLastCalledWith({
      yAxis: {
        fields: [yAxis.fields[1]],
      },
    });
  });

  it("renders while Y-axis fields are not initialized", () => {
    render(
      <AxisManager
        chartType="line"
        setReport={vi.fn()}
        showLegend
        xAxis={xAxis}
        xAxisFormatOptions={["string", "month"]}
        xAxisOptions={xAxisOptions}
        yAxis={{}}
        yAxisFormatOptions={["string", "whole number", "dollar amount"]}
        yAxisOptions={yAxisOptions}
      />,
    );

    expect(screen.getByText("Y-axis")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toBeEnabled();
  });

  it("updates legend visibility through setReport", async () => {
    const user = userEvent.setup();
    const setReport = renderAxisManager();

    await user.click(screen.getByRole("checkbox", { name: "Show legend" }));

    expect(setReport).toHaveBeenCalledWith({ showLegend: false });
  });

  it("prevents adding another Y-axis field to pie charts", () => {
    renderAxisManager({
      chartType: "pie",
      fields: [yAxis.fields[0]!],
    });

    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("does not allow removing the only Y-axis field", () => {
    renderAxisManager({ fields: [yAxis.fields[0]!] });

    expect(
      screen.queryByRole("button", { name: "Remove Revenue" }),
    ).not.toBeInTheDocument();
  });
});
