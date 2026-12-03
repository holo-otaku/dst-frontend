import { Button, Input, Select, Switch, tableClass } from "../ui";
import { SeriesField, SeriesFieldDataType, SeriesFieldKey } from "./Interfaces";
import { BiMinus } from "react-icons/bi";
import { AiOutlineCaretUp, AiOutlineCaretDown } from "react-icons/ai";

enum FieldAction {
  MOVE_UP = "moveUp",
  MOVE_DOWN = "moveDown",
  NAME = "name",
  DATA_TYPE = "dataType",
  IS_FILTERED = "isFiltered",
  IS_REQUIRED = "isRequired",
  SEARCH_ERP = "searchErp",
  IS_LIMIT_FIELD = "isLimitField",
  DELETE = "delete",
}

export interface SeriesFormProps {
  fields: SeriesField[];
  setFields: React.Dispatch<React.SetStateAction<SeriesField[]>>;
}

const SeriesForm = ({ fields, setFields }: SeriesFormProps) => {
  const handleEdit = (
    index: number,
    key: SeriesFieldKey,
    value: string | boolean
  ) => {
    const newFields = [...fields];
    switch (key) {
      case SeriesFieldKey.name:
        newFields[index].name = value as string;
        break;
      case SeriesFieldKey.dataType:
        newFields[index].dataType = value as SeriesFieldDataType;
        break;
      case SeriesFieldKey.isFiltered:
        newFields[index].isFiltered = value as boolean;
        break;
      case SeriesFieldKey.isRequired:
        newFields[index].isRequired = value as boolean;
        break;
      case SeriesFieldKey.isErp:
        newFields[index].isErp = value as boolean;
        break;
      case SeriesFieldKey.searchErp:
        newFields[index].searchErp = value as boolean;
        break;
      case SeriesFieldKey.isLimitField:
        newFields[index].isLimitField = value as boolean;
        break;
    }
    setFields(newFields);
  };

  const handleDelete = (index: number) => {
    const newFields = [...fields];
    newFields.splice(index, 1);
    setFields(newFields);
  };

  const handleMoveUp = (index: number) => {
    if (index > 0) {
      const newFields = [...fields];
      const currentField = newFields[index];
      newFields[index - 1].sequence += 1; // Increase the sequence of the previous element to ensure the correct order
      newFields[index] = newFields[index - 1]; // Decrease the sequence of the current element to ensure the correct order
      currentField.sequence -= 1;
      newFields[index - 1] = currentField;
      setFields(newFields);
    }
  };

  const handleMoveDown = (index: number) => {
    if (index < fields.length - 1) {
      const newFields = [...fields];
      const currentField = newFields[index];
      newFields[index + 1].sequence -= 1; // Decrease the sequence of the previous element to ensure the correct order
      newFields[index] = newFields[index + 1];
      currentField.sequence += 1; // Increase the sequence of the current element to ensure the correct order
      newFields[index + 1] = currentField;
      setFields(newFields);
    }
  };

  const isFieldDisabled = (field: SeriesField, action: FieldAction) => {
    if (field.isErp && action !== FieldAction.IS_LIMIT_FIELD) {
      return true; // ERP 欄位除了 isLimitField 外都不能編輯、刪除、移動
    }
    return false;
  };

  return (
    <table className={tableClass()}>
      <thead>
        <tr className="text-center">
          <th>調整</th>
          <th>#</th>
          <th>欄位名稱</th>
          <th>資料類型</th>
          <th>篩選條件</th>
          <th>必填</th>
          <th>Erp欄位</th>
          <th>限制讀取</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        {fields.map((field, index) => (
          <tr
            key={field.id || field.sequence}
            className={field.isErp ? "bg-violet-100! dark:bg-violet-950!" : ""}
          >
            <td className={index === 0 ? "align-bottom" : ""}>
              <div className="flex flex-col">
                {index > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mb-1 px-0 py-0"
                    aria-label="上移"
                    onClick={() => handleMoveUp(index)}
                    disabled={isFieldDisabled(field, FieldAction.MOVE_UP)}
                  >
                    <AiOutlineCaretUp />
                  </Button>
                )}
                {index < fields.length - 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="px-0 py-0"
                    aria-label="下移"
                    onClick={() => handleMoveDown(index)}
                    disabled={isFieldDisabled(field, FieldAction.MOVE_DOWN)}
                  >
                    <AiOutlineCaretDown />
                  </Button>
                )}
              </div>
            </td>
            <td className="text-center align-middle">{index + 1}</td>
            <td className="text-center align-middle">
              <Input
                aria-label="欄位名稱"
                value={field.name}
                invalid={field.name === ""}
                onChange={(e) =>
                  handleEdit(index, SeriesFieldKey.name, e.target.value)
                }
                disabled={isFieldDisabled(field, FieldAction.NAME)}
              />
            </td>
            <td className="text-center align-middle">
              <Select
                aria-label="資料類型"
                value={field.dataType}
                onChange={(e) =>
                  handleEdit(index, SeriesFieldKey.dataType, e.target.value)
                }
                disabled={isFieldDisabled(field, FieldAction.DATA_TYPE)}
              >
                <option value="string">字串</option>
                <option value="number">數字</option>
                <option value="datetime">日期</option>
                <option value="boolean">布林值</option>
                <option value="picture">圖片</option>
              </Select>
            </td>
            <td className="text-center align-middle">
              <Switch
                aria-label="篩選條件"
                checked={field.isFiltered}
                onChange={(e) =>
                  handleEdit(index, SeriesFieldKey.isFiltered, e.target.checked)
                }
                disabled={isFieldDisabled(field, FieldAction.IS_FILTERED)}
              />
            </td>
            <td className="text-center align-middle">
              <Switch
                aria-label="必填"
                checked={field.isRequired}
                onChange={(e) =>
                  handleEdit(index, SeriesFieldKey.isRequired, e.target.checked)
                }
                disabled={isFieldDisabled(field, FieldAction.IS_REQUIRED)}
              />
            </td>
            <td className="text-center align-middle">
              <Switch
                aria-label="Erp欄位"
                checked={field.searchErp}
                onChange={(e) =>
                  handleEdit(index, SeriesFieldKey.searchErp, e.target.checked)
                }
                disabled={isFieldDisabled(field, FieldAction.SEARCH_ERP)}
              />
            </td>
            <td className="text-center align-middle">
              <Switch
                aria-label="限制讀取"
                checked={field.isLimitField}
                onChange={(e) =>
                  handleEdit(
                    index,
                    SeriesFieldKey.isLimitField,
                    e.target.checked
                  )
                }
                disabled={isFieldDisabled(field, FieldAction.IS_LIMIT_FIELD)}
              />
            </td>
            <td className="text-center align-middle">
              <Button
                variant="outline-danger"
                className="rounded-full! px-1.5"
                size="sm"
                aria-label="刪除欄位"
                onClick={() => handleDelete(index)}
                disabled={isFieldDisabled(field, FieldAction.DELETE)}
              >
                <BiMinus />
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export default SeriesForm;
