import { Typography, Button, Space, Card, Tooltip } from "antd";
import { UploadOutlined, DeleteOutlined } from "@ant-design/icons";
import { useAuthStore } from "../store/authStore";
import { CAN_UPLOAD, CAN_DELETE_FILES } from "../constants/permissions";
import { Role } from "../types/user";

const { Title, Text } = Typography;

export const FileManager = () => {
  const currentUser = useAuthStore((state) => state.user);

  const canUpload = currentUser
    ? CAN_UPLOAD.includes(currentUser.role as Role)
    : false;
  const canDelete = currentUser
    ? CAN_DELETE_FILES.includes(currentUser.role as Role)
    : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Title level={2} style={{ margin: 0 }}>
          File Manager
        </Title>
        <Tooltip
          title={!canUpload ? "You don't have permission to upload files" : ""}>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            disabled={!canUpload}>
            Upload File
          </Button>
        </Tooltip>
      </div>

      <Card>
        <Space direction="vertical" className="w-full">
          <Text type="secondary">
            This is a stub for the File Manager. Below is an example of a gated
            action on a file row.
          </Text>
          <div className="flex items-center justify-between p-4 border rounded mt-4">
            <span>example-report.pdf</span>
            <Tooltip
              title={
                !canDelete ? "You don't have permission to delete files" : ""
              }>
              <Button danger icon={<DeleteOutlined />} disabled={!canDelete}>
                Delete
              </Button>
            </Tooltip>
          </div>
        </Space>
      </Card>
    </div>
  );
};
