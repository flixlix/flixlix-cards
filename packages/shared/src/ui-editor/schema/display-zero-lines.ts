import {
  colorPicker,
  columns,
  dropdown,
  type FormField,
  type FormGroup,
  numberBox,
  toggle,
} from "../form-schema";

const transparency = numberBox("transparency", { max: 100, step: 1, unit: "%" });
const greyColor = colorPicker("grey_color");
const greyOutCircles = toggle("grey_out_circles");

const MODE_FIELDS: Record<string, FormField[]> = {
  grey_out: [greyColor, greyOutCircles],
  transparency: [transparency],
  custom: [transparency, greyColor, greyOutCircles],
};

export const displayZeroLinesSchema = (mode: string): FormGroup => ({
  name: "display_zero_lines",
  type: "grid",
  column_min_width: "400px",
  schema: [
    dropdown("mode", ["show", "hide", "transparency", "grey_out", "custom"], {
      translation_key: "label.display_zero_lines",
    }),
    ...columns(MODE_FIELDS[mode] ?? []),
  ],
});
