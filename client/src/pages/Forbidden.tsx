import { Button, Result } from "antd";
import { useNavigate } from "react-router-dom";

export const Forbidden = () => {
  const navigate = useNavigate();

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <Result
        status="403"
        title="403 — Access Denied"
        subTitle="You don't have permission to view this page."
        extra={
          <Button type="primary" onClick={() => navigate(-1)}>
            Go Back
          </Button>
        }
      />
    </div>
  );
};
