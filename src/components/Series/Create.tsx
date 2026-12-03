import { useState, useEffect } from "react";
import SeriesForm from "./Form";
import { SeriesField, SeriesFieldDataType } from "./Interfaces";
import { Button, Input, InputGroup } from "../ui";
import { IoAddOutline } from "react-icons/io5";
import useAxios from "axios-hooks";
import Backdrop from "../Backdrop/Backdrop";
import { ScaleLoader } from "react-spinners";
import { useNavigate } from "react-router-dom";
import { AxiosError } from "axios";

interface CreatePayload {
  name: string;
  fields: CreatePayloadField[];
}

interface CreatePayloadField {
  name: string;
  dataType: SeriesFieldDataType;
  isFiltered: 0 | 1;
  isRequired: 0 | 1;
  isErp: 0 | 1;
}

export const Create = () => {
  const navigate = useNavigate();
  const [fields, setFields] = useState<SeriesField[]>([
    {
      name: "DST料號",
      sequence: 0,
      dataType: SeriesFieldDataType.string,
      isFiltered: true,
      isRequired: true,
      isErp: false,
      searchErp: false,
      isLimitField: false,
    },
    {
      name: "供應商料號",
      sequence: 1,
      dataType: SeriesFieldDataType.string,
      isFiltered: true,
      isRequired: true,
      isErp: false,
      searchErp: false,
      isLimitField: false,
    },
  ]);
  const [name, setName] = useState("");
  const [{ data: createResponse, loading: createLoading }, createSeries] =
    useAxios<APIResponse, CreatePayload>(
      {
        url: "/series",
        method: "POST",
      },
      {
        manual: true,
      }
    );

  useEffect(() => {
    if (!createResponse) return;
    navigate("/series");
  }, [createResponse, navigate]);

  const handleAdd = () => {
    const newFields = [...fields];
    newFields.push({
      sequence: fields.length,
      name: "",
      dataType: SeriesFieldDataType.string,
      isFiltered: false,
      isRequired: false,
      isErp: false,
      searchErp: false,
      isLimitField: false,
    });
    setFields(newFields);
  };

  const handleSubmit = () => {
    const payload: CreatePayload = {
      name,
      fields: fields.map((field) => ({
        name: field.name,
        dataType: field.dataType,
        isFiltered: field.isFiltered ? 1 : 0,
        isRequired: field.isRequired ? 1 : 0,
        isErp: field.isErp ? 1 : 0,
        isLimitField: field.isLimitField ? 1 : 0,
      })),
    };
    createSeries({
      data: payload,
    }).catch((e) =>
      alert(
        (e as AxiosError<APIError>).response?.data.msg || (e as Error).message
      )
    );
  };

  const isValidPayload = (() => {
    if (!name) return false;
    if (fields.length === 0) return false;
    for (const field of fields) {
      if (!field.name) return false;
    }
    return true;
  })();

  return (
    <div className="flex flex-col gap-2">
      <Backdrop show={createLoading}>
        <ScaleLoader color="#36d7b7" />
      </Backdrop>
      <div className="flex gap-3">
        <InputGroup label="系列">
          <Input
            aria-label="系列"
            invalid={name === ""}
            onChange={(e) => setName(e.target.value)}
          />
        </InputGroup>
      </div>
      <SeriesForm {...{ fields, setFields }} />
      <div className="flex justify-center gap-3">
        <Button
          variant="info"
          className="p-2"
          title="新增欄位"
          aria-label="新增欄位"
          onClick={handleAdd}
        >
          <IoAddOutline />
        </Button>
      </div>
      <div className="mt-3 flex gap-3">
        <div className="grow" />
        <Button
          variant="primary"
          disabled={!isValidPayload}
          onClick={handleSubmit}
        >
          完成
        </Button>
        <Button
          variant="outline-warning"
          onClick={() => {
            navigate("/series");
          }}
        >
          返回
        </Button>
      </div>
    </div>
  );
};
