import { useState, useEffect, useMemo, useRef } from "react";
import { get } from "lodash";
import { InputGroup, Form } from "react-bootstrap";
import { IFilterProps } from "./types";
import { ProductSearchPayloadOperation } from "../Interface";
import { useFieldAutoComplete } from "../../../hooks";

export const NumberFilter = ({
  title,
  id = 0,
  handleChange,
  searchData,
}: IFilterProps) => {
  const operator = get(
    searchData,
    "operation",
    ProductSearchPayloadOperation.EQUAL
  );
  const value = get(searchData, "value", "") as string;

  const initialRange = useMemo(() => {
    if (`${value}`.includes(",")) {
      const [min, max] = value.split(",");
      return { min, max };
    }
    return { min: "0", max: "0" };
  }, [value]);

  const [range, setRange] = useState(initialRange);

  const { autoCompleteValues, onFocus } = useFieldAutoComplete({
    fieldId: id,
    searchValue:
      operator === ProductSearchPayloadOperation.RANGE
        ? `${range.min},${range.max}`
        : value,
    loadOnFocus: true,
  });

  const handleChangeRef = useRef(handleChange);
  useEffect(() => {
    handleChangeRef.current = handleChange;
  });

  useEffect(() => {
    if (range.min && range.max && range.min !== range.max) {
      handleChangeRef.current(
        `${range.min},${range.max}`,
        ProductSearchPayloadOperation.RANGE
      );
    }
  }, [range]);

  const handleOperatorChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const opValue = event.target.value as ProductSearchPayloadOperation;
    if (opValue === ProductSearchPayloadOperation.RANGE) {
      setRange({ min: "0", max: "0" });
      handleChange(`${range.min},${range.max}`, opValue);
    } else {
      handleChange(value, opValue);
    }
  };

  const handleRangeChange = (type: "min" | "max", value: string) => {
    if (type === "min") {
      setRange({ ...range, min: value });
    } else if (type === "max") {
      setRange({ ...range, max: value });
    }
  };

  const dataListId = `list-${id}`;

  return (
    <InputGroup>
      <InputGroup.Text>{title}</InputGroup.Text>
      {ProductSearchPayloadOperation.RANGE === operator && (
        <Form.Control
          aria-label={`${title} 最小值`}
          value={
            operator === ProductSearchPayloadOperation.RANGE ? range.min : value
          }
          onChange={(event) =>
            handleRangeChange("min", event.currentTarget.value)
          }
          onFocus={onFocus}
          type="number"
          step="any"
          list={dataListId}
        />
      )}
      <Form.Select
        aria-label={`${title} 條件`}
        onChange={handleOperatorChange}
        value={operator}
      >
        <option value={ProductSearchPayloadOperation.EQUAL}>=</option>
        <option value={ProductSearchPayloadOperation.GREATER}>{">="}</option>
        <option value={ProductSearchPayloadOperation.LESS}>{"<="}</option>
        <option value={ProductSearchPayloadOperation.RANGE}>{"~"}</option>
      </Form.Select>
      <Form.Control
        aria-label={title}
        value={
          operator === ProductSearchPayloadOperation.RANGE ? range.max : value
        }
        onChange={(event) => {
          if (ProductSearchPayloadOperation.RANGE === operator) {
            handleRangeChange("max", event.currentTarget.value);
            return;
          }

          handleChange(event.currentTarget.value, operator);
        }}
        onFocus={onFocus}
        type="number"
        step="any"
        list={dataListId}
      />
      <datalist id={dataListId}>
        {autoCompleteValues.map((value, index) => (
          <option key={`${value}-${index}`} value={value} />
        ))}
      </datalist>
    </InputGroup>
  );
};
