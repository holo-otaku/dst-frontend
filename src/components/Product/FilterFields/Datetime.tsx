import { get } from "lodash";
import { Input, Select, InputGroup } from "../../ui";
import { IFilterProps } from "./types";
import { ProductSearchPayloadOperation } from "../Interface";

export const DatetimeFilter = ({
  title,
  handleChange,
  searchData,
}: IFilterProps) => {
  const operator = get(
    searchData,
    "operation",
    ProductSearchPayloadOperation.EQUAL
  );
  const value = get(searchData, "value", "") as string;

  const handleOperatorChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    handleChange(
      value,
      event.currentTarget.value as ProductSearchPayloadOperation
    );
  };

  const handleValueChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(event.currentTarget.value, operator);
  };

  return (
    <InputGroup label={title}>
      <Select
        aria-label={`${title} 條件`}
        className="w-auto! flex-none"
        value={operator}
        onChange={handleOperatorChange}
      >
        <option value={ProductSearchPayloadOperation.EQUAL}>=</option>
        <option value={ProductSearchPayloadOperation.GREATER}>{">="}</option>
        <option value={ProductSearchPayloadOperation.LESS}>{"<="}</option>
      </Select>
      <Input
        aria-label={title}
        className="flex-1"
        type="date"
        value={value}
        onChange={handleValueChange}
      />
    </InputGroup>
  );
};
