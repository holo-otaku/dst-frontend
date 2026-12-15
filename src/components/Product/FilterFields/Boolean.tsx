import { get } from "lodash";
import { Select, InputGroup } from "../../ui";
import { IFilterProps } from "./types";

export const BooleanFilter = ({
  title,
  handleChange,
  searchData,
}: IFilterProps) => {
  const value = get(searchData, "value", false) as boolean;

  const handleValueChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    handleChange(event.currentTarget.value === "true");
  };

  return (
    <InputGroup label={title}>
      <Select
        aria-label={title}
        value={value ? "true" : "false"}
        onChange={handleValueChange}
      >
        <option value="true">是</option>
        <option value="false">否</option>
      </Select>
    </InputGroup>
  );
};
