import { get } from "lodash";
import { Input, InputGroup } from "../../ui";
import { IFilterProps } from "./types";
import { useFieldAutoComplete } from "../../../hooks";

export const StringFilter = ({
  title,
  id = 0,
  handleChange,
  searchData,
}: IFilterProps) => {
  const value = get(searchData, "value", "") as string;

  const { autoCompleteValues, onFocus } = useFieldAutoComplete({
    fieldId: id,
    searchValue: value,
    loadOnFocus: true,
  });

  const handleValueChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(event.currentTarget.value);
  };

  const dataListId = `list-${id}`;

  return (
    <InputGroup label={title}>
      <Input
        aria-label={title}
        list={dataListId}
        type="text"
        value={value}
        onChange={handleValueChange}
        onFocus={onFocus}
      />
      <datalist id={dataListId}>
        {autoCompleteValues.map((value, index) => (
          <option key={`${value}-${index}`} value={value} />
        ))}
      </datalist>
    </InputGroup>
  );
};
