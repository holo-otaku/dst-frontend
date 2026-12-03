import { useState, useEffect } from "react";
import SeriesForm from "./Form";
import { SeriesField, SeriesFieldDataType } from "./Interfaces";
import {
  Stack,
  Button,
  OverlayTrigger,
  Tooltip,
  Form,
  InputGroup,
} from "react-bootstrap";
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
    <Stack gap={2}>
      <Backdrop show={createLoading}>
        <ScaleLoader color="#36d7b7" />
      </Backdrop>
      <Stack direction="horizontal" gap={3}>
        <InputGroup>
          <InputGroup.Text>系列</InputGroup.Text>
          <Form.Control
            aria-label="系列"
            isInvalid={name === ""}
            onChange={(e) => setName(e.target.value)}
          />
        </InputGroup>
      </Stack>
      <SeriesForm {...{ fields, setFields }} />
      <Stack direction="horizontal" gap={3} className="justify-content-center">
        <OverlayTrigger overlay={<Tooltip>新增欄位</Tooltip>}>
          <Button
            variant="info"
            className="p-2 d-flex align-items-center justify-content-center"
            aria-label="新增欄位"
            onClick={handleAdd}
          >
            <IoAddOutline />
          </Button>
        </OverlayTrigger>
      </Stack>
      <Stack direction="horizontal" gap={3} className="mt-3">
        <div className="flex-grow-1" />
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
      </Stack>
    </Stack>
  );
};
