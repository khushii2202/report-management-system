import { useState } from "react";
import { Typography, Card, Descriptions, Button, message, Alert } from "antd";
import { DeleteOutlined, WarningOutlined } from "@ant-design/icons";
import { useAuthStore } from "../store/authStore";
import { CAN_DELETE_TENANT } from "../constants/permissions";
import { Role } from "../types/user";
import { ConfirmActionModal } from "../components/common/ConfirmActionModal";
import { tenantApi } from "../api/tenantApi";
import { useNavigate } from "react-router-dom";

const { Title, Text } = Typography;

export const Settings = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canDelete = user ? CAN_DELETE_TENANT.includes(user.role as Role) : false;

  const handleDeleteTenant = async () => {
    setDeleting(true);
    try {
      await tenantApi.deleteTenant();
      message.success("Workspace deleted successfully");
      setIsDeleteModalVisible(false);
      clearAuth();
      navigate("/login");
    } catch (error: any) {
      message.error(error.message || "Failed to delete workspace");
    } finally {
      setDeleting(false);
    }
  };

  if (!tenant) return null;

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <Title level={2} style={{ margin: 0 }}>
        Settings
      </Title>

      <Card title="Organization Details" className="shadow-sm">
        <Descriptions column={1} bordered>
          <Descriptions.Item label="Workspace Name">
            <Text strong>{tenant.tenantName}</Text>
          </Descriptions.Item>
          {user?.role && ["owner", "admin"].includes(user.role) && (
            <Descriptions.Item label="Workspace ID">
              <Text type="secondary" copyable>{tenant.tenantId}</Text>
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Your Role">
            <Text>{user?.role?.toUpperCase()}</Text>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {canDelete && (
        <Card 
          title={<span className="text-red-500"><WarningOutlined className="mr-2" /> Danger Zone</span>} 
          className="shadow-sm border-red-200"
        >
          <Alert
            message="Delete Workspace"
            description="Once you delete a workspace, there is no going back. This will permanently delete the organization, all users, all files, and all associated data."
            type="error"
            showIcon
            className="mb-4"
          />
          <Button 
            danger 
            type="primary" 
            icon={<DeleteOutlined />}
            onClick={() => setIsDeleteModalVisible(true)}
          >
            Delete Workspace
          </Button>
        </Card>
      )}

      <ConfirmActionModal
        open={isDeleteModalVisible}
        title="Delete Workspace?"
        content="Are you absolutely sure you want to delete this workspace? This action is permanent and cannot be undone. All data will be lost immediately."
        confirmText="Yes, Delete Everything"
        danger={true}
        loading={deleting}
        onConfirm={handleDeleteTenant}
        onCancel={() => setIsDeleteModalVisible(false)}
      />
    </div>
  );
};
